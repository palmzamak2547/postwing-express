// Imported on demand by the mobile book. This relay can request only a
// transaction on KUB. Neither the app nor the server receives signing keys.
import {SignClient} from '@walletconnect/sign-client'

const chain='eip155:96',method='eth_sendTransaction'
function accountOf(session){
 if(!session||!Number.isFinite(session.expiry)||session.expiry*1000<=Date.now())return
 for(const key of [chain,'eip155']){
  const ns=session.namespaces[key]
  const a=ns?.accounts?.find(x=>/^eip155:96:0x[0-9a-f]{40}$/i.test(x))
  if(a&&ns.methods?.includes(method))return a.split(':')[2]
 }
}
let init
export async function openWallet(projectId,onPair,onChange,restoreOnly=false){
 if(!/^[0-9a-f]{32}$/.test(projectId))throw Error('ยังไม่ได้ตั้งค่าการเชื่อมกระเป๋า')
 init??=SignClient.init({projectId,customStoragePrefix:'postwing-mainnet',telemetryEnabled:false,logger:'silent',
  metadata:{name:'POSTWING',description:'ExpressBook on KUB Mainnet',url:location.origin,icons:[location.origin+'/art/icon-192.png']}}).catch(e=>{init=null;throw e})
 const client=await init
 let s=client.session.getAll().find(accountOf)
 if(!s&&restoreOnly)return null
 if(!s){
  const {uri,approval}=await client.connect({optionalNamespaces:{eip155:{chains:[chain],methods:[method],events:['accountsChanged','chainChanged']}}})
  if(!/^wc:[0-9a-f]{64}@2\?[^\s#]{1,2048}$/i.test(uri)||!new URLSearchParams(uri.split('?')[1]).get('symKey'))throw Error('สร้างคำขอเชื่อมกระเป๋าไม่ได้')
  const encoded=encodeURIComponent(uri)
  onPair('https://applink.kubwallet.com/wc?uri='+encoded,'kubwallet://wc?uri='+encoded)
  s=await approval()
 }
 const topic=s.topic
 const current=()=>accountOf(client.session.get(topic))
 if(!current())throw Error('กระเป๋านี้ไม่ได้เปิด KUB Mainnet 96')
 const changed=e=>{if(e.topic===topic){detach();onChange()}}
 const event=e=>{if(['accountsChanged','chainChanged'].includes(e.params?.event?.name))changed(e)}
 const listeners=[['session_delete',changed],['session_expire',changed],['session_update',changed],['session_event',event]]
 const detach=()=>{for(const [name,fn] of listeners)client.off(name,fn)}
 for(const [name,fn] of listeners)client.on(name,fn)
 return {
  detach,
  async disconnect(){await client.disconnect({topic,reason:{code:6000,message:'User disconnected'}});detach()},
  async request(req,onSent){
   const a=current()
   if(!a)throw Error('การเชื่อมต่อหมดอายุ')
   if(req.method==='eth_accounts'||req.method==='eth_requestAccounts')return [a]
   if(req.method==='eth_chainId')return '0x60'
   if(req.method!==method||req.params?.[0]?.from?.toLowerCase()!==a.toLowerCase())throw Error('กระเป๋าเปลี่ยนไป')
   const sent=e=>{
    if(e.topic!==topic||e.chainId!==chain||e.request?.method!==method)return
    client.off('session_request_sent',sent)
    onSent?.()
   }
   client.on('session_request_sent',sent)
   try{return await client.request({topic,chainId:chain,request:{method,params:req.params}})}
   finally{client.off('session_request_sent',sent)}
  }
 }
}
