import {icon} from './icons.js'
import {sound} from './audio.js'
export {icon,sound}
const $=id=>document.getElementById(id)
export {$}
export function local(key,fallback){
 try{return JSON.parse(localStorage.getItem('pw.'+key))??fallback}catch{return fallback}
}
export function save(key,data){
 try{localStorage.setItem('pw.'+key,JSON.stringify(data));return true}catch{return false}
}
export const root=$('app'),popup=$('popup'),query=new URLSearchParams(location.search)
const options=local('settings',{})
const lang=query.get('lang')
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const motionChosen=options.motionChosen??(options.calm===true)
export const S={view:'title',args:[],p:null,judge:false,connected:false,offline:!navigator.onLine,connecting:true,anchor:local('anchor',null),rev:0,
 prefs:{localInk:!!options.localInk,lang:['en','th'].includes(lang)?lang:options.lang==='th'?'th':'en',motionChosen,calm:motionChosen?!!options.calm:reduceMotion.matches,numbers:options.numbers??true,hints:options.hints??true,music:options.music??.59,effects:options.effects??.77,muted:options.muted??false,practice:options.practice??false,speed:[.5,1,1.5,2].includes(options.speed)?options.speed:1,replaySpeed:[.5,1,1.5,2].includes(options.replaySpeed)?options.replaySpeed:1,vibrate:options.vibrate??false},
 data:{},faces:new Map(),b:null,demoSaved:null,selected:0,links:[],messages:[],install:null}
