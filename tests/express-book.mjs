// Isolated Anvil only. The test uses its own local account via eth_accounts.
// It never loads wallet keys, a public RPC endpoint or a mainnet fork.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { decodeFunctionData, encodeFunctionData, keccak256, toHex, zeroHash } from 'viem'
import { compileExpressBook } from '../scripts/build-express-book.mjs'
import { bookArtifact } from '../server/express-book-artifact.js'
import { bookDeploy, bookRegister, bookStatus, verifyBookTx } from '../server/express-book.js'
import { SIGNER } from '../chain/protocol.js'
import { USDT } from '../server/kub-usdt.js'
import ticket from '../docs/evidence/express-2026-12-15.json' with {type:'json'}
import {mobilePlan,plan,recoverMobile} from '../server/mobile-plan.js'
import {verifyMobileTx} from '../server/express-book.js'
import solc from 'solc'

const {record,seal} = ticket
const {abi} = bookArtifact
const gasPrice = toHex(30_000_000_000n)

async function localNode(t) {
  const socket = createServer()
  socket.listen(0,'127.0.0.1')
  await once(socket,'listening')
  const {port} = socket.address()
  socket.close()
  await once(socket,'close')
  const arch = process.arch === 'x64' ? 'amd64' : process.arch
  const exe = process.platform === 'win32' ? 'anvil.exe' : 'anvil'
  const bin = fileURLToPath(new URL('../node_modules/@foundry-rs/anvil-'+process.platform+'-'+arch+'/bin/'+exe,import.meta.url))
  const proc = spawn(process.env.ANVIL_BIN || bin,[
    '--host','127.0.0.1','--port',String(port),'--chain-id','96','--hardfork','istanbul',
    '--gas-price','30000000000','--accounts','1','--silent',
  ],{windowsHide:true,stdio:'ignore'})
  await once(proc,'spawn')
  t.after(async ()=>{
    if (proc.exitCode == null && proc.signalCode == null) {
      const closed = once(proc,'close')
      proc.kill()
      await closed
    }
  })
  const localFetch = globalThis.fetch
  const endpoint = 'http://127.0.0.1:'+port
  async function post(request) {
    const res = await localFetch(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),
      headers:{'content-type':'application/json'},body:JSON.stringify(request)})
    return res.json()
  }
  async function rpc(method,params=[]) {
    const reply = await post({jsonrpc:'2.0',id:1,method,params})
    if (reply.error) throw Error(reply.error.message)
    return reply.result
  }
  for (let i=0;i<100;i++) {
    if (proc.exitCode != null) throw Error('Local Anvil stopped')
    if (/anvil/i.test(await rpc('web3_clientVersion').catch(()=>''))) break
    await delay(50)
  }
  assert.match(await rpc('web3_clientVersion'),/anvil/i)
  assert.equal(await rpc('eth_chainId'),'0x60')
  // Route only this process's read-only helper to Anvil and replace the
  // genesis field, keeping all other replies from the isolated EVM.
  const mock = {genesis:record.kub.genesisHash}
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'https://rpc.kubchain.io')
    if (mock.offline) throw Error('offline')
    const calls = JSON.parse(options.body)
    assert.ok(calls.every(c=>['eth_getTransactionByHash','eth_getTransactionReceipt','eth_getBlockByNumber',
      'eth_getCode','eth_chainId','eth_blockNumber','eth_call','eth_estimateGas','eth_getBalance','eth_getLogs','eth_gasPrice'].includes(c.method)))
    const replies = await post(calls)
    for (const reply of replies) {
      const {method,params} = calls.find(c=>c.id===reply.id)
      if (method==='eth_getBlockByNumber' && params[0]==='0x0') reply.result.hash = mock.genesis
      mock.edit?.(reply,method,params)
    }
    return Response.json(replies.reverse())
  })
  return {rpc,mock}
}

test('ExpressBook Istanbul build matches the checked-in artifact',()=>{
  const {artifact,input,runtime} = compileExpressBook()
  assert.equal(input.settings.evmVersion,'istanbul')
  assert.deepEqual(artifact,bookArtifact)
  assert.equal(keccak256(bookDeploy().data),artifact.initHash)
  assert.equal(keccak256(runtime),bookDeploy().runtimeHash)
  assert.ok(artifact.abi.every(item=>item.stateMutability!=='payable'))
})

