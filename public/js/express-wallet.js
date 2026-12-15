import {S,$,t,esc,html,toast,dialog,on,button,local,save} from './ui.js'
import {relayAddress,relayMessage} from './express-core.js'
import {request,sessionRequest} from './net.js'

const hex=bytes=>'0x'+Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('')
const txt=value=>hex(new TextEncoder().encode(value))
const clear=msg=>{if($('ex-wallet-status'))$('ex-wallet-status').textContent=msg;else toast(msg)}
const required=(v,th,en)=>{if(!v)throw Error(t(th,en))}
const rejected=e=>e?.code===4001||e?.code==='ACTION_REJECTED'
const live=x=>x===active&&S.view==='ex-result'&&$('ex-wallet-status')
const marker=()=>'<p class="ex-fine" role="status" id="ex-wallet-status"></p>'
const pendingKey=id=>'pending-postmark-'+id
const pendingMemory=new Map()
let active=null

export function walletDialog(ticket,done){
 const {record,stamp}=ticket,marks=record.marks||{}
 const entry=stamp?.confirmed?null:stamp||pendingMemory.get(record.id)||local(pendingKey(record.id),null)
 const pending=relayAddress(entry?.address)&&/^0x[0-9a-f]{64}$/i.test(entry?.txHash)?entry:null
 active={ticket,done,pending}
 dialog(t('เพิ่มตราในใบส่ง','Add a public seal'),html`<p>${t('เปิดในเบราว์เซอร์กระเป๋า ที่อยู่และลายเซ็นจะปรากฏบนใบสาธารณะ','Use a wallet browser. Anyone with the ticket can see your address and signature.')}</p>
 ${!marks.sol?button('ex-sign:sol',t('ลงชื่อพยาน Solana','Sign as Solana witness'),'navy','sparkle'):html`<b>✓ Solana</b>`}
 ${!marks.usdt?button('ex-sign:usdt',t('ซองทองผู้ถือ USDT','USDT holder seal'),'gold','stamp'):html`<b>✓ USDT</b>`}
 <p class="small">${t('เซ็นข้อความฟรี ไม่มีการอนุมัติหรือโอนเหรียญ ซองทองต้องมี Bridged USDT บน KUB','Free message signing. No approvals or transfers. The gold seal requires Bridged USDT on KUB.')}</p>
 <hr class="line"><strong>KUB Mainnet (96)</strong>
 ${stamp?.confirmed?html`<p>✓ ${t('บันทึกแฮชแล้ว','Hash recorded')}</p>`:pending?button('ex-confirm',t('ตรวจธุรกรรม','Check transaction'),'frost','replay'):button('ex-estimate',t('ดูค่าแก๊สประทับแฮช','Estimate self-stamp gas'),'','kub')}
 ${pending?html`<a class="ex-jump" target="_blank" rel="noopener" href="https://kubscan.com/tx/${pending.txHash}">KUBSCAN ↗ ${pending.txHash}</a>`:''}
 <p class="small">${t('ประทับแฮชถึงตัวเองเสียค่าแก๊ส ใช้ส่งงานไม่ได้ เพิ่มพยานก่อนเพราะตราใหม่เปลี่ยนแฮช','A self-stamp costs gas and cannot be submitted as a score. Add witnesses first. Each seal changes the hash.')}</p>${marker()}`)
}
async function evm(){
 const provider=window.ethereum
 required(provider?.request,'เปิดในเบราว์เซอร์กระเป๋า EVM ที่รองรับ KUB Mainnet','Open in an EVM wallet browser on KUB Mainnet.')
 const chain=await provider.request({method:'eth_chainId'})
 required(Number(chain)===96,'เลือก KUB Mainnet (96) ในกระเป๋าแล้วลองอีกครั้ง','Select KUB Mainnet (96) in your wallet first.')
 const [address]=await provider.request({method:'eth_requestAccounts'})
 required(relayAddress(address),'เลือกที่อยู่ในกระเป๋า','Select a wallet address.')
 return {provider,address}
}
const explain=e=>rejected(e)?t('ยกเลิกแล้ว','Cancelled.'):e.message==='funds'?t('ยังไม่พบ Bridged USDT ในที่อยู่นี้','No Bridged USDT found at this address.'):e.message==='proof'?t('ลายเซ็นไม่ตรงกับใบส่ง','Signature does not match the ticket.'):e.message==='offline'?t('เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง','Connection failed. Try again.'):e.constructor===Error&&!e.code&&/^(เปิดใน|กรุณา|เลือก|กระเป๋า|Open in|Select |Wallet )/.test(e.message)?e.message:t('ยังตรวจไม่ได้ ตรวจเครือข่ายกับกระเป๋าแล้วลองอีกครั้ง','Unable to verify. Check your wallet and network.')
on('ex-sign',async kind=>{
 const x=active
 if(!live(x)||x.busy)return
 x.busy=true
 try{
  let address,signature
  const msg=a=>relayMessage(x.ticket.seal.digest,kind,a)
  if(kind==='sol'){
   const provider=window.phantom?.solana||window.solana
   required(provider?.connect&&provider?.signMessage,'เปิดในกระเป๋า Solana ที่รองรับการเซ็นข้อความ เช่น Phantom','Open in a Solana wallet with message signing, such as Phantom.')
   address=(await provider.connect()).publicKey.toString()
   if(!live(x))return
   signature=hex((await provider.signMessage(new TextEncoder().encode(msg(address)),'utf8')).signature)
  }else{
   const account=await evm()
   if(!live(x))return
   address=account.address
   signature=await account.provider.request({method:'personal_sign',params:[txt(msg(address)),address]})
  }
  if(!live(x))return
  clear(t('กำลังตรวจลายเซ็น…','Checking signature…'))
  const next=await sessionRequest({op:'express-witness',id:x.ticket.record.id,kind,address,signature},17000)
  if(!next.seal)throw Error('proof')
  x.done(next)
 }catch(e){if(live(x))clear(explain(e))}finally{x.busy=false}
})
on('ex-estimate',async()=>{
 const x=active
 if(!live(x)||x.busy||x.pending)return
 x.busy=true
 try{
  const {provider,address}=await evm()
  if(!live(x))return
  const fresh=await request({op:'express-check',id:x.ticket.record.id},16000)
  if(!live(x))return
  if(fresh.stamp){x.done(fresh);return}
  const tx={from:address,to:address,data:'0x50575331'+x.ticket.seal.digest.slice(2),value:'0x0',chainId:'0x60'}
  const [gas,price,code]=await Promise.all([provider.request({method:'eth_estimateGas',params:[tx]}),
    provider.request({method:'eth_gasPrice'}),provider.request({method:'eth_getCode',params:[address,'latest']})])
  required(code==='0x','เลือกกระเป๋าบุคคลที่ไม่มีโค้ดสัญญา','Select an account without contract code.')
  if(!live(x))return
  tx.type='0x0';tx.gasPrice=price
  x.intent={provider,tx}
  const cost=Number(BigInt(gas)*BigInt(price))/1e18
  dialog(t('ทวนธุรกรรมก่อนส่ง','Review before sending'),html`<p>${t('ส่งถึงตัวเองบน KUB Mainnet (96) เพื่อบันทึกแฮชถาวร เสียค่าแก๊สจริง ยกเลิกได้ก่อนยืนยัน','Send to yourself on KUB Mainnet (96) to store the hash permanently. You pay gas. Cancel before confirming.')}</p>
  <div class="ex-fact"><b>${t('จากและถึง','From and to')}</b><span>${esc(address)}</span></div>
  <div class="ex-fact"><b>PWS1</b><span>${tx.data}</span></div>
  <b>${t('ยอดโอน','Amount')} 0 KUB<br>${t('ค่าแก๊สประมาณ','Estimated gas')} ${cost.toPrecision(4)} KUB</b>
  <p class="small">${t('เช็กค่าจริงในกระเป๋า ไม่มีการมินต์หรือใช้ USDT','Check the final fee in your wallet. No mint or USDT transfer.')}</p>
  ${button('close',t('ยกเลิก','Cancel'),'frost','back')}${button('ex-send',t('เปิดกระเป๋าเพื่อยืนยัน','Review in wallet'),'','kub')}${marker()}`)
 }catch(e){if(live(x))clear(explain(e))}finally{x.busy=false}
})
on('ex-send',async()=>{
 const x=active
 if(!live(x)||x.busy||!x.intent||x.pending)return
 x.busy=true
 try{
  const {provider,tx}=x.intent
  const chain=await provider.request({method:'eth_chainId'})
  const [account]=await provider.request({method:'eth_accounts'})
  if(Number(chain)!==96||account?.toLowerCase()!==tx.from.toLowerCase())throw Error('network')
  if(!live(x))return
  const txHash=await provider.request({method:'eth_sendTransaction',params:[tx]})
  if(!/^0x[0-9a-f]{64}$/i.test(txHash))throw Error('network')
  x.pending={txHash,address:tx.from}
  pendingMemory.set(x.ticket.record.id,x.pending)
  save(pendingKey(x.ticket.record.id),x.pending)
  if(live(x))walletDialog(x.ticket,x.done)
  toast(t('ส่งแล้ว รอยืนยันบนเครือข่าย','Sent. Awaiting confirmations.'))
 }catch(e){if(live(x))clear(explain(e))}finally{x.busy=false}
})
on('ex-confirm',async()=>{
 const x=active
 if(!live(x)||!x.pending)return
 try{
  const {txHash,address}=x.pending
  const {stamp}=await sessionRequest({op:'express-stamp',id:x.ticket.record.id,address,txHash})
  if(stamp.confirmed){
   pendingMemory.delete(x.ticket.record.id)
   save(pendingKey(x.ticket.record.id),null)
   x.done({...x.ticket,stamp:{...stamp,address}})
  }else if(live(x)){
   clear(stamp.status==='pending'?t('รอครบ 3 การยืนยันแล้วตรวจอีกครั้ง','Recheck after 3 confirmations.'):stamp.status==='invalid'?t('ธุรกรรมไม่ตรงกับใบนี้','Transaction does not match.'):t('ยังติดต่อเครือข่ายไม่ได้','Cannot reach network yet.'))
  }
 }catch(e){if(live(x))clear(explain(e))}
})
