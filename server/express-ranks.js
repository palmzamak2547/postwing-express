// Read-only ExpressBook index. The indexed address is a transaction submitter.
// Only the signed flight and its registration are public rank data.
import {decodeEventLog,decodeFunctionData,keccak256,toEventSelector,toFunctionSelector,toHex} from 'viem'
import {canonical,HASH} from '../chain/protocol.js'
import {eventScore} from '../public/event-score.js'
import {dayNumber,dayString} from '../public/js/events.js'
import {passId} from '../public/js/express-core.js'
import {bookArtifact as book} from './express-book-artifact.js'
import {verifyMobileTx} from './express-book.js'
import {mainAnchor} from './main-seal.js'
import {plan,read} from './mobile-plan.js'
import {cacheGet,cacheSet} from './store.js'

const venue='2026-12-15'
const {address}=plan
const registered=toEventSelector(book.abi.find(x=>x.name==='Registered'))
const selector=toFunctionSelector(book.abi.find(x=>x.name==='register')).slice(2)
const venueRun=keccak256(toHex(eventScore.id))
const pinned=({log,args})=>log.transactionHash===eventScore.txHash&&args.digest===eventScore.digest&&args.runHash===venueRun
const requireMatch=ok=>{if(!ok)throw Error('proof')}
const quantity=x=>{
 requireMatch(typeof x==='string'&&/^0x(0|[1-9a-f][0-9a-f]*)$/.test(x)&&Number.isSafeInteger(+x))
 return +x
}
const block=n=>['eth_getBlockByNumber',[toHex(n),false]]
const perPage=5000,pages=6,perRequest=6
const inFlight=new Map()

// A second witness may appear before the first in JSONB. Prove each step
// against the signed parent instead of assuming that the keys are ordered.
export async function originalFlight(ticket,retrieve){
 const {record}=ticket
 const marks=Object.entries(record.marks||{})
 if(!marks.length)return record.id
 requireMatch(marks.every(([key])=>key==='sol'||key==='usdt'))
 for(const [kind,mark] of marks){
  requireMatch(passId(mark.parent))
  const parent=await retrieve(mark.parent)
  const source=parent.record
  if(parent.seal.digest!==mark.digest||source.marks?.[kind])continue
  const expected={...source,id:record.id,marks:{...source.marks,[kind]:mark}}
  if(canonical(expected)===canonical(record))return originalFlight(parent,retrieve)
 }
 throw Error('proof')
}

// A smart account can wrap register() inside another call. The decoded ID
// is just a lookup hint. The signed ticket, receipt, entries and replay must agree.
function candidate(tx,hash,runHash){
 requireMatch(tx?.hash===hash&&typeof tx.input==='string')
 let pos=2
 while((pos=tx.input.indexOf(selector,pos))>=0){
  const start=pos
  pos+=selector.length
  if(start%2)continue
  try{
   const call=decodeFunctionData({abi:book.abi,data:'0x'+tx.input.slice(start)})
   const id=call.args[0].runId
   if(passId(id)&&keccak256(toHex(id))===runHash)return id
  }catch{}
 }
 return null
}

async function verifiedRow({log,args},tx,anchor,retrieve,replayMatches){
 // The public venue ID needs no discovery call. verifyMobileTx still reads
 // the transaction, receipt, contract and canonical header for every flight.
 const txHash=log.transactionHash,id=pinned({log,args})?eventScore.id:candidate(tx,txHash,args.runHash)
 if(!id)return null
 let ticket,root
 try{
  ticket=await retrieve(id)
  root=await originalFlight(ticket,retrieve)
 }catch(e){
  // A public registration can outlive its 31-day ticket. Do not infer
  // its class or parent from an unverified transaction.
  if(e.message==='proof')return null
  throw e
 }
 const {record,seal}=ticket,{replay}=record
 requireMatch(record.kub.day===anchor.day&&record.kub.hash===anchor.hash&&
  args.digest===seal.digest&&args.replay===seal.typedData.message.replay&&
  args.solSlot===BigInt(record.sol.slot)&&args.usdtEvent===seal.typedData.message.usdtEvent&&
  args.score===replay.result.score&&replayMatches(record))
 const receipt=await verifyMobileTx({...ticket,plan,txHash,kind:'register'})
 requireMatch(receipt.confirmed&&receipt.blockNumber===quantity(log.blockNumber)&&
  receipt.digest===args.digest&&receipt.score===args.score&&receipt.from===args.submitter&&receipt.holder===args.holder)
 if(id===eventScore.id)requireMatch(txHash===eventScore.txHash&&receipt.blockNumber===eventScore.blockNumber&&
  args.digest===eventScore.digest&&args.score===eventScore.score)
 // Express v1 assigns couriers 4..11 by the last transfer byte. Only show
 // the portrait when the verified replay actually used this helper.
 const helper=replay.assisted?4+parseInt(record.usdt.transfer.tx.slice(-2),16)%8:null
 return {id,root,txHash,helper,leg:replay.leg,course:replay.course,guided:replay.guided,
  assisted:replay.assisted,score:args.score,ticks:replay.result.ticks}
}

