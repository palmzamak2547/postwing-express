// Real signed flights with an isolated store and deterministic, read-only RPC fixture.
import assert from 'node:assert/strict'
import test,{after} from 'node:test'
import {encodeAbiParameters,encodeEventTopics,encodeFunctionResult,getAddress,keccak256,toHex} from 'viem'
import original from '../docs/evidence/express-2026-12-15.json' with {type:'json'}
import witness from '../docs/evidence/express-sol-2026-12-15.json' with {type:'json'}
import {eventScore} from '../public/event-score.js'
import {bookArtifact as book} from '../server/express-book-artifact.js'
import {bookRegister} from '../server/express-book.js'
import {startPractice} from '../scripts/dev.mjs'
import {cacheSet} from '../scripts/dev-store.mjs'

const app=await startPractice()
after(()=>app.close())
const {originalFlight,rankFlights}=await import('../server/express-ranks.js')
const {expressRequest}=await import('../server/express.js')
const {address,txHash,blockNumber}=eventScore,{kub}=original.record
const wallet=getAddress(toHex(101,{size:20})),relay=getAddress(toHex(102,{size:20}))
const code='0x'+book.data.slice(book.data.indexOf('fdfe')+4)
const headerHash=n=>keccak256(toHex('block '+n))
const request=async(day,fields={})=>(await expressRequest({op:'express-ranks',day,...fields},null,'local')).ranks
const event=book.abi.find(x=>x.name==='Registered')
async function evidence(ticket,n,hash){
 const {record,seal}=ticket
 const {data:input,score}=await bookRegister(record,seal),msg=seal.typedData.message
 const position={transactionHash:hash,blockNumber:toHex(n),transactionIndex:'0x0',blockHash:headerHash(n)}
 const topics=encodeEventTopics({abi:book.abi,eventName:'Registered',
  args:{digest:seal.digest,submitter:wallet,runHash:keccak256(toHex(record.id))}})
 const data=encodeAbiParameters(event.inputs.filter(i=>!i.indexed),
  [score,false,msg.replay,msg.blockNumber,msg.solSlot,msg.usdtEvent])
 const log={...position,address,topics,data,logIndex:'0x1',removed:false}
 const tx={...position,hash,from:relay,to:wallet,value:'0x0',chainId:'0x60',type:'0x0',v:'0xe3',
  input:'0x12341234'+address.toLowerCase().slice(2)+input.slice(2)}
 const receipt={...position,from:relay,to:wallet,status:'0x1',contractAddress:null,logs:[log]}
 return {n,log,tx,receipt,score}
}
async function fixture(t){
 const state={time:Date.parse('2026-12-15T23:59:45+07:00'),head:blockNumber+5,ranges:[],calls:0,
  rows:[await evidence(original,blockNumber,txHash),await evidence(witness,blockNumber+1,headerHash(3))]}
 t.mock.method(Date,'now',()=>state.time)
 await cacheSet('ranks.v2.'+kub.day,null,60)
 await cacheSet('relay.v1.'+witness.record.id,witness,3600)
 t.mock.method(globalThis,'fetch',async(url,{body})=>{
  assert.match(url,/^https:\/\/rpc\.(bit)?kubchain\.io$/)
  state.calls++
  if(state.offline)throw Error('offline')
  return Response.json(JSON.parse(body).map(({id,method,params:[arg]})=>{
   let result
   const row=state.rows.find(x=>x.tx.hash===arg)
   switch(method){
    case 'eth_chainId':result=state.chain??'0x60';break
    case 'eth_blockNumber':result=toHex(state.head);break
    case 'eth_getBlockByNumber':{
     const n=+arg
     result={number:arg,hash:headerHash(n),transactions:state.rows.filter(r=>r.n===n).map(r=>r.tx.hash)}
     if(!n)result.hash=kub.genesisHash
     if(n===kub.number)Object.assign(result,{hash:kub.hash,parentHash:kub.parentHash,timestamp:toHex(kub.timestamp)})
     if(n===kub.number-1)Object.assign(result,{hash:kub.parentHash,parentHash:headerHash(n-1),timestamp:toHex(kub.timestamp-3)})
     break
    }
    case 'eth_getLogs':
     assert.equal(arg.address,address)
     assert.deepEqual(arg.topics,[state.rows[0].log.topics[0]])
     state.ranges.push([+arg.fromBlock,+arg.toBlock])
     result=state.rows.filter(x=>x.n>=+arg.fromBlock&&x.n<=+arg.toBlock).map(x=>x.log)
     if(state.edit)result=state.edit(structuredClone(result))
     break
    case 'eth_getTransactionByHash':result=row.tx;break
    case 'eth_getTransactionReceipt':result=row.receipt;break
    case 'eth_getCode':result=state.code??code;break
    case 'eth_call':
     assert.equal(arg.to,address)
     result=encodeFunctionResult({abi:book.abi,functionName:'entries',result:[wallet,state.score??eventScore.score,false]})
     break
    default:throw Error('unexpected RPC '+method)
   }
   return {jsonrpc:'2.0',id,result}
  }).reverse())
 })
 return state
}

