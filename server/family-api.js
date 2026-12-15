// The wallet pays gas. Discovery belongs to the player who first made the
// variant, even if a different player registers their own offspring first.
import {stampPreview} from './stamp-preview.js'
import {toHex} from 'viem'
import {loadPlayer,reserve,cacheGet,cacheSet,proof} from './store.js'
import {familyPlan,familyEntry,familyRegister,familyTopic,verifyFamilyTx} from './family-contract.js'
import {read,prepareMobile} from './mobile-plan.js'
import {relayAddress} from '../public/js/express-core.js'

const ok=(v,msg='input')=>{if(!v)throw Error(msg)}
const hash=x=>typeof x==='string'&&/^0x[a-f0-9]{64}$/i.test(x)
async function findTx(fields,head){
 const key='family.tx.'+fields.child
 const saved=await cacheGet(key).catch(()=>null)
 if(hash(saved))return saved
 const [logs]=await read(['eth_getLogs',[{address:familyPlan.address,topics:[familyTopic,fields.child],
  fromBlock:toHex(Math.max(0,head-1500)),toBlock:toHex(head)}]])
 return Array.isArray(logs)&&logs.length===1&&!logs[0].removed?logs[0].transactionHash:null
}

export async function familyRequest(body,player){
 const {id,action,from,txHash}=body
 ok(typeof id==='string'&&/^fm[a-f0-9]{16}$/.test(id))
 ok(['mobile','register'].includes(action)&&(!from||relayAddress(from)))
 ok(Object.keys(body).every(k=>['op','action','id',...(action==='mobile'?['from']:['address','txHash'])].includes(k)))
 if(action==='register')ok(hash(txHash)&&body.address===familyPlan.address)
 ok(await reserve('family.'+player,60,60),'rate')
 const {state}=(await loadPlayer(player))||{}
 const result=state?.merges?.[id]
 ok(result&&state.units?.[id]&&state.forged?.[id]&&!state.demo,'unit')
 const {left,right,child,recipe,variant,share,discoverer}=result
 const first=await proof('family.v1.'+recipe+'.'+variant)
 ok(first?.kind==='family'&&hash(discoverer)&&first.data?.discoverer===discoverer,'proof')
 const fields={left,right,child,recipe,variant,share,discoverer}
 async function check(txHash){
  const r=await verifyFamilyTx({fields,txHash})
  if(r?.confirmed)await cacheSet('family.tx.'+child,r.txHash,31*86400).catch(()=>{})
  return r
 }
 if(action==='register')return {receipt:await check(txHash)}
 try{
  const mint=async recipient=>(await familyRegister({...fields,recipient})).data
  const flight={id,digest:child,image:stampPreview(fields),variant,share,discoverer,left,right,recipe}
  const mobile=await prepareMobile(familyPlan,familyPlan.runtimeHash,flight,mint,from,async()=>{
   const entry=await familyEntry(fields)
   return entry.recorded?entry:null
  },3500000)
  if(mobile.stage==='recorded'){
   const tx=await findTx(fields,mobile.head).catch(()=>null)
   if(hash(tx))mobile.receipt=await check(tx).catch(()=>null)
  }
  return {mobile}
 }catch{return {mobile:{stage:'unavailable'}}}
}
