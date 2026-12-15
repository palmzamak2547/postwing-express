// Mainnet registry. Read-only RPC and data preparation only. The game cannot
// submit transactions here. A player must review every request in their wallet.
import {eventScore} from '../public/event-score.js'
import eventTicket from '../docs/evidence/express-2026-12-15.json' with {type:'json'}
import {bookDeploy,bookRegister,bookStatus,verifyBookTx,verifyMobileTx} from './express-book.js'
import {mobilePlan,plan,recoverMobile} from './mobile-plan.js'
import {relayAddress,passId} from '../public/js/express-core.js'
import {reserve,cacheGet,cacheSet} from './store.js'

const requireValid=(value,msg='input')=>{if(!value)throw Error(msg)}
const isHash=v=>typeof v==='string'&&/^0x[a-f0-9]{64}$/i.test(v)
const savedKey=id=>'registry.v1.'+id
const phoneKey=id=>'registry.phone.'+id
async function remember(id,receipt){
 if(receipt?.confirmed&&receipt.kind==='register'&&receipt.address===plan.address)
  await cacheSet(phoneKey(id),{address:receipt.address,txHash:receipt.txHash},31*86400).catch(()=>{})
}
export async function bookRequest(body,net,retrieve){
 const {id=eventTicket.record.id,action,address,txHash}=body
 requireValid(passId(id)&&['prepare','status','deploy','register','mobile','create2'].includes(action))
 if(action!=='prepare')requireValid(await reserve('registry.'+net,600,60),'rate')
 const ticket=id===eventTicket.record.id?eventTicket:await retrieve(id)
 const {record,seal}=ticket
 if(action==='prepare'){
  const registration=await bookRegister(record,seal)
  const saved=await cacheGet(phoneKey(id)).catch(()=>null)||await cacheGet(savedKey(id)).catch(()=>null)
  return {id,deploy:bookDeploy(),registration,saved,
   flight:{score:registration.score,day:record.kub.day,slot:record.sol.slot,digest:seal.digest,block:record.kub.number}}
 }
 if(action==='mobile'){
  requireValid(body.from==null||relayAddress(body.from))
  try{
   // A known registration needs only the canonical receipt check. Never prepare a
   // second transaction for this flight if the RPC is temporarily unavailable.
   if(id===eventScore.id&&seal.digest===eventScore.digest&&plan.address===eventScore.address){
    const receipt=await verifyMobileTx({record,seal,plan,kind:'register',txHash:eventScore.txHash})
    if(!receipt.confirmed||receipt.blockNumber!==eventScore.blockNumber||receipt.score!==eventScore.score)
     return {mobile:{stage:'unavailable'}}
    return {mobile:{stage:'recorded',address:plan.address,factory:plan.factory,receipt,
     flight:{id,digest:seal.digest,score:receipt.score,block:record.kub.number}}}
   }
   const mobile=await mobilePlan(ticket,body.from)
   if(mobile.stage==='recorded'){
    const saved=await cacheGet(phoneKey(id)).catch(()=>null)
    const r=saved?await verifyMobileTx({record,seal,plan,kind:'register',txHash:saved.txHash}):
     await recoverMobile(ticket,mobile).catch(()=>null)
    if(r?.confirmed){mobile.receipt=r;if(!saved)await remember(id,r)}
   }
   return {mobile}
  }catch{return {mobile:{stage:'unavailable'}}}
 }
 if(action==='create2'||(action==='register'&&address?.toLowerCase?.()===plan.address.toLowerCase())){
  requireValid(isHash(txHash)&&(body.from==null||relayAddress(body.from)))
  const receipt=await verifyMobileTx({record,seal,plan,txHash,kind:action==='create2'?'deploy':'register',from:body.from})
  await remember(id,receipt)
  return {receipt}
 }
 if(action==='status'){
  requireValid(relayAddress(address))
  return {status:await bookStatus(address,seal.digest)}
 }
 requireValid(isHash(txHash)&&(action==='deploy'||relayAddress(address)))
 const receipt=await verifyBookTx({kind:action,txHash,address,record,seal})
 if(action==='register'&&receipt.confirmed){
  const key=savedKey(id)
  if(!await cacheGet(key).catch(()=>true))await cacheSet(key,{address:receipt.address,txHash:receipt.txHash},31*86400).catch(()=>{})
 }
 return {receipt}
}
