import {S,$,html,esc,t,on,go,view,present,execute,icon,sound,button,round,applyPrefs,dialog,line,query,replace,save,toast} from './ui.js'
let takingOff=false,interacted=false,manualUpdate=false
const touched=()=>{interacted=true}
document.addEventListener('pointerdown',touched,{capture:true,once:true})
document.addEventListener('keydown',touched,{capture:true,once:true})
let gameModule
const requestGame=()=>gameModule??=import('./game.js').catch(e=>{gameModule=null;throw e})
const titleNetwork=()=>icon('kub')+t('ด่านพิเศษ KUB','KUB challenge')
const mark=(id,glyph,s)=>{const el=$(id);if(el){el.innerHTML=icon(glyph);el.title=s;el.setAttribute('aria-label',s)}}
on('updateTitle',()=>{
 mark('mute-btn',S.prefs.muted?'mute':'sound',S.prefs.muted?t('เปิดเสียง','Unmute'):t('ปิดเสียง','Mute'))
 const b=$('net-tag')
 if(b)b.innerHTML=titleNetwork()
})
on('takeoff',async dest=>{
 if(takingOff)return
 takingOff=true
 const screen=document.querySelector('.title')
 screen?.setAttribute('aria-busy','true')
 const timer=setTimeout(()=>{if(S.view==='title')toast(t('กำลังโหลดเกม…','Loading game…'))},400)
 try{
   const {enter}=await requestGame()
   await enter(dest)
 }catch(e){
   console.warn('Launch:',e.message?.slice(0,90))
   if(S.view==='title')dialog(t('โหลดเกมไม่สำเร็จ','Couldn’t load the game'),html`<p>${t('เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง','Check your connection and try again.')}</p>${button('reload',t('โหลดใหม่','Reload'),'gold','replay')}`)
   else throw e
 }finally{takingOff=false;clearTimeout(timer);screen?.removeAttribute('aria-busy')}
})
on('reload',()=>location.reload())
on('about',()=>{
 const a=S.anchor
 const fresh=a?.number&&a.day===new Date(Date.now()+25200000).toISOString().slice(0,10)
 dialog(icon('kub')+' KUB Testnet',html`
 <p>${t('ทุกคนได้เล่นด่านเดียวกัน เกมจะเปลี่ยนด่านทุกเที่ยงคืนตามเวลาไทย โดยใช้ข้อมูลจาก KUB Testnet','Everyone gets the same daily challenge. It changes at midnight in Bangkok using the first KUB Testnet block of the day.')}</p>
 ${a?.number?html`<div class="panel proof-card stack"><b>${fresh?t('บล็อกวันนี้','Today’s block'):t('ข้อมูลล่าสุดที่บันทึกไว้','Last saved block')} ${esc(a.day)}</b>
 <a class="big" href="https://testnet.kubscan.com/block/${Number(a.number)}" target="_blank" rel="noopener">#${Number(a.number)} ↗</a>
 <span class="small break selectable">${esc(a.hash)}</span></div>`:html`<p>${t('กำลังโหลดด่านวันนี้ ระหว่างนี้เล่นด่านฝึกได้','Waiting for the day’s block. Training is always available.')}</p>`}
 <p class="muted">${t('เล่นได้โดยไม่ต้องเชื่อมกระเป๋า เกมจะตรวจผลให้อัตโนมัติ ถ้าเลือกสร้าง NFT ต้องรอให้เครือข่ายยืนยันก่อน','You can play without a wallet. The game checks your score by replaying your moves. If you choose to mint an NFT, wait for the network to confirm it.')}</p>
 ${button('takeoff:daily',t('ด่านประจำวัน','Daily challenge'),'gold','compass')}`)
})
view('title',()=>{
 const p=S.prefs
 const spark=[[84,38],[47,61],[90,26],[62,8],[54,49],[16,23],[85,68],[24,18],[48,16],[9,55]]
 const seen=S.p?.totals?.wins>0
 present('title',html`
  <picture class="keyart"><source media="(max-aspect-ratio:4/5) and (max-width:640px)" srcset="/art/cover-s.webp"><source media="(max-aspect-ratio:4/5)" srcset="/art/cover.webp"><source media="(max-width:1040px)" srcset="/art/sky-s.webp"><img src="/art/sky.webp" alt="" fetchpriority="high"></picture>
  <div class="glints" aria-hidden="true">${p.calm?'':spark.map(([x,y],i)=>html`<b style="left:${x}%;top:${y}%;animation-delay:-${i*1.16}s"></b><i style="left:${x-13}%;top:${y+10}%;animation-delay:-${i*.89}s"></i>`).join('')}</div>
  <div class="title-top"><div class="lang"><button data-do="language:th" lang="th" aria-pressed="${p.lang==='th'}" class="${t('on','')}">ไทย</button><button data-do="language:en" lang="en" aria-pressed="${p.lang==='en'}" class="${t('','on')}">EN</button></div>
  <div class="flex"><button id="mute-btn" type="button" class="round" data-do="pref:muted"></button>${round('settings',t('ตั้งค่า','Settings'),'gear')}</div></div>
  <div class="title-main">
    <div class="brand"><h1 class="full"><img src="/art/wordmark.svg" width="684" height="217" alt="POSTWING"></h1>
    <div class="strap">${icon('star')}${t('หน่วยส่งสารข้ามฟ้า','SKY MAIL SQUADRON')}${icon('star')}</div></div>
    <div class="title-actions">
    ${button('takeoff:start',seen?t('เล่นต่อ','Continue'):t('เริ่มเล่น','Play'),'gold','play','id="takeoff"')}
    ${button('takeoff:forge',t('สร้างตัวละครด้วย AI','Create a courier'),'coral','forge')}
    </div>
  </div>
  <div class="title-foot"><button class="network" id="net-tag" data-do="takeoff:express">${titleNetwork()}</button><button data-do="takeoff:judge">${icon('ticket')}${t('โหมดทดลอง','Try demo')}</button></div>`)
 execute('updateTitle')
 sound.music('home')
})
const direct=query.get('express')==='1'||query.get('merge')==='1'||query.get('profile')==='1'||query.get('market')==='1'
if(!direct)go('title')
document.addEventListener('keydown',event=>{
 if(S.view==='title'&&!event.defaultPrevented&&!$('popup').open&&!event.target.closest('button')&&['Enter',' '].includes(event.key)){event.preventDefault();$('takeoff')?.click()}
})
function warm(){
 requestGame().then(async mod=>{
   await mod.init()
   if(!takingOff&&query.get('judge')!=='1'&&query.get('stage')!=='1'&&query.get('friend')&&S.view==='title')await mod.enter('friends')
   if(S.view==='title'){
     execute('updateTitle')
     if(S.p?.totals?.wins&&$('takeoff'))$('takeoff').innerHTML=icon('play')+t('เล่นต่อ','Continue')
   }
   if(!takingOff&&query.get('stage')==='1'&&S.view==='title')await mod.enter('stage')
   if(!takingOff&&query.get('judge')==='1'&&S.view==='title')await mod.enter('judge')
   if(!takingOff&&query.get('express')&&S.view==='title')await mod.enter('express')
   if(!takingOff&&query.get('merge')==='1'&&S.view==='title')await mod.enter('merge')
   if(!takingOff&&query.get('profile')==='1'&&S.view==='title')await mod.enter('profile')
   if(!takingOff&&query.get('market')==='1'&&S.view==='title')await mod.enter('market')
   if(query.get('lab')==='1'&&S.view==='title')await mod.enter('lab')
   if(query.get('proof')&&S.view==='title')await mod.enter('proof')
 }).catch(e=>{
  if(direct&&S.view==='title')go('title')
  console.warn('Warm-up:',e.message?.slice(0,120))
 })
}
if(direct)warm()
else requestAnimationFrame(()=>requestAnimationFrame(warm))
on('apply-update',()=>{
 if(S.view==='flight'||S.view==='result')return
 manualUpdate=true
 if(S.waiting?.state==='installed')S.waiting.postMessage('activate')
 else location.reload()
})
if('serviceWorker' in navigator&&location.protocol==='https:')window.addEventListener('load',()=>{
 const receivedPrevious=!!navigator.serviceWorker.controller
 // Never interrupt a fight or form, including when another tab updates.
 const idle=()=>!takingOff&&!$('popup').open&&(S.view==='title'||
   !interacted&&['lab','proof','friends','home','forge'].includes(S.view))
 if(receivedPrevious)navigator.serviceWorker.addEventListener('controllerchange',()=>{
   S.waiting=null
   if(manualUpdate||idle())location.reload()
   else S.refreshReady=true
 },{once:true})
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(reg=>{
   const ready=worker=>{
     if(!receivedPrevious||!worker||worker.state!=='installed')return
     S.waiting=worker
     if(idle())worker.postMessage('activate')
   }
   const observe=worker=>{
     if(!worker)return
     ready(worker)
     worker.addEventListener('statechange',()=>ready(worker))
   }
   ready(reg.waiting)
   observe(reg.installing)
   reg.addEventListener('updatefound',()=>observe(reg.installing))
 }).catch(()=>{})
})