test('ExpressBook verifies a real signed public flight on isolated Anvil chain 96', {timeout:120000},async t=>{
  const {rpc,mock} = await localNode(t)
  const [from] = await rpc('eth_accounts')
  const create = bookDeploy(), call = await bookRegister(record,seal)
  const tx = (data,to)=>({from,to,data,value:'0x0',type:'0x0',gasPrice})
  const send = async request=>{
    const gas = await rpc('eth_estimateGas',[request])
    const txHash = await rpc('eth_sendTransaction',[{...request,gas}])
    // The node may acknowledge the hash before the auto-mined block is visible.
    // Poll the original hash only. Never resend a transaction.
    let receipt
    for(let attempt=0;attempt<80;attempt++){
      receipt=await rpc('eth_getTransactionReceipt',[txHash])
      if(receipt)break
      await delay(50)
    }
    assert.ok(receipt,'Anvil did not mine the test transaction')
    assert.equal(receipt.status,'0x1')
    return {receipt,txHash,estimated:Number(gas),used:Number(receipt.gasUsed)}
  }
  assert.equal(call.digest,seal.digest)
  assert.equal(call.score,record.replay.result.score)
  await assert.rejects(bookRegister({...record,id:'forged'},seal),/proof/)
  const deployment = await send(tx(create.data))
  const address = deployment.receipt.contractAddress
  const deployCheck = {kind:'deploy',txHash:deployment.txHash,from}
  assert.equal((await verifyBookTx(deployCheck)).status,'pending')
  await rpc('anvil_mine',['0x2'])
  const checked = await verifyBookTx(deployCheck)
  assert.equal(checked.status,'confirmed')
  assert.equal(checked.address.toLowerCase(),address.toLowerCase())
  assert.equal((await bookStatus(address,call.digest)).recorded,false)
  assert.equal((await bookStatus(from)).valid,false)
  const read = data=>rpc('eth_call',[tx(data,address),'latest'])
  assert.equal('0x'+(await read(encodeFunctionData({abi,functionName:'SIGNER'}))).slice(-40),SIGNER.toLowerCase())
  assert.equal('0x'+(await read(encodeFunctionData({abi,functionName:'USDT'}))).slice(-40),USDT.address.toLowerCase())
  const {args} = decodeFunctionData({abi,data:call.data})
  const [flight,replay,offset,sig] = args
  const altered = (...args)=>read(encodeFunctionData({abi,functionName:'register',args}))
  // Score digit, block, offset, signature and value changes must all revert in the EVM.
  await assert.rejects(altered(flight,replay,offset+1,sig),/revert/i)
  await assert.rejects(altered(flight,replay.slice(0,2+2*offset)+'39'+replay.slice(4+2*offset),offset,sig),/revert/i)
  await assert.rejects(altered({...flight,blockHash:zeroHash},replay,offset,sig),/revert/i)
  await assert.rejects(altered(flight,replay,offset,sig.slice(0,66)+'f'.repeat(64)+sig.slice(130)),/revert/i)
  await assert.rejects(rpc('eth_call',[{...tx(call.data,address),value:'0x1'},'latest']),/revert/i)
  const registration = await send(tx(call.data,address))
  const registerCheck = {kind:'register',txHash:registration.txHash,from,address,record,seal}
  assert.equal((await verifyBookTx(registerCheck)).status,'pending')
  await rpc('anvil_mine',['0x2'])
  const verified = await verifyBookTx(registerCheck)
  assert.equal(verified.status,'confirmed')
  assert.equal(verified.digest,seal.digest)
  assert.equal(verified.score,call.score)
  assert.equal(verified.holder,false)
  assert.equal((await bookStatus(address,seal.digest)).score,call.score)
  await assert.rejects(read(call.data),/revert/i)
  assert.equal((await verifyBookTx({...registerCheck,from:SIGNER})).status,'invalid')
  assert.equal((await verifyBookTx({...registerCheck,address:SIGNER})).status,'invalid')
  for (const edit of [
    (r,m)=>{if(m==='eth_chainId')r.result='0x1'},
    (r,m)=>{if(m==='eth_getCode')r.result='0x00'},
    (r,m)=>{if(m==='eth_getTransactionByHash')r.result.value='0x1'},
    (r,m)=>{if(m==='eth_getTransactionByHash')r.result.type='0x2'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.status='0x0'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].topics[1]=zeroHash},
    (r,m)=>{if(m==='eth_getBlockByNumber'&&r.result.number!=='0x0')r.result.hash=zeroHash},
  ]) {
    mock.edit = edit
    assert.equal((await verifyBookTx(registerCheck)).status,'invalid',String(edit))
  }
  mock.edit = null
  mock.genesis = zeroHash
  assert.equal((await verifyBookTx(deployCheck)).status,'invalid')
  mock.genesis = record.kub.genesisHash
  mock.offline = true
  assert.equal((await verifyBookTx(registerCheck)).status,'offline')
  mock.offline = false
  // Fresh book on the local EVM. Stub only the pinned token's balanceOf result.
  const second = await send(tx(create.data))
  const other = second.receipt.contractAddress
  await rpc('anvil_setCode',[USDT.address,'0x60006000fd'])
  assert.equal(await rpc('eth_call',[tx(call.data,other),'latest']),'0x')
  await rpc('anvil_setCode',[USDT.address,'0x600160005260206000f3'])
  const holder = await send(tx(call.data,other))
  await rpc('anvil_mine',['0x2'])
  assert.equal((await verifyBookTx({...registerCheck,txHash:holder.txHash,address:other})).holder,true)
  // Exercise the real factory bytecode and a smart-account envelope entirely
  // on loopback. Both txs are sent by a relayer distinct from the submitter.
  await rpc('anvil_setCode',[plan.factory,plan.factoryCode])
  const source='pragma solidity ^0.8.0; contract Wallet {event Forwarded(); function exec(address target,bytes calldata payload) external { (bool ok,)=target.call(payload); require(ok); emit Forwarded(); }}'
  const result=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'Wallet.sol':{content:source}},
    settings:{evmVersion:'istanbul',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})))
  const wrapper=result.contracts['Wallet.sol'].Wallet
  const wallet=(await send(tx('0x'+wrapper.evm.bytecode.object))).receipt.contractAddress
  await rpc('anvil_setBalance',[wallet,'0xDE0B6B3A7640000'])
  const via=({to,data})=>send(tx(encodeFunctionData({abi:wrapper.abi,functionName:'exec',args:[to,data]}),wallet))
  const a=await mobilePlan(ticket,wallet)
  assert.equal(a.stage,'deploy')
  assert.equal(a.address,'0x8435fe6A346811e63311682833e77eE8A8E81B9A')
  assert.equal(a.tx.to,plan.factory)
  const d=await via(a.tx)
  assert.equal((await mobilePlan(ticket,wallet)).stage,'confirming')
  await rpc('anvil_mine',['0x2'])
  const deploymentProof=await verifyMobileTx({kind:'deploy',plan,txHash:d.txHash,...ticket})
  assert.equal(deploymentProof.confirmed,true,JSON.stringify(deploymentProof))
  const b=await mobilePlan(ticket,wallet)
  assert.equal(b.stage,'register')
  assert.equal(b.tx.to,plan.address)
  const saved=await via(b.tx)
  const c=await mobilePlan(ticket,wallet)
  assert.equal(c.stage,'recorded')
  assert.equal((await recoverMobile(ticket,c)).confirmed,false)
  await rpc('anvil_mine',['0x2'])
  const verifiedMobile=await recoverMobile(ticket,await mobilePlan(ticket))
  assert.equal(verifiedMobile.txHash,saved.txHash)
  assert.equal(verifiedMobile.confirmed,true,JSON.stringify(verifiedMobile))
  assert.equal(verifiedMobile.from.toLowerCase(),wallet)
  assert.equal(verifiedMobile.score,2902)
  assert.equal(verifiedMobile.holder,true)
  t.diagnostic('CREATE2 via local wrapper '+d.used+' register '+saved.used)
  mock.edit=(x,m,p)=>{if(m==='eth_getCode'&&p[0]===plan.factory)x.result='0x01'}
  await assert.rejects(mobilePlan(ticket,wallet))
  mock.edit=null
  for (const [action,{estimated,used}] of Object.entries({deployment,registration,holder})) {
    t.diagnostic(action+' gas on local Istanbul, estimated '+estimated+', used '+used)
  }
})
