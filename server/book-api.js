// Mainnet registry. Read-only RPC and data preparation only. The game cannot
// submit transactions here. A player must review every request in their wallet.
import eventTicket from '../docs/evidence/express-2026-12-15.json' with {type:'json'}
import {bookDeploy,bookRegister,bookStatus,verifyBookTx} from './express-book.js'
import {relayAddress,passId} from '../public/js/express-core.js'
import {reserve,cacheGet,cacheSet} from './store.js'

const requireValid=(value,msg='input')=>{if(!value)throw Error(msg)}
const isHash=v=>typeof v==='string'&&/^0x[a-f0-9]{64}$/i.test(v)
const savedKey=id=>'registry.v1.'+id
export async function bookRequest(body,net,retrieve){
 const {id=eventTicket.record.id,action,address,txHash}=body
 requireValid(passId(id)&&['prepare','status','deploy','register'].includes(action))
 if(action!=='prepare')requireValid(await reserve('registry.'+net,600,60),'rate')
 const ticket=id===eventTicket.record.id?eventTicket:await retrieve(id)
 const {record,seal}=ticket
 if(action==='prepare'){
  const registration=await bookRegister(record,seal)
  const saved=await cacheGet(savedKey(id)).catch(()=>null)
  return {id,deploy:bookDeploy(),registration,saved,
   flight:{score:registration.score,day:record.kub.day,slot:record.sol.slot,digest:seal.digest,block:record.kub.number}}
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
