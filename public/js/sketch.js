// Local ink study for the letterpress. No network, inventory mutation or
// free text in the preview. The actual request still goes through design().
import {S,$,html,esc,t,tr,on,dialog,close,icon,afterPaint,toast,sound} from './ui.js'
import {remember,faceOf,unitCanvas,motion} from './shell.js'
import {assemble,parseKit,fitRole,identifyKind,kindLabels,replaceKind,partNames,forgeExamples,nameBook,readName} from './forge.js'

const preferred={
 cat:'orange',turtle:'green',rabbit:'pink',penguin:'indigo',fox:'orange',panda:'black',
 frog:'green',bat:'purple',raccoon:'brown',otter:'brown',sheep:'white',capy:'brown',
 squirrel:'red',falcon:'blue',mouse:'pink',axolotl:'pink',tiger:'orange',owl:'purple',
 bear:'brown',deer:'yellow',rhino:'indigo',dragon:'gold',elephant:'teal',hornbill:'black',
 redpanda:'red',dog:'brown',whale:'blue',pangolin:'gold',monkey:'brown',buffalo:'black',
 crocodile:'green',betta:'blue'
}
const stock=kind=>({kind,color:preferred[kind],hat:'scarf',role:'runner',mood:'kind'})
function sample(kind){
 const item=assemble({...stock(kind),skill:'relay'},'fpaper'+kind)
 return {...item,id:'stock-'+kind,name:kindLabels[kind]}
}
const freeCall=slot=>Object.values(S.p?.forged||{}).every(u=>u.name.th!==nameBook[slot-1]?.th&&u.name.en!==nameBook[slot-1]?.en)
export function printName(){
 return html`<h2 class="call-slot"><button id="ink-name" type="button" data-do="call-book" aria-haspopup="dialog">${icon('note')}<span>${t('ชื่อเล่น','Name')}</span>${icon('next')}</button></h2>`
}
export function selectedName(input,raw=input.value){
 const call=readName(raw)
 const choice=Number(input.dataset.pick||call.slot||0)
 const slot=nameBook[choice-1]&&freeCall(choice)?choice:0
 return {slot,asked:!!call.asked||!!choice}
}
function nameLabel(input){
 const el=$('ink-name')
 if(!el)return
 const {slot,asked}=selectedName(input)
 el.querySelector('span').textContent=slot?tr(nameBook[slot-1]):asked?t('ใช้ชื่ออื่น','Rename'):t('ชื่อเล่น','Name')
 el.classList.toggle('chosen',!!slot)
 el.classList.toggle('unavailable',!slot&&asked)
 el.setAttribute('aria-label',t('เลือกชื่อเล่น','Pick a name')+(slot?' · '+tr(nameBook[slot-1]):''))
}
on('call-book',()=>{
 const input=$('dream')
 if(!input||S.making)return
 const {slot}=selectedName(input)
 dialog(t('สมุดชื่อเล่น','Nickname book'),html`
   <p class="small">${t('ใช้ชื่อจากสมุดได้ 64 ชื่อ ชื่อที่ใช้แล้วจะเป็นสีจาง ถ้าไม่เลือก เราจะตั้งชื่อให้เอง','Choose from 64 names. Taken names are dimmed. Leave it to us for a surprise.')}</p>
   <div class="name-basket"><button data-do="call-pick:0" aria-pressed="${!slot}">${t('ตั้งให้เลย','Surprise me')}</button>
   ${nameBook.map((name,i)=>html`<button type="button" data-do="call-pick:${i+1}" aria-pressed="${slot===i+1}" ${freeCall(i+1)?'':'disabled'}>${esc(tr(name))}</button>`).join('')}</div>`,'animal-book')
})
on('call-pick',id=>{
 const input=$('dream')
 if(!input||S.making||!/^\d+$/.test(id)||+id>nameBook.length||(+id&&!freeCall(+id)))return
 input.dataset.pick=id
 close()
 nameLabel(input)
 sound.fx('letter')
 $('ink-name')?.focus({preventScroll:true})
})
export function printChoice(){
 const n=partNames.kind.length
 return html`<button type="button" data-do="cast-book" class="cast-book" aria-haspopup="dialog">${icon('stamp')}${t('สัตว์ '+n+' แบบ',n+' animals')}${icon('next')}</button>`
}
export function inkFrame(){
 return html`<div class="press-study" id="press-study" aria-hidden="true">
    ${unitCanvas({...sample('elephant'),id:'local-ink'},'study-actor','idle')}
    <div class="press-seal">${icon('post')}</div><b id="press-caption"></b>
 </div>`
}
export function sketchPad(){
 const input=$('dream'),frame=$('press-study'),label=$('press-caption'),card=document.querySelector('.forge-page .work-card')
 let timer=0,last=''
 function update(){
   if(!frame.isConnected)return
   nameLabel(input)
   const raw=input.value.trim(),draft=raw||tr(forgeExamples[1])
   let ink,kind=null
   try{
     kind=identifyKind(draft)
     if(kind)ink=assemble(fitRole(parseKit(draft),input.dataset.job),'fpaperdraft')
   }catch{}
   const key=JSON.stringify(ink)||'-'
   if(key===last)return
   last=key
   frame.classList.toggle('sealed',!ink)
   if(ink){
     remember({...ink,id:'local-ink'})
     const name=tr(kindLabels[ink.kind])
     frame.querySelector('canvas')?.setAttribute('aria-label',name)
     label.textContent=t('แบบร่าง · ','Sketch · ')+name
     afterPaint(frame)
   }else{
     frame.querySelector('canvas')?.removeAttribute('aria-label')
     label.textContent=t('เลือกแบบที่ใกล้เคียงให้','Closest available match')
   }
   if(!S.prefs.calm&&typeof frame.animate==='function')frame.animate([{opacity:.35},{opacity:1}],{duration:190})
 }
 function place(){
   if(!frame.isConnected)return
   const pane=frame.parentElement,r=pane.getBoundingClientRect()
   const wide=matchMedia('(min-aspect-ratio:6/5)').matches
   const roof=Math.max(14,document.querySelector('.forge-page .port-top')?.getBoundingClientRect().bottom-r.top||48)
   const below=wide?r.height:Math.min(card.getBoundingClientRect().top-r.top,r.height*.66)
   const cap=Math.min(wide?r.width*.39:r.width*.76,below-roof-14,r.height*(wide?.63:.34),370)
   if(!(cap>=94)){frame.hidden=true;return}
   frame.hidden=false
   const x=r.width*(wide?.268:.50)
   const aim=wide?.515*r.height-.102*Math.max(r.height,r.width*816/1450):.345*r.height
   const y=Math.min(below-cap*.54,Math.max(roof+cap*.43,aim))
   frame.style.cssText='left:'+x+'px;top:'+y+'px;width:'+cap+'px;'
 }
 input.oninput=()=>{
   S.draft=input.value
   clearTimeout(timer)
   timer=setTimeout(update,145)
 }
 input.addEventListener('change',update)
 input.addEventListener('compositionend',update)
 update()
 place()
 const listener=typeof ResizeObserver==='function'?new ResizeObserver(place):null
 listener?.observe(frame.parentElement);listener?.observe(card)
 motion(null,()=>{clearTimeout(timer);listener?.disconnect();S.faces.delete('local-ink')})
}
export function describeMatch(raw,kit){
 let exact=false
 try{exact=identifyKind(raw)===kit.kind}catch{}
 return {kind:kit.kind,exact}
}
export function matchedText(match){
 if(!match||match.exact||!kindLabels[match.kind])return ''
 return html`<div class="match-note">${icon('stamp')} ${t('ใช้แบบที่ใกล้เคียง · ','Closest match · ')}${esc(tr(kindLabels[match.kind]))}</div>`
}
on('cast-book',()=>{
 const input=$('dream')
 if(!input||S.making)return
 let current
 try{current=identifyKind(input.value)}catch{}
 const first=['dog','cat','whale','dragon','pangolin','rabbit','hornbill','elephant','owl','monkey','buffalo','redpanda','betta','crocodile']
 const kinds=[...new Set([...first.filter(k=>kindLabels[k]),...partNames.kind])]
 dialog(t('เลือกสัตว์','Choose an animal'),html`<p class="small">${t('แตะรูปเพื่อใส่สัตว์ในประโยค แล้วเติมสี บ้านเกิด หรือพลังได้เลย','Tap to add an animal to your sentence. Add a color, hometown or power.')}</p>
 <div class="print-cast">${kinds.map(k=>html`<button data-do="cast-pick:${k}" aria-pressed="${current===k}" aria-label="${esc(tr(kindLabels[k]))}">${faceOf(sample(k))}<span>${esc(tr(kindLabels[k]))}</span></button>`).join('')}</div>`,'animal-book')
})
on('cast-pick',(kind)=>{
 const input=$('dream')
 if(!input||!Object.hasOwn(kindLabels,kind)||S.making)return
 const next=replaceKind(input.value,kind,S.prefs.lang).trim()
 if(next.length>input.maxLength)return toast(t('ลดความยาวของประโยคก่อนเลือกสัตว์','Shorten your sentence to fit this animal.'))
 close()
 input.value=next
 input.dispatchEvent(new Event('input'))
 input.dispatchEvent(new Event('change'))
 sound.fx('letter')
})
