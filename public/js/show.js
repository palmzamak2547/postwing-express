// Solo presentation controls are loaded only for ?stage=1. Every scene uses
// the normal UI, battle engine, verified sample or read-only KUB simulation.
import {inkDecisions} from './harbor.js'
import {cueFor} from './fight.js'
import {ROLES} from './battle.js'
import {assemble,parseKit} from './forge.js'
import {resolveUnit} from './roster.js'
import {S,$,html,t,tr,icon,on,view,go,button,sound,present,popup,close,execute,toast} from './ui.js'
import {switchJudge} from './net.js'
import {launch} from './travel.js'
import {configFor} from './progress.js'
import {nowCalendar} from './net.js'
import {explainBoss,keepExample,demoCrew,resetExample} from './compare-show.js'
import {archive,featured} from './lab.js'
import {drawQR} from './invite.js'
import {paintCourier,pose} from './courier.js'

const cueOrder=[0,1,6,2,3,4,5]
const showNames=()=>[[t('สร้าง','Create'),'forge'],[t('บอส','Boss'),'swords'],[t('วันนี้','Daily'),'compass'],[t('แข่ง','Arena'),'play'],['KUB','kub'],['QR','send'],[t('ซ้อม','Practice'),'replay']]
let at=0,until=0,remaining=180000,timer=0
const updateTime=()=>{
 const el=$('show-time')
 if(!el)return
 if(until)remaining=Math.max(0,until-Date.now())
 if(!remaining){clearInterval(timer);until=0}
 const seconds=Math.ceil(remaining/1000)
 el.dataset.playing=until?'on':'off'
 el.classList.toggle('last',seconds<=30)
 el.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 el.title=until?t('หยุดเวลาชั่วคราว','Pause countdown'):t('เริ่มจับเวลา','Start countdown')
 el.setAttribute('aria-label',el.title+' '+el.textContent)
}
const stop=()=>{
 clearInterval(timer)
 document.removeEventListener('keydown',jump,true)
 document.body.classList.remove('show-mode')
 $('show-bar')?.remove()
 S.leaveShow=null
}
function jump(event){
 if(event.repeat||event.metaKey||event.altKey||event.ctrlKey||event.shiftKey||['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName))return
 const key=event.key.toLowerCase()
 if(key==='r'&&at===5&&S.view==='invite'&&!popup.open){
   event.preventDefault();event.stopImmediatePropagation();sound.unlock();execute('show-invite-swap')
   return
 }
 if(key==='c'&&!S.making&&!popup.open){
   event.preventDefault();event.stopImmediatePropagation();sound.unlock();execute('show:6')
   return
 }
 if(!['pagedown','pageup','n','b'].includes(key))return
 if(S.making)return
 event.preventDefault();event.stopImmediatePropagation();sound.unlock()
 execute('show:'+cueOrder[Math.min(cueOrder.length-1,Math.max(0,cueOrder.indexOf(at)+(['n','pagedown'].includes(key)?1:-1)))])
 document.querySelector('#show-bar [aria-pressed="true"]')?.focus({preventScroll:true})
}
function show(n){
 if(!S.leaveShow||!S.judge||!S.p?.demo)return
 if(S.making)return toast(t('กำลังสร้างตัวละคร รอสักครู่','Creating your courier…'))
 if(popup.open)close(true)
 at=n
 document.querySelectorAll('#show-bar [data-cue]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.cue===String(n)?'true':'false'))
 if(n===0){S.draft='';go('forge')}
 if(n===1){
   // An example lineup in the sandbox. The opening spends normal energy
   // and records its three button inputs in the same order as manual play.
   S.p.team=demoCrew()
   launch('campaign',179,0,'spotlight')
   keepExample(S.flying.args)
 }
 if(n===6){
   explainBoss(()=>({
     config:configFor(S.p,{mode:'campaign',id:179,tier:0,ids:demoCrew(),seq:S.p.seq,practice:S.prefs.practice},nowCalendar()),
     inputs:[[0,6],[0,1],[0,11]]
   }))
 }
 if(n===2)go('brief','daily',0,0)
 if(n===3)go('proof','sample')
 if(n===4)go('express')
 if(n===5)go('invite')
}
// Repeat a production classification from the public Thai dress rehearsal.
// Both inputs are curated literals. Do not keep the audience's descriptions.
const owlText='นกฮูกจากเชียงใหม่คอยพันแผลให้เพื่อนทุกตัว'
const owlKit={"hat":"nurse","kind":"owl","mood":"kind","role":"medic","color":"brown","skill":"lumi","origin":14}
function owlProof(){
 const raw=assemble(owlKit,'fchiangmai')
 return {unit:resolveUnit(raw.id,{level:1},raw),draft:parseKit(owlText),engine:'record'}
}
on('show-daily',()=>{
 if(!S.leaveShow||at!==2||S.view!=='brief')return
 const director=document.querySelector('.director-card')
 if(!director)return
 const grid=director.closest('.brief-grid'),pair=document.createElement('div')
 if(!grid)return
 const {draft,unit}=owlProof()
 pair.className='show-decisions'
 pair.innerHTML=html`<button type="button" class="owl-study" data-do="show-owl" aria-haspopup="dialog">
   <span class="owl-caption"><b>${t('นกฮูกพยาบาล','Medic owl')}</b> ${t('ตัวอย่างที่บันทึกไว้','Recorded example')} ${icon('sound')}</span>
   <span class="owl-quote">${t('“นกฮูกจากเชียงใหม่คอย<strong>พันแผล</strong>ให้เพื่อนทุกตัว”','“An owl from Chiang Mai who <strong>bandages</strong> friends.”')}</span>
   <span class="owl-row"><canvas width="240" height="220" aria-hidden="true"></canvas>
    <span><small>${t('ก่อนใช้ AI','Before AI')}</small><b>${tr(ROLES[draft.role].name)}</b></span>
    ${icon('next')}
    <span><small>${t('หลังใช้ AI','After AI')}</small><b>${tr(ROLES[unit.role].name)}</b></span></span>
 </button>`
 grid.prepend(pair);pair.appendChild(director)
 const c=pair.querySelector('canvas').getContext('2d')
 c.translate(127,203)
 paintCourier(c,unit,pose('victory',.33,.37,.3),.37,.3,{size:1.34,quality:3,calm:true})
 requestAnimationFrame(()=>{
  if(pair.isConnected)$('page-body').scrollTop=0
 })
})
on('show-owl',()=>{
 if(!S.leaveShow||at!==2||S.view!=='brief')return
 const sample=owlProof()
 sound.voice(cueFor(sample.unit),{force:true})
 inkDecisions(sample)
})
on('show',n=>show(+n))
on('show-time',()=>{
 if(until){updateTime();until=0;clearInterval(timer)}
 else{if(!remaining)remaining=180000;until=Date.now()+remaining;timer=setInterval(updateTime,250)}
 updateTime()
})
on('show-restart',()=>{
 clearInterval(timer);remaining=180000;until=0;updateTime()
 resetExample();switchJudge(true);S.draft='';show(0)
})
on('show-play',()=>{stop();switchJudge(false);history.replaceState(null,'','/');go('title')})
// Only the public signed relay is encoded. The projected device keeps its
// timer, language, demo roster and any private account state to itself.
const publicExpress='https://postwing.vercel.app/?express=1'
const publicRelay='https://postwing.vercel.app/?proof='+featured.Relay
on('show-invite-swap',()=>{
 if(!S.leaveShow||S.view!=='invite')return
 go('invite',!S.args[0])
 $('show-swap')?.focus({preventScroll:true})
})
view('invite',(relay=false)=>{
 sound.music('home')
 present('show-invite'+(relay?' invite-race':''),html`
  <img src="/art/sky.webp" class="invite-art" alt="">
  <div class="invite-wrap scroll"><section>
   ${relay?html`<div class="invite-score"><canvas id="invite-bird" width="320" height="320" aria-label="${t('ข้าวนิลจัง','Onyx Bee')}"></canvas><strong>13.13<small>${t(' วิ','s')}</small></strong></div>
   <h1>${t('ส่ง 3 ฉบับได้เร็วกว่านี้ไหม?','Can you deliver three faster?')}</h1>
   <p>${t('สแกนแล้วกด “แข่งกับเวลา” อย่าลืมกดตัวช่วย','Scan, tap “Race the clock” and use Assist.')}</p>`:
   html`<img src="/art/wordmark.svg" width="684" height="217" class="invite-mark" alt="POSTWING">
   <h1>${t('ใครจะส่งได้ไวกว่า 17.7 วินาที?','Can you beat 17.7 seconds?')}</h1>
   <p>${t('สแกนแล้วเลือก “เล่นอิสระ” แตะตัวช่วยได้ฟรีรอบละ 1 ครั้ง','Scan and choose Free play. You get one free Assist.')}</p>`}
  </section>
  <a class="invite-link" target="_blank" rel="noopener noreferrer" aria-label="${relay?t('เปิดด่านนกเงือกจากตรังในแท็บใหม่','Open the Trang relay in a new tab'):t('เปิดเกมในแท็บใหม่','Open the game in a new tab')}" href="${relay?publicRelay:publicExpress}"><img width="350" height="350" id="invite-code" alt="${relay?t('QR แข่งกับข้าวนิลจัง','QR for the Onyx Bee race'):'QR'}"><b>${relay?t('ด่านนกเงือกจากตรัง','Trang relay'):'postwing.vercel.app'}</b></a>
  <div class="invite-actions">${button('show-restart',t('ซ้อมอีกครั้ง','Practice again'),'trim navy','replay')}${button('show-invite-swap',relay?t('QR สองฟ้า','Express QR'):t('แข่ง 13.13 วิ','Race 13.13s'),'trim sea','swords','id="show-swap" aria-keyshortcuts="R"')}${button('show-play',t('เล่นเกม','Play now'),'trim gold','play')}</div>
  </div>`)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=328
 if(drawQR(canvas,relay?publicRelay:publicExpress))$('invite-code').src=canvas.toDataURL()
 if(!relay)return
 const bird=$('invite-bird')
 archive(featured.Relay).then(data=>{
   if(!bird.isConnected)return
   const c=bird.getContext('2d')
   c.translate(169,285)
   paintCourier(c,data.match.config.helper,pose('victory',.33,.37,.3),.37,.3,{size:1.75,quality:3,calm:true})
 }).catch(()=>{bird.hidden=true})
})
export function startShow(){
 if(S.leaveShow)stop()
 resetExample()
 switchJudge(true)
 S.leaveShow=stop
 document.body.classList.add('show-mode')
 const el=document.createElement('nav');el.id='show-bar';el.setAttribute('aria-label',t('ทางลัดสำหรับสาธิต','Stage cues'))
 el.innerHTML=html`<button data-do="show-time" id="show-time">3:00</button>${cueOrder.map(i=>button('show:'+i,showNames()[i][0],'show-tab',showNames()[i][1],'data-cue="'+i+'"')).join('')}`
 document.body.appendChild(el)
 document.addEventListener('keydown',jump,true)
 remaining=180000;until=0;updateTime()
 show(0)
}
