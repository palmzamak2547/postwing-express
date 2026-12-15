import {S,$,button,dialog,esc,fmt,go,html,icon,idOf,on,popup,refresh,sound,t,toast,tr,view,close} from './ui.js'
import {passport,bindings} from './flightbook.js'
import {wingLetters} from './wingletters.js'
import {cancel} from './cancellations.js'
import {page,motion,unitCanvas,faceOf} from './shell.js'
import {transact} from './net.js'
import {fromBook} from './roster.js'
import {ISLANDS} from './stages.js'
import {TIERS} from './events.js'
import {places} from './postmark.js'

const bookNow=()=>S.view==='passport'&&S.p?.units[S.args[0]]?passport(S.p,S.args[0]):null
const skin=index=>t(bindings[index][2],bindings[index][3])
const grade=n=>n?tr(TIERS[n-1]):t('ยังไม่มีตรา','No stamp yet')
const gate=(p,island,tier)=>island*15<=p.unlocked[tier]&&(!tier||!!p.stars[180*(tier-1)+island*15])
function letter(u,last){
 const pair=wingLetters[u.id],name=tr(u.name)
 if(pair)return last?t(pair[2],pair[3]):t(pair[0],pair[1])
 const town=u.origin?places[u.origin-1]?.[S.prefs.lang==='th'?0:1]:null
 const home=town||t('บ้านเรา','home')
 const motif={
   guard:t('กันฝนให้ทั้งทีม','sheltered our crew from the rain'),
   runner:t('วิ่งแข่งกับเรือข้ามฟาก','raced the ferry to the pier'),
   medic:t('แบ่งร่มคันเล็กให้เพื่อน','shared a tiny umbrella'),
   area:t('กวาดใบไม้จนเห็นถนน','swept the road clear of leaves'),
   ace:t('มองเห็นแสงไฟจากฝั่งไกล','spotted lights on the far shore'),
   trick:t('ซ่อนลูกอมไว้ในกระเป๋าเพื่อน','hid sweets in everyone’s pockets')
 }[u.role]
 return last?t('สิบสองเกาะแล้วนะ ยังเก็บซองแรกไว้อยู่เลย ลายมือจางไปนิด แต่ชื่อ “'+name+'” ที่เธอให้ยังชัดอยู่เสมอ','Twelve islands later, I still carry my first envelope. The ink faded a bit, but the name you gave me is still clear. '+name+'.'):
 t('ตอนออกจาก'+home+' นึกว่าจะกลัวสะพานยาว ๆ พอได้'+motif+' ก็ลืมกลัวไปเลย','When I left '+home+', I worried about the long bridges. Then I '+motif+' and forgot to be scared.')
}
function letterPanel(u,b){
 if(!b.covered)return html`<p class="log-prompt">${t('วางตัวละครนี้ไว้ช่องแรก ส่งลงสนามแล้วชนะด่านเนื้อเรื่องเพื่อรับจดหมายฉบับแรก','Make this courier captain, deploy them and win a Story stage to unlock the first letter.')}</p>`
 const part=last=>html`<article class="log-letter"><b>${icon('post')} ${last?t('จดหมายจากเกาะสุดท้าย','The last island'):t('ชัยชนะครั้งแรกของหัวหน้าทีม','First flight as leader')}</b><p>${esc(letter(u,last))}</p><em>${esc(tr(u.name))}</em></article>`
 return (b.covered===12?part(true):'')+part(false)+(b.covered<12?html`<p class="log-prompt">${icon('lock')} ${t('สะสมตราให้ครบอีก ','Visit ')+(12-b.covered)+t(' เกาะเพื่ออ่านจดหมายฉบับที่สอง',' more islands to open the last letter.')}</p>`:'')
}
function die(b,i){
 const level=b.grades[i],name=tr(ISLANDS[i].name)
 return html`<button class="log-die grade-${level}" data-do="log-stop:${i}" aria-label="${esc(name)} ${grade(level)}">
 <canvas width="156" height="156" data-stop="${i}" aria-hidden="true"></canvas>
 <span>${esc(name)}</span></button>`
}
function route(p,b){
 const picks=b.grades.map((grade,i)=>({i,grade})).filter(a=>a.grade<3).sort((a,b)=>a.grade-b.grade||a.i-b.i)
 const fresh=picks.find(v=>v.grade===0)
 // New islands come first. Keep the next campaign node in reach while a
 // higher-tier repeat remains available from the matching die.
 if(fresh)return [Math.min(fresh.i*15,p.unlocked[0]),0]
 const open=picks.find(v=>gate(p,v.i,v.grade))
 if(open)return [open.i*15,open.grade]
 if(!picks.length)return null
 for(const {i,grade} of picks){
    const prev=grade-1
    if(!p.stars[prev*180+i*15])return [Math.min(i*15,p.unlocked[prev]),prev]
    return [p.unlocked[grade],grade]
 }
}
function printMarks(b,zone=document){
 for(const canvas of zone.querySelectorAll('canvas[data-stop]')){
   const i=+canvas.dataset.stop
   cancel(canvas.getContext('2d'),i,b.grades[i])
 }
}
export function openBook(raw){
 const id=idOf(raw)
 if(!S.p.units[id])return toast(t('ปลดล็อกตัวละครนี้ก่อน','Recruit this courier first.'))
 go('passport',id,[S.view,...S.args])
}
view('passport',(id,back)=>{
 if(!S.p.units[id])return go('team')
 const p=S.p,b=passport(p,id),u=fromBook(p,id),isLeader=p.team[0]===id
 const dest=route(p,b),name=esc(tr(u.name)),current=b.cover
 const next=dest?(1+Math.floor(dest[0]/15))+'–'+(dest[0]%15+1)+' '+tr(TIERS[dest[1]]):''
 const leadButton=!isLeader?button('place:'+id,t('เลือกช่องหัวหน้าทีม','Pick the leader slot'),'gold full','crown'):
   dest?button('go:brief:campaign:'+dest.join(':'),t('เล่นด่าน ','Fly ')+next,'gold full','next'):button('go:map',t('ผ่านครบ 12 เกาะในระดับตำนาน','Legend on all 12 islands'),'gold full','crown')
 const rec=Object.keys(p.seals||{}).filter(k=>p.seals[k].marks).length
 page(t('สมุดเดินทาง','Travel journal'),html`<div class="logbook bind-${current}">
  <article class="log-left">
   <div class="log-mast"><b>POSTWING</b><span>${t('หัวหน้าทีม','CAPTAIN')} ${b.covered}/12</span></div>
   <div class="log-owner">${unitCanvas(u,'log-pose','idle')}<div><h2>${name}</h2>
    <p>${skin(current)} Lv.${u.level}</p>
    <div class="log-counters">${[1,2,3].map(n=>html`<span>${grade(n)} <b>${b.grades.filter(k=>k===n).length}</b></span>`).join('')}</div></div>
    ${button('bark:'+id,'','trim','sound','aria-label="'+t('ฟังเสียง','Listen')+'"')}</div>
   <div class="log-sheet">${letterPanel(u,b)}</div>
  </article>
  <article class="log-right">
   <div class="row"><h3>${t('ตราไปรษณีย์','Postmarks')}</h3><b>${b.covered} / 12</b></div>
   <p class="small muted">${t('ส่งหัวหน้าทีมลงสนามแล้วชนะเพื่อรับตรา แต่ละเกาะจะเก็บเฉพาะตราระดับสูงสุดที่ได้','Deploy the leader and win. Each island keeps the highest tier won.')}</p>
   <div class="log-stamps">${ISLANDS.map((_,i)=>die(b,i)).join('')}</div>
   ${leadButton}
  </article>
  <div class="log-tools">
    ${button('log-covers',t('เปลี่ยนปก','Covers'),'frost','gear')}
    ${button('log-save',t('โปสการ์ด','Postcard'),'sea','download')}
    ${button('log-shelf',t('สมุดทั้งหมด','Books')+' ('+rec+')','','team')}
  </div>
 </div>`,{cls:'log-page',menu:false,active:'team',theme:dest?Math.floor(dest[0]/15):11,back:'log-back'})
 printMarks(b);motion()
})
on('log-back',()=>go(...(S.args[1]||['team'])))
on('log-stop',raw=>{
 const i=+raw,b=bookNow(),p=S.p
 if(!b||!ISLANDS[i])return
 const level=b.grades[i],lead=p.team[0]===b.id
 dialog(tr(ISLANDS[i].name),html`
   <div class="log-peek"><img src="/art/isle${i}.webp" alt=""><canvas width="156" height="156" data-stop="${i}"></canvas></div>
   <b>${grade(level)} ${tr(ISLANDS[i].ruleName)}</b>
   <p>${tr(ISLANDS[i].hint)}</p>
   ${!lead?button('place:'+b.id,t('ตั้งเป็นหัวหน้าทีม','Put in slot one'),'gold','team'):TIERS.map((tier,j)=>gate(p,i,j)?button('go:map:'+i+':'+j,tr(tier)+' '+(i+1)+'–1',j===level?'gold':'frost','map'):html`<span class="small muted">${icon('lock')} ${tr(tier)} ${t('ยังไม่เปิด','Locked')}</span>`).join('')}`)
 printMarks(b,popup)
})
on('log-shelf',()=>{
 const p=S.p
 const books=Object.keys(p.units).map(id=>passport(p,idOf(id))).sort((a,b)=>b.covered-a.covered||b.gold-a.gold)
 dialog(t('สมุดของตัวละคร','Crew books'),html`<div class="log-shelf">${books.map(({id,covered,cover})=>{
  const u=fromBook(p,id);return html`<button data-do="log-open:${id}" class="bind-${cover}">${faceOf(u)}<b>${esc(tr(u.name))}</b><span>${covered}/12</span></button>`
 }).join('')}</div>`,'log-library')
})
on('log-open',raw=>go('passport',idOf(raw),S.args[1]))
function covers(b,index=b.cover){
 const [need,price]=bindings[index],owned=!!(b.owned&(1<<index))
 const locked=need>b.covered,afford=owned||S.p.coin>=price
 const u=fromBook(S.p,b.id)
 const cta=index===b.cover?t('กำลังใช้อยู่','In use'):locked?t('ต้องเก็บตราจาก ','Requires ')+need+t(' เกาะ',' islands'):owned?t('ใช้ปกนี้','Use this cover'):
 !afford?t('ขาดอีก ','Need ')+fmt(price-S.p.coin)+t(' เหรียญ',' coins'):t('ปลดล็อกและใช้ ','Unlock for ')+fmt(price)+' '+icon('coin')
 dialog(t('ปกสมุดเดินทาง','Choose a cover'),html`
   <div class="log-cover bind-${index}">${faceOf(u)}<div><b>${skin(index)}</b><p>${esc(tr(u.name))} ${b.covered}/12</p></div></div>
   <div class="log-swatches">${bindings.map((v,i)=>html`<button data-do="log-see:${i}" class="bind-${i}" aria-label="${skin(i)}" aria-pressed="${i===index}">${b.covered<v[0]?icon('lock'):i===b.cover?icon('check'):''}</button>`).join('')}</div>
   <div class="row"><b>${t('เหรียญที่มี','Balance')} ${fmt(S.p.coin)}</b><span class="flex">${owned?t('มีแล้ว','Owned'):fmt(price)+' '+icon('coin')}</span></div>
   ${button('log-buy:'+index,cta,'gold full',locked?'lock':'',locked||!afford||index===b.cover?'disabled':'')}
   <p class="small muted">${t('ใช้ได้กับตัวละครนี้เท่านั้น เปลี่ยนปกและกรอบรูปที่มีแล้วได้ฟรี ค่าพลังยังเท่าเดิม','Changes this courier’s cover and frame. Switch owned covers for free. No stat changes.')}</p>`,'log-buy')
}
on('log-covers',()=>covers(bookNow()))
on('log-see',i=>covers(bookNow(),+i))
on('log-buy',async raw=>{
 const b=bookNow(),index=+raw
 if(!b||!bindings[index]||index===b.cover)return
 const owner=S.p
 await transact({type:'cover',id:b.id,index})
 if(S.view!=='passport'||S.args[0]!==b.id||owner.demo!==S.p.demo)return
 const y=$('page-body').scrollTop
 close(true);refresh();$('page-body').scrollTop=y
 sound.fx('post');toast(t('เปลี่ยนปกแล้ว','Cover updated'))
})
on('log-save',async()=>{
 const b=bookNow(),unit=fromBook(S.p,b.id)
 const {previewBook}=await import('./flightcard.js')
 if(bookNow()?.id===b.id)await previewBook(unit,b)
})

