// One immutable public ticket per flight. This service never writes a profile,
// grants currency, accepts a client board, or submits a transaction.
import {createHmac,timingSafeEqual} from 'node:crypto'
import {bookRequest} from './book-api.js'
import {dailyRanks} from './express-ranks.js'
import eventTicket from '../docs/evidence/express-2026-12-15.json' with {type:'json'}
import {verifyMessage} from 'viem'
import {canonical,commit} from '../chain/protocol.js'
import {dayNumber,dayString} from '../public/js/events.js'
import {flightPlan} from '../public/js/director.js'
import {replay,result} from '../public/js/battle.js'
import {relayConfig,passId,relayAddress,relayMessage,EXPRESS_VERSION} from '../public/js/express-core.js'
import {cacheGet,cacheSet,reserve} from './store.js'
import {mainAnchor,signMainSeal,verifyMainSeal,checkMainSeal,verifyMainStamp} from './main-seal.js'
import {solPost,validSolPost,verifySolMessage} from './sol-post.js'
import {usdtDay,usdtBalance,USDT} from './kub-usdt.js'

const ensure=(ok,msg='proof')=>{if(!ok)throw Error(msg)}
const TTL=31*86400
const cacheKey=id=>'relay.v1.'+id
const json=x=>JSON.parse(JSON.stringify(x))
let current
async function loadBoard(day){
 const kub=await mainAnchor(day)
 ensure(kub,'offline')
 const [sol,usdt]=await Promise.all([solPost(kub).catch(()=>null),usdtDay(kub.number)])
 ensure(sol&&validSolPost(kub,sol)&&usdt.day===day&&usdt.token.address===USDT.address,'offline')
 return {kub,sol,usdt}
}
export function expressBoard(){
 const day=dayString(dayNumber())
 if(current?.day===day&&Date.now()<current.expires)return current.value
 const entry={day,expires:Date.now()+15000}
 entry.value=loadBoard(day).then(board=>{
  if(board.usdt.transfer&&[board.kub,board.sol,board.usdt].every(x=>x.source!=='archive'))entry.expires=Date.now()+120000
  return board
 })
 current=entry
 return entry.value
}

// Bind the exact board for two hours, including the absence of a transfer.
// This handles a transfer arriving mid-flight, cold starts and the ICT rollover.
const tag=(data,key)=>createHmac('sha256',key).update('POSTWING/relay/v1/'+data).digest()
export function flightPass(board,now=Date.now(),key=process.env.PW_TICKET){
 const payload=Buffer.from(JSON.stringify({board,expires:now+7200000})).toString('base64url')
 return payload+'.'+tag(payload,key).toString('hex')
}
export function readPass(token,now=Date.now(),key=process.env.PW_TICKET){
 ensure(typeof token==='string'&&token.length<8192&&/^[a-zA-Z0-9_-]+\.[0-9a-f]{64}$/.test(token),'expired')
 const [payload,mac]=token.split('.')
 ensure(timingSafeEqual(tag(payload,key),Buffer.from(mac,'hex')),'expired')
 const {board,expires}=JSON.parse(Buffer.from(payload,'base64url').toString('utf8'))
 ensure(Number.isSafeInteger(expires)&&now<expires&&expires-now<=7200000,'expired')
 return board
}