// Store only the top ten per identical course and ruleset. With an immutable
// score and stable root tie-break, an evicted flight cannot re-enter via a witness.
export function rankFlights(rows){
 const groups=new Map()
 for(const row of rows){
  const key=[row.leg,row.course,row.guided,row.assisted].join('/')
  if(!groups.has(key))groups.set(key,new Map())
  const flights=groups.get(key)
  if(!flights.has(row.root)||row.id===row.root)flights.set(row.root,row)
 }
 return [...groups.values()].flatMap(group=>[...group.values()]
  .sort((a,b)=>b.score-a.score||a.ticks-b.ticks||a.root.localeCompare(b.root))
  .slice(0,10).map((row,i)=>({...row,rank:i+1})))
}

function entries(logs,from,to,anchor,after){
 requireMatch(Array.isArray(logs))
 const found=[]
 for(const log of logs){
  const n=quantity(log.blockNumber),idx=quantity(log.logIndex)
  requireMatch(n>=from&&n<=to&&!log.removed&&log.address.toLowerCase()===address.toLowerCase()&&
   HASH.test(log.transactionHash)&&log.topics.length===4&&log.topics[0]===registered&&log.data.length===386)
  if(n===from&&idx<=after)continue
  const {args}=decodeEventLog({abi:book.abi,data:log.data,topics:log.topics,strict:true})
  // Route midnight, not the day the wallet happened to save the score.
  if(args.blockNumber===BigInt(anchor.number))found.push({log,args,n,idx})
 }
 return found
}

async function update(day,archive,retrieve,replayMatches,deadline){
 const key='ranks.v2.'+day+(archive?'.archive':'')
 const previous=await cacheGet(key)
 if(previous?.complete&&Date.now()-previous.checked<30000)return previous
 const [anchor,[height,code,checkpoint]]=await Promise.all([
  mainAnchor(day),read(['eth_blockNumber'],['eth_getCode',[address,'latest']],...previous?[block(previous.through)]:[])
 ])
 requireMatch(anchor?.day===day&&address===eventScore.address)
 const confirmed=quantity(height)-2
 requireMatch(confirmed>=eventScore.blockNumber&&keccak256(code)===book.runtimeHash)
 // If the last indexed block is no longer canonical, rebuild from the route.
 const saved=previous&&checkpoint?.hash===previous.hash&&confirmed>=previous.through?previous:null
 const start=archive?eventScore.blockNumber:anchor.number
 const head=archive?eventScore.blockNumber:confirmed
 const from=saved?saved.through+1:start,to=Math.min(head,from+pages*perPage-1)
 requireMatch(from<=head+1)
 if(from>head)return {...saved,checked:Date.now(),complete:true}
 const ranges=[]
 for(let n=from;n<=to;n+=perPage)ranges.push([n,Math.min(to,n+perPage-1)])
 deadline.throwIfAborted()
 const [end,...replies]=await read(block(to),...ranges.map(([a,b])=>['eth_getLogs',[{address,topics:[registered],fromBlock:toHex(a),toBlock:toHex(b)}]]))
 const pending=replies.flatMap((logs,i)=>entries(logs,...ranges[i],anchor,i===0?saved?.after??-1:-1))
  .sort((a,b)=>a.n-b.n||a.idx-b.idx)
 const batch=pending.slice(0,perRequest),next=pending[perRequest]
 const through=next?next.n-1:to
 const last=batch.at(-1),after=next&&last.n===next.n?last.idx:-1
 deadline.throwIfAborted()
 const unknown=batch.filter(item=>!pinned(item))
 const queries=unknown.map(({log})=>['eth_getTransactionByHash',[log.transactionHash]])
 if(through!==to)queries.push(block(through))
 const txs=queries.length?await read(...queries):[]
 const header=through===to?end:txs.pop()
 requireMatch(quantity(header.number)===through&&HASH.test(header.hash))
 const checked=await Promise.all(batch.map(item=>verifiedRow(item,txs[unknown.indexOf(item)],anchor,retrieve,replayMatches)))
 const rows=rankFlights([...(saved?.rows||[]),...checked.filter(Boolean)])
 const eventSeen=saved?.eventSeen||checked.some(row=>row?.id===eventScore.id)
 if(day===venue&&through>=eventScore.blockNumber)requireMatch(eventSeen)
 const state={through,hash:header.hash,after,complete:through===head,eventSeen,rows,
  missing:(saved?.missing||0)+checked.filter(x=>!x).length,checked:Date.now()}
 deadline.throwIfAborted()
 await cacheSet(key,state,31*86400)
 return state
}

export async function dailyRanks(day,retrieve,replayMatches){
 const current=dayNumber(),today=dayString(current)
 day??=today
 if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day))throw Error('input')
 const archive=day<dayString(current-30)
 if(day<venue||day>today||
    archive&&day!==venue||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)throw Error('input')
 const base={day,today,venue,archive}
 try{
  if(!inFlight.has(day)){
   const deadline=AbortSignal.timeout(7000)
   const timeout=new Promise((_,reject)=>deadline.addEventListener('abort',()=>reject(Error('offline')),{once:true}))
   const value=Promise.race([update(day,archive,retrieve,replayMatches,deadline),timeout]).finally(()=>inFlight.delete(day))
   inFlight.set(day,value)
  }
  const {through,complete,rows,missing}=await inFlight.get(day)
  return {...base,status:complete?'ready':'partial',through,missing,rows:rows.map(({root,...publicRow})=>publicRow)}
 }catch{return {...base,status:'unavailable'}}
}