test('public daily ranks verify registrations, collapse an endorsed replay and expose no player identity',async t=>{
 const s=await fixture(t)
 const [r,same]=await Promise.all([request(),request(kub.day,{score:999999,id:witness.record.id})])
 assert.deepEqual(r,same)
 assert.equal(r.day,kub.day)
 assert.equal(r.status,'ready')
 assert.equal(r.through,s.head-2)
 assert.equal(r.missing,0)
 assert.deepEqual(r.rows,[{id:eventScore.id,txHash,helper:9,leg:0,guided:true,assisted:true,score:2902,
  course:original.record.replay.course,ticks:532,rank:1}])
 assert.equal(s.ranges.length,4)
 assert.ok(s.ranges.every(([a,b],i)=>b-a<5000&&a===(i?s.ranges[i-1][1]+1:kub.number)))
 assert.equal(s.ranges.at(-1)[1],s.head-2)
 const before=s.calls
 assert.deepEqual(await request(),r)
 assert.equal(s.calls,before)
 s.time+=31000
 s.head+=8
 const next=await request(kub.day)
 // No registrations since the previous head. The header travels with getLogs.
 assert.equal(s.calls-before,2)
 assert.equal(next.today,'2026-12-16')
 assert.deepEqual(next.rows,r.rows)
 assert.deepEqual(s.ranges.at(-1),[r.through+1,s.head-2])
})

test('a historical event still needs live evidence and a valid replay',async t=>{
 const s=await fixture(t)
 s.time+=60*86400000
 const r=await request(kub.day)
 assert.equal(r.archive,true)
 assert.equal(r.status,'ready')
 assert.deepEqual(s.ranges,[[blockNumber,blockNumber]])
 s.time+=31000
 s.offline=true
 assert.equal((await request(kub.day)).status,'unavailable')
 for(const day of [123,'other','2026-12-14','2026-12-16','2035-10-20',{},{toString:null}])
  await assert.rejects(request(day),/input/)
})

test('fail closed for a wrong chain, bytecode, entry, log, missing venue row or unconfirmed receipt',async t=>{
 const s=await fixture(t)
 for(const bad of [{chain:'0x61'},{code:'0x00'},{score:123},{head:blockNumber+1},
   {edit:()=>[]},{edit:logs=>logs.map(x=>({...x,removed:true}))},
   {edit:logs=>logs.map(x=>({...x,data:x.data.slice(0,2+64*2)+headerHash(12).slice(2)+x.data.slice(2+64*3)}))}]){
  const clean={...s}
  Object.assign(s,bad)
  const result=await request()
  assert.equal(result.status,'unavailable')
  assert.equal(result.rows,undefined)
  for(const key of Object.keys(bad))s[key]=clean[key]
 }
 assert.equal((await request()).status,'ready')
})

test('resume a bounded backfill at the next block without claiming a complete day',async t=>{
 const s=await fixture(t)
 s.head=kub.number+35000
 const first=await request()
 assert.equal(first.status,'partial')
 assert.equal(first.through,kub.number+29999)
 const second=await request()
 assert.equal(second.status,'ready')
 assert.deepEqual(second.rows,first.rows)
 assert.deepEqual(s.ranges.at(-1),[kub.number+30000,s.head-2])
})

test('resume inside a busy block and count unavailable ticket lookups once',async t=>{
 const s=await fixture(t)
 s.edit=logs=>logs.flatMap(log=>{
  if(log.transactionHash!==txHash)return [log]
  const missing=Array.from({length:6},(_,i)=>({...log,logIndex:toHex(i),
    topics:[...log.topics.slice(0,3),headerHash(200+i)]}))
  return [...missing,{...log,logIndex:'0x6'}]
 })
 const first=await request()
 assert.equal(first.status,'partial')
 assert.equal(first.missing,6)
 assert.equal(first.through,blockNumber-1)
 const next=await request()
 assert.equal(next.status,'ready')
 assert.equal(next.missing,6)
 assert.equal(next.rows.length,1)
 assert.equal(next.rows[0].id,original.record.id)
})

test('trace both witness orders and reject a changed replay or wrong parent commitment',async()=>{
 const lookup=async id=>id===original.record.id?original:witness
 const child=structuredClone(witness)
 child.record.id='A'.repeat(18)
 child.record.marks.usdt={parent:witness.record.id,digest:witness.seal.digest}
 assert.equal(await originalFlight(child,lookup),original.record.id)
 child.record.marks={usdt:child.record.marks.usdt,sol:child.record.marks.sol}
 assert.equal(await originalFlight(child,lookup),original.record.id)
 child.record.replay.result.score++
 await assert.rejects(originalFlight(child,lookup),/proof/)
 child.record.replay.result.score--
 child.record.marks.usdt.digest=original.seal.digest
 await assert.rejects(originalFlight(child,lookup),/proof/)
})

test('rank top 10 per route, leg, tips and assist, with game time as a tiebreaker',()=>{
 const flights=Array.from({length:13},(_,i)=>({id:String(i),root:String(i),leg:0,course:'one',
  guided:false,assisted:false,ticks:100-i,score:100+Math.floor(i/2)}))
 const leader=flights.at(-1)
 const ranks=rankFlights([{...leader,id:'endorsement'},...flights,
  ...[{leg:1},{course:'two'},{guided:true},{assisted:true}].map((fields,i)=>({...leader,...fields,id:'unique'+i,root:'unique'+i}))])
 assert.equal(ranks.length,14)
 assert.equal(ranks.filter(r=>r.rank===1).length,5)
 assert.deepEqual(ranks.slice(0,10).map(r=>r.id),['12','11','10','9','8','7','6','5','4','3'])
})