export function simulateRelay(board,leg,inputs){
 const config=relayConfig(board,leg)
 try{
  const game=replay(config,inputs)
  return json({version:EXPRESS_VERSION,leg,inputs:game.inputs,result:result(game),assisted:game.usedHelper,
    guided:canonical(game.inputs)===canonical(flightPlan(config)),
    course:commit('relay/course',json(config))})
 }catch{throw Error('input')}
}
export function replayMatches(record){
 try{
  const r=record.replay
  return validSolPost(record.kub,record.sol)&&canonical(simulateRelay(record,r.leg,r.inputs))===canonical(r)
 }catch{return false}
}
async function issue(record){
 const seal=await signMainSeal(record)
 if(!seal)return {record,seal:null}
 const ticket={record,seal}
 await cacheSet(cacheKey(record.id),ticket,TTL)
 return ticket
}
async function retrieve(id){
 ensure(passId(id),'input')
 // The public event flight remains playable after its ordinary share link expires.
 const ticket=id===eventTicket.record.id?eventTicket:await cacheGet(cacheKey(id))
 ensure(ticket&&ticket.record?.id===id&&await verifyMainSeal(ticket.record,ticket.seal))
 return ticket
}
export async function verifyRelayMark(kind,address,signature,digest){
 const message=relayMessage(digest,kind,address)
 if(kind==='sol')return verifySolMessage(address,message,signature)
 if(kind!=='usdt'||!relayAddress(address)||typeof signature!=='string'||!/^0x[0-9a-f]{130}$/i.test(signature))return false
 try{return await verifyMessage({address,message,signature})}catch{return false}
}
// An endorsement creates a derivative ticket, never edits another player's card.
// Signatures prove a witness signed a flight, not that the witness played it.
async function endorse(ticket,body){
 const {kind,address,signature}=body
 const {record,seal}=ticket
 ensure(['sol','usdt'].includes(kind)&&!record.marks?.[kind]&&record.replay.result.outcome==='win')
 ensure(typeof address==='string'&&address.length<=50&&typeof signature==='string'&&signature.length<=132,'input')
 ensure(await verifyRelayMark(kind,address,signature,seal.digest))
 // Re-submitting the same witness cannot mint extra IDs. Verify possession
 // first, then derive the same opaque key from the parent and witness.
 const bytes=Buffer.from(commit('relay/witness',[seal.digest,kind,kind==='sol'?address:address.toLowerCase()]).slice(2),'hex')
 const id=Array.from(bytes.subarray(0,18),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('')
 const previous=await cacheGet(cacheKey(id))
 if(previous&&await verifyMainSeal(previous.record,previous.seal))return previous
 const mark={address,signature,digest:seal.digest,parent:record.id}
 if(kind==='usdt'){
  const holding=await usdtBalance(address).catch(()=>null)
  ensure(holding,'offline')
  ensure(holding.eligible,'funds')
  // Do not republish a wallet balance.
  mark.block=holding.block
  mark.blockHash=holding.blockHash
  mark.token=USDT.address
 }
 return issue({...record,id,marks:{...record.marks,[kind]:mark}})
}
export async function expressRequest(body,player,net,makeId){
 const {op}=body
 if(op==='express-book')return bookRequest(body,net,retrieve)
 if(op==='express-ranks'){
  ensure(await reserve('exranks.'+net,120,60),'rate')
  return {ranks:await dailyRanks(body.day,retrieve,replayMatches)}
 }
 if(op==='express'){
  const board=await expressBoard()
  return {board:{...board,pass:flightPass(board)}}
 }
 if(op==='express-check'){
  ensure(await reserve('exread.'+net,240,60),'rate')
  const ticket=await retrieve(body.id)
  const check=await checkMainSeal(ticket.record,ticket.seal)
  ensure(check.valid&&replayMatches(ticket.record))
  const stored=await cacheGet('postmark.v1.'+body.id)
  const stamp=stored?await verifyMainStamp({...stored,digest:ticket.seal.digest}):null
  const {kub,sol,usdt}=ticket.record
  const pass=kub.day===dayString(dayNumber())?flightPass({kub,sol,usdt}):null
  return {...ticket,check,pass,stamp:stamp?{...stamp,address:stored.address}:null}
 }
 ensure(player,'guest')
 ensure(await reserve('exwrite.'+player,24,60),'rate')
 if(op==='express-finish'){
  const board=body.pass===undefined?await expressBoard():readPass(body.pass)
  ensure(board.kub.day===body.day&&board.sol.digest===body.route,'expired')
  const played=simulateRelay(board,body.leg,body.inputs)
  ensure(played.result.digest===body.digest&&played.result.outcome==='win')
  return issue({...board,id:makeId(18),replay:played,issuedAt:Math.floor(Date.now()/1000)})
 }
 if(op==='express-witness')return endorse(await retrieve(body.id),body)
 if(op==='express-stamp'){
  const {seal}=await retrieve(body.id)
  ensure(relayAddress(body.address)&&typeof body.txHash==='string'&&/^0x[a-f0-9]{64}$/i.test(body.txHash),'input')
  const stamp=await verifyMainStamp({txHash:body.txHash,address:body.address,digest:seal.digest})
  if(stamp.confirmed&&!await cacheGet('postmark.v1.'+body.id))await cacheSet('postmark.v1.'+body.id,{...stamp,address:body.address},TTL)
  return {stamp}
 }
 throw Error('input')
}
