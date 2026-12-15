import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import { hashTypedData, recoverAddress, zeroHash } from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { buildSolPost } from '../server/sol-post.js'

// Each node:test file runs in a separate process. Substitute a throwaway
// signer's public address only in this process. Never load an existing key.
const key = generatePrivateKey(), signer = privateKeyToAccount(key)
process.env.POSTWING_PROOF_KEY = key
const hook = registerHooks({load(path,ctx,next) {
  const result = next(path,ctx)
  if (!path.endsWith('/chain/protocol.js')) return result
  return {...result,source:String(result.source)
    .replace(/export const SIGNER = '.*'/, "export const SIGNER = '" + signer.address + "'")}
}})
const { SIGNER, commit } = await import('../chain/protocol.js')
hook.deregister()
assert.equal(SIGNER,signer.address)
let counter = 0
const fresh = () => import('../server/main-seal.js?cache=' + ++counter)
const day = '2026-12-15', n = 37876272, time = 1797267601
const hex = v => '0x'+v.toString(16)
const genesis = '0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'
const hash = '0x0b99af5a157f3168778080aed9f5e738a3a75a3479ddacac47ce7608bf11f8ad'
const parent = '0xfdf91a9faf72aa3c31c7770556c039cf89229bea8731e0c8cdfacc8a40bec85d'
const txHash = '0x'+'31'.repeat(32), digest = '0x'+'34'.repeat(32)
const address = privateKeyToAccount(generatePrivateKey()).address
const stamp = {address,txHash,digest}
const offline = async () => { throw Error('offline') }
const solArchive = buildSolPost({fetcher:offline})
async function flight(kub) {
  return {id:'TESTFLIGHT23456789',kub,sol:await solArchive(kub),usdt:null,
    replay:{won:true,score:170,actions:[{at:1,index:4},{at:18,index:0}]}}
}

function rpc(t) {
  const base = {from:address.toLowerCase(),to:address.toLowerCase(),
    blockNumber:hex(n),blockHash:hash,transactionIndex:'0x0'}
  const state = {
    calls:[], chain:'0x60', genesis, head:n+2,
    block:{number:hex(n),timestamp:hex(time),hash,parentHash:parent,transactions:[txHash]},
    parent:{number:hex(n-1),timestamp:hex(time-3),hash:parent,parentHash:digest},
    tx:{...base,hash:txHash,type:'0x0',v:'0xe4',value:'0x0',input:'0x50575331'+digest.slice(2)},
    receipt:{...base,transactionHash:txHash,status:'0x1'},
  }
  async function read(method,params) {
    switch (method) {
      case 'eth_chainId': return state.chain
      case 'eth_blockNumber': return hex(state.head)
      case 'eth_getBlockByNumber': {
        if (params[0] === '0x0') return {number:'0x0',hash:state.genesis}
        if (params[0] === hex(n)) return state.block
        if (params[0] === hex(n-1)) return state.parent
        throw Error('unexpected block')
      }
      case 'eth_getTransactionByHash': return state.tx
      case 'eth_getTransactionReceipt': return state.receipt
      case 'eth_call': {
        const [{to,data}, tag] = params
        assert.equal(tag,'latest')
        assert.equal(to,'0x'+'0'.repeat(39)+'1')
        assert.match(data,/^0x[0-9a-f]{64}0{62}1[bc][0-9a-f]{128}$/)
        const recovery = await recoverAddress({hash:data.slice(0,66), signature:'0x'+data.slice(130)+data.slice(128,130)})
        return state.overrideSigner ?? '0x'+recovery.slice(2).toLowerCase().padStart(64,'0')
      }
      default: throw Error('unexpected RPC method')
    }
  }
  t.mock.method(globalThis,'fetch',async (url,opts) => {
    assert.equal(url,'https://rpc.kubchain.io')
    assert.equal(opts.redirect,'error')
    assert.ok(opts.signal instanceof AbortSignal)
    const calls = JSON.parse(opts.body)
    state.calls.push(calls.map(c=>c.method))
    if (state.down) return offline()
    const replies = await Promise.all(calls.map(async ({method,params,id}) =>
      ({jsonrpc:'2.0',id,result:await read(method,params)})))
    return Response.json(replies.reverse())
  })
  return state
}