export function applyPrefs(){
 const p=S.prefs
 document.documentElement.lang=p.lang
 const changed=document.documentElement.hasAttribute('data-calm')!==p.calm
 document.documentElement.toggleAttribute('data-calm',p.calm)
 if(changed)document.dispatchEvent(new Event('pw-motion'))
 document.title='POSTWING '+(p.lang==='th'?'หน่วยส่งสารข้ามฟ้า':'Sky Mail Squadron')
 sound.configure({lang:p.lang,music:p.muted?0:p.music,effects:p.muted?0:p.effects})
 save('settings',p)
}
applyPrefs()
reduceMotion.addEventListener?.('change',e=>{
 if(S.prefs.motionChosen)return
 S.prefs.calm=e.matches
 applyPrefs()
 for(const el of document.querySelectorAll('[data-do="pref:calm"]')){
   el.setAttribute('aria-checked',e.matches)
   el.querySelector('.toggle')?.classList.toggle('on',e.matches)
 }
})
export const t=(th,en)=>S.prefs.lang==='th'?th:en
// Older stage and courier copy is part of the signed replay. Clean only its presentation.
export const tr=entry=>{
 const text=typeof entry==='object'&&entry?entry[S.prefs.lang]??entry.en??'':String(entry??'')
 return typeof text==='string'?text.replace(/\s+[\u00b7\u2022\u22c5\u2219]\s+/gu,' '):text
}
export const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
export const fmt=n=>Number(n||0).toLocaleString('en-US')
export const choose=(x,y,z)=>x?y:z
export const idOf=v=>/^\d+$/.test(v)?+v:v
export const html=(parts,...args)=>parts.reduce((s,p,i)=>s+(i?args[i-1]??'':'')+p,'')
export const button=(cmd,txt,style='',glyph='',attrs='')=>html`<button type="button" class="btn ${style}" data-do="${esc(cmd)}" ${attrs}>${glyph?icon(glyph):''}${txt}</button>`
export const round=(cmd,txt,glyph,style='')=>html`<button type="button" class="round ${style}" data-do="${esc(cmd)}" title="${esc(txt)}" aria-label="${esc(txt)}">${icon(glyph)}</button>`
export const badge=(glyph,txt,cls='',label='')=>html`<span class="badge ${cls}"${label?' role="img" aria-label="'+esc(label)+'"':''}>${icon(glyph)}${txt}</span>`
export const line=()=>'<hr class="line">'
export const stars=(n,total=3)=>html`<span class="stars" role="img" aria-label="${n}${t(' จาก ',' out of ')}${total}${t(' ดาว',' stars')}">${Array.from({length:total},(_,i)=>icon('star',i<n?'lit':'')).join('')}</span>`
export const toggle=(prop,name)=>html`<button type="button" class="option" role="switch" aria-checked="${!!S.prefs[prop]}" data-do="pref:${prop}">${name}<span class="toggle ${S.prefs[prop]?'on':''}"></span></button>`
export const earnLabels={coin:{th:'เหรียญ',en:'Coins'},stamp:{th:'แสตมป์',en:'Stamps'},thread:{th:'ด้ายทอง',en:'Thread'},plume:{th:'ขนนก',en:'Plumes'}}
function itemCountLabel(key,n){
 const label=tr(earnLabels[key])
 return S.prefs.lang==='en'&&n===1&&label.endsWith('s')?label.slice(0,-1):label
}
export const coins=(m,withLabel=false)=>Object.entries(m||{}).filter(([,v])=>v>0).map(([key,n])=>html`<span class="money ${key}" title="${itemCountLabel(key,n)}">${icon(key)}${fmt(n)}<small class="${withLabel?'earn-label':'sr'}">${itemCountLabel(key,n)}</small></span>`).join('')
const launchIds=[0,1,2,3,16,17,4,5,6]
export const avatar=(unit,cls='',alt=true)=>{const u=typeof unit==='number'?{id:unit}:unit||{id:0},id=u.id
 const small=cls==='dispatch'||S.view==='merge'
 const slot=small?launchIds.indexOf(id):-1,grid=slot>=0?slot:id
 const sheet=slot>=0?'dispatch':small&&id>=9&&id<18?'crew1-small':'crew'+Math.floor(id/9)
 if(typeof id==='number'&&cls==='dispatch'&&slot>=0)return html`<span ${alt&&u.name?'role="img" aria-label="'+esc(tr(u.name))+'"':'aria-hidden="true"'} class="face ${cls} ${u.evolved?'evolved':''}" style="--atlas:url(/art/${sheet}.webp);--cx:${(grid%3)*50}%;--cy:${(Math.floor(grid/3)%3)*50}%">${u.evolved?icon('crown','seal'):''}</span>`
 return html`<span class="face custom ${cls} ${u.evolved?'evolved':''}"><canvas width="200" height="200" data-face="${esc(id)}" aria-label="${esc(tr(u.name))}"></canvas>${u.evolved?icon('crown','seal'):''}</span>`
}
export const handlers=new Map(),views=new Map()
export function on(name,fn){handlers.set(name,fn)}
export function view(name,fn){views.set(name,fn)}
let clean=null,closeAction=null,toastTimer
export function teardown(fn){clean=fn}
export const afterPaint=scope=>handlers.get('afterPaint')?.(scope)
export function replace(markup){root.innerHTML=markup;afterPaint(root)}
export function close(silent=false){if(popup.querySelector("#toast"))document.body.appendChild($("toast"));if(popup.open)popup.close();popup.innerHTML='';const fn=closeAction;closeAction=null;if(!silent)fn?.()}
export function dialog(title,body,style='',onClose=null,dismiss=true){
 if(popup.querySelector("#toast"))document.body.appendChild($("toast"))
 const wasOpen=popup.open
 const y=popup.querySelector('.dialog-body')?.scrollTop
 popup.className=style
 popup.innerHTML=html`<section class="panel dialog"><div class="dialog-head"><h2 id="dialog-name">${title}</h2>${dismiss?round('close',t('ปิด','Close'),'close'):''}</div><div class="dialog-body scroll stack">${body}</div></section>`
 popup.setAttribute('aria-labelledby','dialog-name')
 popup.dataset.dismiss=dismiss?'yes':'no'
 closeAction=onClose
 if(!wasOpen)popup.showModal()
 else if(y)popup.querySelector('.dialog-body').scrollTop=y
 afterPaint(popup)
}
export function go(name,...args){
 const render=views.get(name)
 if(!render)throw Error('route '+name)
 close(true)
 if(clean){const t=clean;clean=null;t()}
 S.view=name;S.args=args
 render(...args)
}
export function refresh(){go(S.view,...S.args)}
export const present=(className,body)=>replace(html`<section class="screen enter ${className}">${body}</section>`)
export function toast(msg,ms=2400){
 clearTimeout(toastTimer)
 const el=$('toast')
 if(popup.open){if(el.parentElement!==popup)popup.appendChild(el)}
 else if(el.parentElement!==document.body)document.body.appendChild(el)
 el.className='show';el.textContent=msg
 toastTimer=setTimeout(()=>{el.className='';document.body.appendChild(el)},ms)
}
export function execute(cmd,el){
 const [key,...params]=cmd.split(':')
 const fn=handlers.get(key)
 if(!fn){console.error('unknown action',key);return}
 try{
  const r=fn(...params)
  if(r?.then){
    if(el){el.setAttribute('aria-busy','true');el.disabled=true}
    r.catch(oops).finally(()=>{if(el?.isConnected){el.removeAttribute('aria-busy');el.disabled=false}})
  }
 }catch(e){oops(e)}
}
const errors={contact:['ลบเบอร์โทร อีเมล หรือเลขประจำตัวออกก่อน','Remove contact or ID details first. Try an imaginary character.'],funds:['ของไม่พอ เล่นด่านหรือทำภารกิจเพื่อหาเพิ่ม','Not enough supplies. Play a stage or complete a mission to earn more.'],limit:['ใช้สิทธิ์ครบแล้ว','Limit reached.'],locked:['ยังไม่ปลดล็อก','Route locked.'],offline:['เชื่อมต่อไม่ได้ ยังเล่นด่านเนื้อเรื่องได้','You’re offline. You can still play Story stages.'],conflict:['เกมอัปเดตข้อมูลแล้ว ลองอีกครั้ง','Progress synced. Please try again.'],rate:['รอสักครู่แล้วลองอีกครั้ง','Too many requests. Try again shortly.'],friend:['ไม่พบผู้เล่น ลองเช็กรหัสเพื่อนอีกครั้ง','Friend code not found.'],used:['รับไปแล้ว','Already collected.'],guest:['เชื่อมต่อบัญชีไม่ได้ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง','Account offline. Try again when connected.'],unsafe:['ลองเปลี่ยนคำบรรยาย เช่น แมวสีส้มที่รักษาได้','Try an animal, a color or a helpful power.'],account:['รหัสเข้าสู่ระบบไม่ถูกต้อง','That sign-in code did not match.'],proof:['ตรวจใบรับรองไม่ผ่าน','Could not verify the certificate.'],expired:['คู่แข่งเปลี่ยนทีมแล้ว เลือกคู่ใหม่อีกครั้ง','That battle has expired. Pick an opponent again.']}
export function oops(err){
 const detail=errors[err.message]
 if(!detail&&err.name!=='AbortError')console.warn('POSTWING',String(err.message).slice(0,90))
 toast(detail?t(...detail):t('ทำรายการไม่สำเร็จ ลองอีกครั้งนะ','Could not finish. Please retry.'))
}
on('go',(name,...args)=>go(name,...args))
on('close',()=>close())
on('pref',key=>{
 if(typeof S.prefs[key]!=='boolean')return
 if(key==='calm')S.prefs.motionChosen=true
 S.prefs[key]=!S.prefs[key];applyPrefs()
 for(const b of document.querySelectorAll('[data-do="pref:'+key+'"]')){b.setAttribute('aria-checked',S.prefs[key]);b.querySelector('.toggle')?.classList.toggle('on',S.prefs[key])}
 if(S.view==='title')handlers.get('updateTitle')?.()
})
on('language',lang=>{
 if(!['en','th'].includes(lang))return
 const showing=popup.open
 S.prefs.lang=lang
 // A language link sets the initial choice. A later tap must survive a reload.
 if(query.has('lang')){
   query.set('lang',lang)
   const url=new URL(location.href)
   url.searchParams.set('lang',lang)
   history.replaceState(history.state,'',url)
 }
 applyPrefs();refresh()
 if(showing)execute('settings')
})
on('settings',()=>{
 const s=S.prefs
 const slide=(k,name)=>html`<label class="option">${name}<input type="range" class="slider" data-volume="${k}" value="${Math.round(s[k]*100)}" style="--value:${s[k]*100}%" min="0" max="100"></label>`
 dialog(t('ตั้งค่าเกม','Settings'),html`
   <div class="pill-toggle"><button data-do="language:th" class="${s.lang==='th'?'on':''}">ไทย</button><button data-do="language:en" class="${s.lang==='en'?'on':''}">English</button></div>
   ${toggle('muted',t('ปิดเสียงทั้งหมด','Mute all'))}${slide('music',t('ดนตรี','Music'))}${slide('effects',t('เสียงพูดและเอฟเฟกต์','Voice & effects'))}
   ${line()}${toggle('calm',t('ลดภาพเคลื่อนไหว','Reduce motion'))}${toggle('numbers',t('แสดงตัวเลขความเสียหาย','Show damage'))}${toggle('hints',t('คำแนะนำระหว่างเล่น','Coaching tips'))}
   ${toggle('practice',t('โหมดช่วยเล่น','Easy mode'))}
   <p class="muted">${t('ใช้ได้เฉพาะด่านเนื้อเรื่อง กดเก็บตราได้ทันทีที่มีสัญญาณเตือน พลังงานฟื้นเร็วขึ้นและทีมโดนโจมตีเบาลง ถ้าเลเวลทีมสูงกว่าด่านมาก เกมจะช่วยน้อยลง','Story only. Earn stamps as soon as a warning appears. Your team gains energy faster and takes less damage. These boosts shrink as you outlevel a stage.')}</p>
   ${(S.waiting||S.refreshReady)&&!['flight','result'].includes(S.view)?button('apply-update',t('อัปเดตเกม','Load updated game'),'sea','replay'):''}
   ${S.install?button('install',t('ติดตั้งบนเครื่อง','Install game'),'sea','download'):''}
   ${button('close',t('เสร็จแล้ว','Done'),'gold','check')}`)
})
on('install',async()=>{if(S.install){await S.install.prompt();S.install=null;close()}})
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();S.install=e})
document.addEventListener('pointerdown',()=>{sound.unlock();if(S.view==='title')sound.music('home')},{once:true,capture:true})
document.addEventListener('click',e=>{
 const el=e.target.closest('button[data-do],a[data-do]')
 if(!el||el.disabled||el.getAttribute('aria-busy'))return
 e.preventDefault()
 const cmd=el.dataset.do
 if(!cmd.startsWith('act:'))sound.fx('tap')
 execute(cmd,el)
})
document.addEventListener('input',e=>{
 const v=e.target.dataset.volume
 if(!v)return
 S.prefs[v]=+e.target.value/100;S.prefs.muted=false;e.target.style.setProperty('--value',e.target.value+'%')
 applyPrefs()
 const off=popup.querySelector('[data-do="pref:muted"]')
 off?.setAttribute('aria-checked','false');off?.querySelector('.toggle')?.classList.toggle('on',false)
 handlers.get('updateTitle')?.()
})
document.addEventListener('change',e=>{if(e.target.dataset.volume==='effects')sound.fx('bell')})
popup.addEventListener('cancel',e=>{e.preventDefault();if(popup.dataset.dismiss==='yes')close()})
popup.addEventListener('click',e=>{if(e.target===popup&&popup.dataset.dismiss==='yes')close()})
document.addEventListener('keydown',e=>{
 if(e.repeat||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return
 sound.unlock()
 if(popup.open)return
 if(handlers.get('key')?.(e))return
 if(e.key==='Escape'){const cmd=root.querySelector('[data-back]')?.dataset.do;if(cmd){e.preventDefault();execute(cmd)}}
})

