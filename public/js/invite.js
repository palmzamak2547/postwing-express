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

// One byte-mode QR, version 4-L (80 data + 20 parity bytes, one block).
// Render locally. Longer preview hostnames can still use Copy or Share.
export function drawQR(canvas,url){
 const bytes=new TextEncoder().encode(url)
 const ctx=canvas.getContext('2d')
 if(bytes.length>78||!ctx)return false
 const data=new Uint8Array(80)
 data[0]=0x40|(bytes.length>>4)
 data[1]=bytes.length<<4
 for(let i=0;i<bytes.length;i++){
  data[i+1]|=bytes[i]>>4
  data[i+2]=bytes[i]<<4
 }
 for(let i=bytes.length+2;i<80;i++)data[i]=(i-bytes.length)%2?0x11:0xec

 // Reed–Solomon generator over GF(256), primitive polynomial x^8 + x^4 + x^3 + x^2 + 1.
 function mul(a,b){
  let v=0
  while(b){if(b&1)v^=a;a=(a<<1)^(a&128?0x11d:0);b>>=1}
  return v
 }
 const poly=[1],words=new Uint8Array(100)
 for(let i=1,r=1;i<=20;i++,r=mul(r,2)){
  poly.push(0)
  for(let j=i;j>0;j--)poly[j]^=mul(poly[j-1],r)
 }
 words.set(data)
 for(let i=0;i<80;i++)for(let j=1;j<=20;j++)words[i+j]^=mul(words[i],poly[j])
 words.set(data)

 const m=Array.from({length:33},()=>new Uint8Array(33).fill(2))
 for(const [cx,cy] of [[3,3],[29,3],[3,29],[26,26]]){
  const radius=cx===26?2:4
  for(let y=Math.max(0,cy-radius);y<=Math.min(32,cy+radius);y++)
   for(let x=Math.max(0,cx-radius);x<=Math.min(32,cx+radius);x++){
    const d=Math.max(Math.abs(y-cy),Math.abs(x-cx))
    m[y][x]=Number(radius===2?d!==1:d!==2&&d!==4)
   }
 }
 for(let i=8;i<25;i++)m[6][i]=m[i][6]=1-i%2
 // Both copies of the format word for error level L and mask 0.
 for(let i=0;i<15;i++){
  const bit=(0x77c4>>i)&1
  if(i<8){m[i<6?i:i+1][8]=bit;m[8][32-i]=bit}
  else{m[8][i===8?7:14-i]=bit;m[18+i][8]=bit}
 }
 m[25][8]=1
 let bit=0,up=true
 for(let right=32;right>0;right-=2,up=!up){
  if(right===6)right--
  for(let i=0;i<33;i++){
   const y=up?32-i:i
   for(let x=right;x>=right-1;x--)if(m[y][x]===2){
    m[y][x]=((words[bit>>3]>>(7-bit%8))&1)^Number((x+y)%2===0)
    bit++
   }
  }
 }
 ctx.fillStyle='#fff';ctx.fillRect(0,0,328,328)
 ctx.fillStyle='#102345'
 for(let y=0;y<33;y++)for(let x=0;x<33;x++)if(m[y][x])ctx.fillRect((x+4)*8,(y+4)*8,8,8)
 return true
}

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
 if(S.view==='friends'||S.view==='profile')refresh()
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
