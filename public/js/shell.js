import {S,$,html,t,tr,on,go,view,icon,sound,button,round,execute,dialog,close,esc,fmt,avatar,present,teardown,root,coins,badge} from './ui.js'
import {paintCourier,pose} from './courier.js'
import {paintInk} from './inklings.js'
import {portrait,swatch} from './portrait.js'
import {fromBook,ROSTER} from './roster.js'
import {ENEMIES,BOSSES} from './stages.js'
import {pendingCount} from './progress.js'
import {sync,inQueue} from './net.js'
import {ROLES,TALENTS} from './battle.js'
import {pen} from './ink.js'

import {earnLabels} from './ui.js'
export {earnLabels}
export function bar(keys=['coin','stamp']){
 return html`<button class="purse" data-do="supplies">${keys.map(k=>html`<span class="wallet-money" title="${tr(earnLabels[k])}">${icon(k)}<b data-funds="${k}">${fmt(S.p[k])}</b></span>`).join('')}</button>`
}
export function header(title,back='go:home',right=bar()){
 return html`<header class="port-top"><div class="flex grow">${button(back,html`<span class="sr">${t('กลับ','Back')}</span>`,'back','next','data-back')}<h1>${title}</h1>${S.judge?html`<button class="demo-label" data-do="normal">${icon('ticket')} DEMO</button>`:''}</div>${right}</header>`
}
const navItems=[
 ['map','map','แผนที่','Map'],['team','team','จัดทีม','Team'],['home','home','หน้าหลัก','Home'],['couriers','stamp','ตัวละคร','Couriers','couriers-menu'],['market','globe','ตลาดโลก','Market'],['modes','compass','โหมดอื่น','Modes']
]
export const nav=(active=S.view)=>html`<nav class="tab-dock" aria-label="${t('เมนูหลัก','Main')}"><div>${navItems.map(([id,g,a,b,cmd])=>html`<button data-do="${cmd||'go:'+id}" class="dock-${id} ${active===id?'here':''}" ${active===id?'aria-current="page"':''}><span>${icon(g)}</span>${t(a,b)}</button>`).join('')}</div></nav>`
export function page(title,body,opts={}){
 const {cls='',active=S.view,back='go:home',right,theme=0,menu=true,scroll=true}=opts
 present('page '+cls,html`<img class="page-scene" src="/art/isle${theme}.webp" alt="">${header(title,back,right)}
 <section class="paper-body ${scroll?'scroll':''}" id="page-body">${body}</section>${menu?nav(active):''}`)
 sound.music('home')
}
export const unitLabel=(u)=>html`<span class="class-tag role-${u.role}">${icon(u.role)}${tr(ROLES[u.role].name)}</span>`
export const talentLabel=u=>tr(TALENTS[u.skill].name)
export const seenUnit=id=>S.p?.units?.[id]?fromBook(S.p,id):S.faces.get(id)||ROSTER[id]
export function remember(u){if(u&&typeof u.id==='string')S.faces.set(u.id,u);return u}
export const unitCanvas=(unit,cls='',mood='victory')=>{
 const u=remember(unit)
 return html`<canvas class="actor-art ${cls}" data-actor="${esc(u.id)}" data-pose="${mood}" width="424" height="424" aria-label="${esc(tr(u.name))}"></canvas>`
}
export const enemyBadge=(id,boss=false,cls='')=>html`<canvas class="ink-portrait ${cls}" width="164" height="164" data-enemy="${id}" data-boss="${boss?'1':'0'}" aria-label="${esc(tr((boss?BOSSES:ENEMIES)[id].name))}"></canvas>`
export const enemyName=(id,boss=false)=>tr((boss?BOSSES:ENEMIES)[id].name)
export const lv=u=>html`<span class="lv">Lv.${u.level}${u.evolved?' '+icon('crown'):''}</span>`
export const faceOf=(u,cls='')=>avatar(remember(u),cls)
export const backLink=(view,id='')=>'go:'+view+(id!==''?':'+id:'')
export const skillName=i=>[t('กางโล่','Guard'),t('ลมผลัก','Gust'),t('รักษา','Heal'),t('ส่งด่วน','Express')][i-7]
function paintActor(el,time=0){
 const c=el.getContext('2d')
 const id=el.dataset.actor,u=seenUnit(id)
 if(!u)return
 const mood=el.dataset.pose||'idle',f=S.prefs.calm?.24:time
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,el.width,el.height)
 c.translate(el.width*.505,el.height*.898)
 const size=el.height/179
 pen(c).oval(0,0,37*size,6*size,'#12224e4a',null)
 paintCourier(c,u,pose(mood,S.prefs.calm?.3:f,f*1.44,f,.79,u.evolved),1.44*f,f,{size,quality:2,calm:S.prefs.calm})
}
function decorate(scope){
 for(const el of scope.querySelectorAll('canvas[data-face]')){
  const key=el.dataset.face,u=seenUnit(/^\d+$/.test(key)?+key:key)
  if(!u)continue
  const c=el.getContext('2d')
  const gradient=c.createLinearGradient(0,0,el.width,el.height)
  gradient.addColorStop(0,'#fdf3ba');gradient.addColorStop(1,u.accent||swatch(u))
  c.fillStyle=gradient;c.fillRect(0,0,el.width,el.height)
  const top=el.closest('.print-cast')?el.height*.23:0;portrait(c,u,0,-top,el.width,el.height+top)
 }
 for(const el of scope.querySelectorAll('canvas[data-enemy]')){
  const c=el.getContext('2d'),isBoss=el.dataset.boss==='1'
  const src=(isBoss?BOSSES:ENEMIES)[el.dataset.enemy]
  if(!src)continue
  c.save();c.translate(83,147)
  paintInk(c,{...src,boss:isBoss},pose('idle',.2,.9,1),0,1,{dir:-1,size:isBoss?.73:1.3,quality:2})
  c.restore()
 }
 for(const el of scope.querySelectorAll('canvas[data-actor]'))paintActor(el,.21)
}
on('afterPaint',decorate)
export function motion(extras=null,onDispose=null){
 const actors=Array.from(root.querySelectorAll('canvas[data-actor]'))
 let handle=0,last=0,start=performance.now()
 function tick(tm){
  const t=(tm-start)/1000
  if(!document.hidden&&tm>last+25){
   last=tm
   for(const [i,el] of actors.entries())paintActor(el,t+(i*.6))
   extras?.(t)
  }
  handle=requestAnimationFrame(tick)
 }
 const syncMotion=()=>{
   cancelAnimationFrame(handle)
   if(!S.prefs.calm)handle=requestAnimationFrame(tick)
   else for(const el of actors)paintActor(el,.24)
 }
 if(!S.prefs.calm)handle=requestAnimationFrame(tick)
 document.addEventListener('pw-motion',syncMotion)
 teardown(()=>{document.removeEventListener('pw-motion',syncMotion);cancelAnimationFrame(handle);onDispose?.()})
}
export const syncText=()=>S.judge?t('โหมดทดลอง','Demo'):S.busyNetwork&&navigator.onLine?t('รอบันทึก','Save pending'):S.offline||!navigator.onLine?t('ออฟไลน์','Offline'):S.connecting?t('กำลังเชื่อมต่อ','Connecting'):inQueue()?t('รอบันทึก ','Pending ')+inQueue():t('บันทึกแล้ว','Saved')
export function updateBadges(){
 if(S.view==='profile'&&$('profile-account'))execute('sync-profile')
 if(S.p)for(const el of document.querySelectorAll('[data-funds]'))el.textContent=fmt(S.p[el.dataset.funds])
 if($('link-state'))$('link-state').innerHTML=icon(S.offline?'offline':S.judge?'ticket':'wifi')+syncText()
 if($('save-label'))$('save-label').textContent=S.id||'—'
 if($('queue-note'))$('queue-note').hidden=!S.busyNetwork;if($('net-tag'))execute('updateTitle')
 const n=S.p?pendingCount(S.p):0
 if($('mail-ping')){
  $('mail-ping').hidden=!n
  $('mail-ping').textContent=n
 }
}
on('afterSync',updateBadges)
on('sync',async()=>{const ok=await sync();updateBadges();toast(ok?t('บันทึกข้อมูลแล้ว','Up to date'):S.busyNetwork?t('มีคนเล่นเยอะตอนนี้ เล่นต่อได้ แล้วค่อยบันทึกอีกครั้ง','Busy network. Play now and sync again later.'):t('ยังเชื่อมต่อไม่ได้','Still offline'))})
export function confirm(title,desc,yes,label=t('ตกลง','Confirm')){
 dialog(title,html`<p>${desc}</p><div class="row">${button('close',t('ยกเลิก','Cancel'),'grow')}${button(yes,label,'gold grow','check')}</div>`)
}
export const stampLevel=(i,j)=>html`<span class="lv-stamp">${i+1}–${j+1}</span>`

