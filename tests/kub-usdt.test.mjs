import test from 'node:test'
import assert from 'node:assert/strict'
import {toHex,zeroAddress,zeroHash} from 'viem'
import {USDT,makeUsdtReader} from '../server/kub-usdt.js'

// Public block/receipt fields sampled from KUB 96. Participant topics are synthetic.
const first=37876272n,top=37889226n,head=top-15n,proof=37879893n
const tx='0x1044e26ba38a9dfc00a3b37c5f7a00a91584b56ea13f5281e64a15bf4a66c3e5'
const blockHash='0x808df9a8f75e1fcf3cfc3db2f4d04855cadfb5f9a06d884988023897d0a5959b'
const word=value=>toHex(value,{size:32})
const topics=['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',word(1),word(2)]
const log={blockNumber:proof,blockHash,transactionHash:tx,logIndex:0,topics,
  address:'0x21cdc3706b8c7b1836df0e533dd884069521350b',removed:false,data:word(1_000_000)}
const expected={block:37879893,blockHash,timestamp:1797278464,tx,logIndex:0,
  amount:'1',amountRaw:'1000000',url:'https://kubscan.com/tx/'+tx}

function fixture(){
  const blocks=new Map([
    [0n,{timestamp:1619590997n,hash:'0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'}],
    [first-1n,{timestamp:1797267598n,hash:'0xfdf91a9faf72aa3c31c7770556c039cf89229bea8731e0c8cdfacc8a40bec85d'}],
    [first,{timestamp:1797267601n,hash:'0x0b99af5a157f3168778080aed9f5e738a3a75a3479ddacac47ce7608bf11f8ad'}],
    [proof,{timestamp:1797278464n,hash:blockHash}],
    [head,{timestamp:1797306420n,hash:'0x275afc19b9f3b6d04fdf33977b78912dee4bcfa059178a0d9eb3dfc7f14b5428'}],
    [top,{timestamp:1797306465n,hash:'0xb818e453c525cd1bf17422f6be3b461934142e1292617fa49f467b2ff0f039f3'}]
  ])
  const state={
    ms:1797306466000,chain:96,blocks,pages:[],calls:[],logs:[log],opens:0,
    token:{name:'Bridged Tether USD',symbol:'USDT',decimals:6,balanceOf:1n},
    receipt:{status:'success',transactionHash:tx,blockNumber:proof,blockHash,logs:[log]}
  }
  const client={
    getChainId:()=>state.chain,
    getBlock({blockNumber:n=top}){
      const fallback=number=>({timestamp:1797267601n+(number-first)*3n,hash:word(number)})
      const b=blocks.get(n)??fallback(n)
      return {number:n,parentHash:n?(blocks.get(n-1n)??fallback(n-1n)).hash:zeroHash,...b}
    },
    readContract(query){state.calls.push(query);return state.token[query.functionName]},
    getLogs(query){state.pages.push(query);return state.logs},
    getTransactionReceipt:({hash})=>hash===tx?state.receipt:null
  }
  const open=()=>{state.opens++;return client}
  return Object.assign(state,makeUsdtReader({open,now:()=>state.ms}))
}

test('venue receipt matches the dated archive, with no wallet addresses in the public proof',async()=>{
  const f=fixture()
  const [a,b]=await Promise.all([f.usdtDay(),f.usdtDay()])
  assert.deepEqual(a,{source:'rpc',day:'2026-12-15',token:USDT,transfer:expected})
  assert.deepEqual(a,b)
  assert.equal(f.opens,1)
  assert.equal(f.pages.length,1)
  const {address,fromBlock,toBlock,event,strict}=f.pages[0]
  assert.equal(address.toLowerCase(),log.address)
  assert.equal(event.name,'Transfer')
  assert.equal(strict,true)
  assert.equal(fromBlock,first)
  assert.equal(toBlock,first+4999n)
  assert.equal((await f.usdtDay()).source,'cache')
  f.ms+=600001
  assert.equal((await f.usdtDay()).source,'offline') // Simulated RPC still shows an old head.
})