test('Mainnet calendar uses one batch and checks the chain, both headers and depth', async t => {
  t.mock.method(Date,'now',()=> (time+240)*1000)
  const state = rpc(t), {mainAnchor} = await fresh()
  assert.equal(await mainAnchor(),null)
  assert.equal(await mainAnchor('2026-02-31'),null)
  assert.equal(await mainAnchor('2026-12-16'),null)
  const [a,b] = await Promise.all([mainAnchor(day),mainAnchor(day)])
  assert.equal(a,b)
  assert.deepEqual(a,{day,number:n,timestamp:time,hash,parentHash:parent,chainId:96,
    genesisHash:genesis,seed:194621274,source:'rpc',url:'https://kubscan.com/block/'+n})
  assert.equal(state.calls.length,1)
  for (const [obj,field,value] of [
    [state,'chain','0x6545'], [state,'genesis',parent], [state,'head',n+1],
    [state.block,'hash',digest], [state.block,'parentHash',hash],
    [state.parent,'timestamp',hex(time-1)], [state.parent,'number',hex(n-2)],
  ]) {
    const original = obj[field]
    obj[field] = value
    assert.equal(await (await fresh()).mainAnchor(day),null,field)
    obj[field] = original
  }
})

test('Only the event day can use the public archive. Offline verification never trusts a cached badge', async t => {
  t.mock.method(Date,'now',()=> (time+240)*1000)
  const state = rpc(t)
  state.down = true
  const api = await fresh()
  assert.equal(await api.mainAnchor('2026-12-14'),null)
  const item = await flight(await api.mainAnchor(day))
  assert.equal(item.kub.source,'archive')
  const seal = await api.signMainSeal(item)
  assert.equal(seal.checkedByKUB,false)
  assert.deepEqual(await api.checkMainSeal(item,{...seal,checkedByKUB:true}),
    {valid:true,checkedByKUB:false,source:'offline'})
  state.down = false
  assert.deepEqual(await api.checkMainSeal(item,seal),{valid:true,checkedByKUB:true,source:'rpc'})
  state.overrideSigner = zeroHash
  assert.deepEqual(await api.checkMainSeal(item,seal),{valid:false,checkedByKUB:false,source:'invalid'})
})

test('EIP-712 binds the run, both chains, optional event, replay and any extra fields', async t => {
  t.mock.method(Date,'now',()=> (time+240)*1000)
  const state = rpc(t), api = await fresh(), item = await flight(await api.mainAnchor(day))
  const free = await api.signMainSeal(item)
  assert.equal(free.typedData.message.usdtEvent,zeroHash)
  const empty = await api.signMainSeal({...item,usdt:{transfer:null}})
  assert.equal(empty.typedData.message.usdtEvent,zeroHash)
  assert.notEqual(empty.digest,free.digest)
  assert.equal(await api.signMainSeal({...item,usdt:{transfer:{}}}),null)
  item.usdt = {transfer:{tx:txHash,logIndex:3}}
  item.leg = 0
  const seal = JSON.parse(JSON.stringify(await api.signMainSeal(item)))
  assert.equal(seal.checkedByKUB,true)
  assert.equal(seal.typedData.message.usdtEvent,commit('main/usdt',item.usdt))
  assert.equal(seal.typedData.domain.chainId,96)
  assert.equal(seal.typedData.domain.salt,genesis)
  assert.equal(seal.typedData.primaryType,'MainSeal')
  assert.equal(seal.digest,hashTypedData(seal.typedData))
  assert.notEqual(seal.digest,free.digest)
  const count = state.calls.length
  assert.equal(await api.verifyMainSeal(Object.fromEntries(Object.entries(item).reverse()),seal),true)
  for (const changed of [
    {id:'second'}, {leg:1}, {sol:{...item.sol,slot:item.sol.slot+1}}, {sol:{...item.sol,blockhash:item.sol.previousBlockhash}},
    {usdt:null}, {usdt:{transfer:{tx:txHash,logIndex:4}}}, {kub:{...item.kub,hash:parent}},
    {replay:{...item.replay,score:171}}, {replay:{...item.replay,actions:item.replay.actions.toReversed()}},
  ]) assert.equal(await api.verifyMainSeal({...item,...changed},seal),false)
  const testnet = structuredClone(seal.typedData)
  testnet.domain.chainId = 25925
  for (const changed of [
    {signer:address}, {chainId:25925}, {digest:free.digest}, {version:2}, {signature:free.signature},
    {signature:seal.signature.slice(0,66)+'f'.repeat(64)+'1c'},
    {typedData:testnet,digest:hashTypedData(testnet),signature:await signer.signTypedData(testnet)},
  ]) assert.equal(await api.verifyMainSeal(item,{...seal,...changed}),false)
  assert.equal(await api.signMainSeal({...item,replay:{score:NaN}}),null)
  assert.equal(await api.signMainSeal({...item,sol:{...item.sol,seed:7}}),null)
  try {
    delete process.env.POSTWING_PROOF_KEY
    assert.equal(await api.signMainSeal(item),null)
    process.env.POSTWING_PROOF_KEY = generatePrivateKey()
    assert.equal(await api.signMainSeal(item),null)
  } finally { process.env.POSTWING_PROOF_KEY = key }
  assert.equal(state.calls.length,count)
})

