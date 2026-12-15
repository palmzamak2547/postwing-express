import {S,$,popup,html,esc,t,tr,on,go,refresh,button,dialog,toast} from './ui.js'
import {faceOf} from './shell.js'
import {fromBook} from './roster.js'
import {connected,inQueue,sync} from './net.js'

export const validID=id=>typeof id==='string'&&/^[A-Z0-9]{10}$/.test(id)
export const demo=()=>S.judge||S.p?.demo
export const shareable=()=>!demo()&&validID(S.id)
const validProof=pid=>typeof pid==='string'&&/^[a-f0-9]{32}$/.test(pid)
const leader=()=>fromBook(S.p,S.p.team[0])
const receipt=()=>S.p.chain?.[S.p.team[0]]
export const codeText=id=>validID(id)?id.slice(0,5)+' '+id.slice(5):'—'
const shareURL=()=>{
 // Never include the current search string, fragment, proof or sign-in data.
 const url=new URL('/',location.origin)
 url.searchParams.set('friend',S.id)
 return url.href
}

import {drawQR} from '../qr.js'
export {drawQR}

function historyLine(u){
 const old=receipt(),signed=validProof(old?.pid)
 const eligible=!!S.p.forged[u.id]||u.evolved
 const current=signed&&Number(old.form)===Number(u.evolved)
 const note=current?t('ประวัติจะแสดงเฉพาะครั้งที่เกมยืนยันการยืมแล้ว','Only verified assists appear in your history.')
  :signed?t('ใบรับรองเดิมใช้กับร่างก่อนหน้า ขอใบใหม่ได้ที่ “ประวัติ KUB”','The old certificate covers your Captain’s previous form. Get a new one in KUB records.')
  :eligible?t('เพื่อนยืมได้เลย ถ้าอยากเก็บประวัติการยืม ให้ขอใบรับรองผู้สร้างก่อนเพื่อนเริ่มด่าน','Friends can borrow now. To track assists, get a creator certificate before your friend starts.')
  :t('เพื่อนยืมได้เลย ถ้าอยากเก็บประวัติการยืม ให้เปลี่ยนร่างแล้วขอใบรับรองผู้สร้าง','Friends can borrow now. To track assists, evolve your Captain and get a creator certificate.')
 return html`<div class="loan-record"><p>${note}</p>
 ${signed?button('invite-history',t('ดูประวัติการยืม','Assist history'),'trim','stamp'):
 eligible?button('go:notary:'+u.id,t('ขอใบรับรองผู้สร้าง','Get creator certificate'),'trim','stamp'):''}</div>`
}
function openInvite(){
 if(demo())return
 const title=t('ให้เพื่อนยืมหัวหน้าทีม','Lend your Captain')
 if(!shareable()){
  dialog(title,html`<p>${t('เชื่อมต่ออินเทอร์เน็ตเพื่อรับรหัสเพื่อนก่อนส่งคำชวน','Connect to get a friend code before inviting anyone.')}</p>
  ${button('invite-retry',t('เชื่อมต่ออีกครั้ง','Reconnect'),'gold','wifi')}`)
  return
 }
 const u=leader(),native=typeof navigator.share==='function'
 const label=typeof u.id==='string'?t('หัวหน้าทีมที่คุณสร้าง','Custom Captain'):t('หัวหน้าทีม','Captain')
 const url=shareURL()
 const how=connected()&&!inQueue()?t('เพื่อนเรียกหัวหน้าทีมของคุณมาช่วยในด่านเนื้อเรื่องได้รอบละ 1 ครั้ง ตัวละครยังอยู่กับคุณ','Friends can call your Captain once per Story battle. Your Captain stays on your team.')
 :t('เพื่อนเรียกหัวหน้าทีมที่บันทึกออนไลน์ล่าสุดมาช่วยในด่านเนื้อเรื่องได้รอบละ 1 ครั้ง','Friends can call your last synced Captain once per Story battle.')
 dialog(title,html`<div class="loan-ticket">
 <div class="loan-info">
  <div class="loan-leader flex">${faceOf(u)}<div class="grow"><small>${label}</small>
   <h3>${esc(tr(u.name))} <span>Lv.${Number(u.level)}</span></h3></div></div>
  <p>${how}</p>
 </div>
 <div class="loan-scan">
  <canvas id="loan-qr" width="328" height="328" role="img" aria-label="${t('สแกนเพื่อยืมหัวหน้าทีม','Scan to borrow this Captain')}"></canvas>
  <b class="selectable" dir="ltr" title="${t('รหัสเพื่อน','Friend code')}">${codeText(S.id)}</b>
 </div>
 <div class="loan-actions">
  ${button('invite-copy',t('คัดลอกลิงก์','Copy link'),native?'frost grow':'gold grow','copy')}
  ${native?button('invite-share',t('แชร์','Share'),'gold grow','share'):''}
 </div>
 <input id="loan-link" type="text" readonly hidden dir="ltr" value="${esc(url)}" aria-label="${t('ลิงก์ชวนเพื่อน','Invite link')}">
 ${historyLine(u)}
 </div>`,'loan-dialog')
 if(!drawQR($('loan-qr'),url))$('loan-qr').hidden=true
}
on('invite-leader',openInvite)
on('invite-retry',async()=>{
 if(demo())return
 const el=popup.querySelector('[data-do="invite-retry"]')
 if(!el)return
 if(!await sync())throw Error('offline')
 if(!el.isConnected||demo())return
 if(S.view==='friends'||S.view==='profile'||S.view==='stats')refresh()
 openInvite()
})
on('invite-history',()=>{
 const pid=receipt()?.pid
 if(shareable()&&validProof(pid))go('proof',pid,undefined,true)
})
async function sendLink(share){
 const field=$('loan-link')
 if(!shareable()||!field||field.value!==shareURL())return
 try{
  if(share){
   if(navigator.userActivation?.isActive===false)return
   await navigator.share({title:'POSTWING',url:shareURL(),
    text:t('ยืมหัวหน้าทีมฉันไปช่วยผ่านด่านได้เลย!','Borrow my Captain for your next POSTWING battle!')})
   return
  }
  await navigator.clipboard.writeText(shareURL())
  toast(t('คัดลอกลิงก์แล้ว','Invite link copied'))
 }catch(e){
  if(e.name==='AbortError'||!field.isConnected||!shareable())return
  field.hidden=false;field.focus();field.select()
  toast(t('แตะค้างเพื่อคัดลอกลิงก์','Press and hold to copy the link.'))
 }
}
on('invite-copy',()=>sendLink(false))
on('invite-share',()=>sendLink(true))