test('a zero-value transfer, mint, burn, self-transfer, removed log or wrong token cannot unlock',async()=>{
  const f=fixture()
  f.logs=[{...log,data:zeroHash},{...log,topics:[topics[0],zeroHash,word(2)]},
    {...log,topics:[topics[0],word(1),zeroHash]},{...log,topics:[topics[0],word(1),word(1)]},
    {...log,removed:true},{...log,address:'0x7d984C24d2499D840eB3b7016077164e15E5faA6'}]
  const daily=await f.usdtDay(Number(first))
  assert.equal(daily.source,'rpc')
  assert.equal(daily.transfer,null)
  assert.deepEqual(f.pages.map(p=>[p.fromBlock,p.toBlock]),[
    [first,first+4999n],[first+5000n,first+9999n],[first+10000n,head]
  ])
  f.ms+=30001
  f.logs=[{...log,logIndex:1},log]
  assert.deepEqual((await f.usdtDay(Number(first+1n))).transfer,expected)
})

test('mismatched provenance, fork, timestamp and receipt never fall through to the archive',async()=>{
  for(const mutate of [
    f=>f.chain=25925,
    f=>f.blocks.get(0n).hash=word(9),
    f=>f.token.decimals=18,
    f=>f.token.symbol='KUSDT',
    f=>f.token.name='Tether USD',
    f=>f.blocks.get(first).parentHash=word(9),
    f=>f.blocks.get(proof).timestamp=1797267599n,
    f=>f.blocks.get(proof).hash=word(9),
    f=>f.receipt.status='reverted',
    f=>f.receipt.transactionHash=word(9),
    f=>f.receipt.blockHash=word(9),
    f=>f.receipt.logs=[],
    f=>f.receipt.logs=[{...log,data:word(2)}],
    f=>f.receipt.logs=[{...log,topics:[topics[0],word(2),word(1)]}],
    f=>f.receipt.logs=[{...log,removed:true}]
  ]){
    const f=fixture()
    mutate(f)
    const result=await f.usdtDay(Number(first))
    assert.deepEqual(result,{day:'2026-12-15',source:'offline',token:USDT,transfer:null},String(mutate))
  }
})

test('an outage may replay the public receipt on its Bangkok day only, never a balance',async()=>{
  let ms=Date.parse('2026-12-15T23:59:59.999+07:00')
  const reader=makeUsdtReader({open(){throw new DOMException('offline','TimeoutError')},now:()=>ms})
  assert.deepEqual(await reader.usdtDay(),{source:'archive',day:'2026-12-15',token:USDT,transfer:expected})
  await assert.rejects(reader.usdtBalance(USDT.address),/usdt unavailable/)
  ms++
  assert.deepEqual(await reader.usdtDay(),{source:'offline',day:'2026-12-16',token:USDT,transfer:null})
  ms=Date.parse('2026-12-15T01:00:00+07:00')
  assert.equal((await reader.usdtDay()).transfer,null)
})

test('balanceOf uses one pinned block, keeps micro-units exact and rechecks every call',async()=>{
  const f=fixture()
  const preview=()=>f.usdtBalance(USDT.address)
  const result=await preview()
  assert.equal(result.balance,'0.000001')
  assert.equal(result.raw,'1')
  assert.equal(result.eligible,true)
  assert.equal(result.block,Number(head))
  assert.equal(result.blockHash,f.blocks.get(head).hash)
  assert.equal(result.timestamp,Number(f.blocks.get(head).timestamp))
  assert.ok(f.calls.every(call=>call.address===USDT.address&&call.blockNumber===head))
  assert.equal(f.calls.at(-1).functionName,'balanceOf')
  assert.deepEqual(f.calls.at(-1).args,[USDT.address])
  f.token.balanceOf=0n
  assert.equal((await preview()).eligible,false)
  f.token.balanceOf=1234567890123456789012345n
  assert.equal((await preview()).balance,'1234567890123456789.012345')
  f.ms+=91_000
  await assert.rejects(preview(),/usdt unavailable/)
})

test('the optional holder preview rejects invalid addresses before opening RPC',async()=>{
  const f=fixture()
  for(const bad of [null,{},zeroAddress,'0x1234',USDT.address+'a']){
    await assert.rejects(f.usdtBalance(bad),/invalid address/)
  }
  assert.equal(f.opens,0)
  f.chain=1
  await assert.rejects(f.usdtBalance(USDT.address),/usdt unavailable/)
  assert.deepEqual(f.calls,[])
})
