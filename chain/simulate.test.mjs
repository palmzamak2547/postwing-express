// Tests are fully offline. The captured response contains synthetic events,
// never a transaction receipt. No local chain or signing key is needed.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getContractAddress, toHex } from 'viem'
import { CHAIN_ID, DEPLOYER, GENESIS, RPC, TARGET } from './protocol.js'
import { buildSimulation, inspectSimulation, runKUBSimulation } from './simulate-kub.mjs'

const load = name => JSON.parse(readFileSync(new URL('../docs/evidence/'+name+'.json',import.meta.url),'utf8'))
const files = Object.fromEntries(['Goldwing','PvP','Moss','Borrow'].map(name=>[name,load(name)]))
const artifact = load('kub-dry-run.artifact'), saved = load('kub-dry-run')
const plan = buildSimulation(artifact,files)
const call = (body,id) => body.result[0].calls[plan.steps.findIndex(item=>item.id === id)]

test('production helper uses only signed public fields and exact constructor data',()=>{
  const req = plan.request
  assert.equal(req.method,'eth_simulateV1')
  assert.equal(req.params[1],'latest')
  const blocks = req.params[0].blockStateCalls
  assert.equal(blocks.length,1)
  assert.deepEqual(Object.keys(blocks[0]),['calls'])
  const [first,other,...reads] = blocks[0].calls
  assert.deepEqual(first,other)
  assert.equal(first.to,undefined)
  assert.equal(first.from,DEPLOYER)
  assert(first.data.startsWith(artifact.bytecode))
  const alternate = getContractAddress({from:DEPLOYER,nonce:1n})
  for (const item of reads) {
    assert.equal(item.from,DEPLOYER)
    assert([TARGET,alternate].includes(item.to))
    assert.deepEqual(Object.keys(item).sort(),['data','from','gas','to'])
    assert.match(item.data,/^0x[0-9a-f]+$/)
  }
  assert(!JSON.stringify(req).includes('evidence'))
})

test('saved KUB execution verifies both mints, PvP, one credit and all expected reverts',()=>{
  const result = inspectSimulation(plan,saved.response)
  for (const [key,value] of Object.entries(result)) assert.deepEqual(saved.summary[key],value,key)
  assert.equal(result.calls,36)
  assert.equal(result.reverted,14)
  assert.equal(result.supply,2)
  assert.equal(result.broadcast,false)
  assert.deepEqual(result.couriers.Goldwing,{ownerMatches:true,form:0,uses:0,credits:0})
  assert.deepEqual(result.couriers.Moss,{ownerMatches:true,form:1,uses:1,credits:1})
  assert.deepEqual(result.pvp,{score:984,wins:0,losses:1,rank:1,total:1})
  assert.equal(result.checks.filter(row=>row.error==='AlreadyStamped').length,4)
  assert.equal(result.checks.filter(row=>row.id.endsWith('wrongDomain') && row.error==='InvalidSigner').length,2)
})

test('reject changed proof payloads and an unrelated deployment artifact before simulation',()=>{
  const changed = structuredClone(files)
  changed.PvP.evidence.match.inputs = []
  assert.throws(()=>buildSimulation(artifact,changed),/simulation-replay/)
  const badLoan = structuredClone(files)
  badLoan.Borrow.match.config.stage.id++
  assert.throws(()=>buildSimulation(artifact,badLoan),/simulation-loan-data/)
  const borrowed = structuredClone(files)
  borrowed.Borrow.voucher.typedData.message.uses = [files.Goldwing.tokenId]
  assert.throws(()=>buildSimulation(artifact,borrowed),/chain-digest/)
  assert.throws(()=>buildSimulation({...artifact,bytecode:'0x00'},files),/simulation-artifact/)
})

test('offline verifier rejects altered bytecode, logs, owner, score, credit and accepted replays',()=>{
  const reject = (name,mutate) => {
    const raw = structuredClone(saved.response)
    mutate(call(raw,name))
    assert.throws(()=>inspectSimulation(plan,raw),undefined,name)
  }
  reject('deploy.target',item=>{item.returnData='0x00'+item.returnData.slice(4)})
  reject('gold.mint',item=>{item.logs[0].topics[2]='0x'+'00'.repeat(32)})
  reject('pvp.record',item=>{item.logs=[]})
  reject('pvp.standing',item=>{item.returnData=toHex(0n,{size:32})})
  reject('Moss.credits',item=>{item.returnData=toHex(0n,{size:32})})
  reject('Goldwing.owner',item=>{item.returnData=toHex(0n,{size:32})})
  reject('borrow.replay',item=>{item.status='0x1'})
  reject('gold.wrongDomain',item=>{item.error.data='0x00000000'})
})

test('read-only transport checks genesis, parent, code and nonce without broadcasting',async t=>{
  const previous = globalThis.fetch
  t.after(()=>{globalThis.fetch=previous})
  const methods = [], record = saved.summary, a = files.Goldwing.anchor
  let genesis = GENESIS, parent = record.parentHash, nonce = '0x0', code='0x'
  globalThis.fetch = async (url,request) => {
    assert.equal(url,RPC)
    assert.equal(request.credentials,'omit')
    assert.equal(request.redirect,'error')
    const {method,params} = JSON.parse(request.body)
    methods.push(method)
    let result
    switch (method) {
      case 'eth_simulateV1':
        assert.deepEqual(params,plan.request.params)
        return Response.json(saved.response)
      case 'eth_chainId': result=toHex(CHAIN_ID);break
      case 'eth_getTransactionCount': result=nonce;break
      case 'eth_getCode': result=code;break
      case 'eth_getBlockByNumber': {
        const n=Number(params[0])
        assert([0,a.number,record.parentBlock].includes(n))
        result = {number:params[0],hash:n===0?genesis:n===a.number?a.hash:parent,
          timestamp:toHex(n===0?0:n===a.number?a.timestamp:record.parentTimestamp)}
        break
      }
      default: assert.fail('Unexpected method '+method)
    }
    return Response.json({jsonrpc:'2.0',id:1,result})
  }
  const run = ()=>runKUBSimulation(artifact,files)
  const summary = await run()
  assert.equal(summary.contractInstalled,false)
  assert.deepEqual(summary.before,summary.after)
  assert.equal(methods.filter(name=>name==='eth_simulateV1').length,1)
  genesis=toHex(1n,{size:32})
  await assert.rejects(run(),/simulation-chain/)
  genesis=GENESIS;nonce='0x1'
  await assert.rejects(run(),/simulation-target-in-use/)
  nonce='0x0';code='0x6000'
  await assert.rejects(run(),/simulation-target-in-use/)
  assert.equal(methods.filter(name=>name==='eth_simulateV1').length,1)
  code='0x';parent=toHex(1n,{size:32})
  await assert.rejects(run(),/simulation-parent-hash/)
})