test('PWS1 accepts only a confirmed, successful, canonical self-stamp of the exact digest', async t => {
  const state = rpc(t), {mainStampData,verifyMainStamp} = await fresh()
  assert.equal(mainStampData(digest),state.tx.input)
  assert.throws(()=>mainStampData(zeroHash))
  const result = await verifyMainStamp(stamp)
  assert.deepEqual(result,{confirmed:true,status:'confirmed',txHash,url:'https://kubscan.com/tx/'+txHash,
    blockNumber:n,confirmations:3})
  assert.equal(state.calls.length,2)
  for (const [obj,field,value] of [
    [state,'chain','0x6545'],[state,'genesis',digest],[state.tx,'chainId','0x1'],
    [state.tx,'v','0x1b'],[state.tx,'value','0x1'],[state.tx,'to',SIGNER],[state.tx,'from',SIGNER],
    [state.tx,'hash',digest],[state.tx,'input',digest],[state.receipt,'status','0x0'],
    [state.receipt,'transactionHash',digest],[state.receipt,'blockHash',parent],
    [state.receipt,'transactionIndex','0x1'],[state.receipt,'from',SIGNER],[state.receipt,'to',SIGNER],
    [state.block,'hash',parent],[state.block,'transactions',[digest]],
  ]) {
    const original = obj[field]
    obj[field] = value
    assert.equal((await verifyMainStamp(stamp)).status,'invalid',field)
    obj[field] = original
  }
  assert.equal((await verifyMainStamp({...stamp,digest:hash})).status,'invalid')
  assert.equal((await verifyMainStamp(null)).status,'invalid')
  state.tx.type = '0x2'
  assert.equal((await verifyMainStamp(stamp)).status,'invalid')
  state.tx.chainId = '0x60'
  assert.equal((await verifyMainStamp(stamp)).status,'confirmed')
  state.head = n+1
  assert.equal((await verifyMainStamp(stamp)).status,'pending')
  state.receipt = null
  assert.equal((await verifyMainStamp(stamp)).status,'pending')
  state.tx = null
  assert.equal((await verifyMainStamp(stamp)).status,'pending')
  state.down = true
  assert.equal((await verifyMainStamp(stamp)).status,'offline')
})

// Optional independent read check. Never enabled by CI or the game.
test('Public KUB Mainnet headers and ECRECOVER on an ephemeral receipt',
  {skip:process.env.POSTWING_MAINNET_READ !== '1'}, async () => {
    const api = await fresh()
    const kub = await api.mainAnchor(day)
    assert.equal(kub?.source,'rpc')
    assert.equal(kub.hash,hash)
    const item = await flight(kub), seal = await api.signMainSeal(item)
    assert.equal(seal?.checkedByKUB,true)
    assert.equal((await api.checkMainSeal(item,seal)).source,'rpc')
    assert.equal((await api.mainAnchor('2026-12-14'))?.number,37847473)
  })
