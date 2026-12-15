import {S,$,root,html,esc,t,tr,on,view,go,refresh,present,execute,icon,sound,button,round,dialog,line,toast,avatar,close,coins,badge,stars,fmt,idOf,afterPaint} from './ui.js'
import {isSealed,checkSeals,sealState} from './seals.js'
import {bar,header,nav,page,unitCanvas,motion,unitLabel,talentLabel,faceOf,confirm,lv} from './shell.js'
import {displayBio,lineup,ROSTER,fromBook,rankTitle,gearTitles,gearHint,teamPower,CLASSES} from './roster.js'
import {ROLES,bonuses,BONDS,LEADERS} from './battle.js'
import {cueFor} from './fight.js'
import {transact} from './net.js'
import {lineage,familyActions} from './merge-view.js'
import {trainingDetail} from './training-detail.js'
import {HIRE,cost,canPay,trainingQuotes,GEAR,MAX_LEVEL,MAX_GEAR,MAX_RANK,EVOLVE_LEVEL} from './economy.js'
const rarity=u=>html`<div class="rarity rank-${u.rarity}">${stars(u.rarity,u.rarity)}<span>${tr(rankTitle[u.rarity])}</span></div>`
const slot=(u,i,selected=false)=>html`<button class="unit-slot rank-${u.rarity} ${selected?'selected':''}" data-do="select-slot:${i}" aria-label="${i+1} ${tr(u.name)}" aria-pressed="${selected}">
 ${faceOf(u)}<span class="role-badge">${icon(u.role)}</span>
 ${i===0?icon('crown','captain'):''}<span class="slot-info"><small>Lv.${u.level}</small>${icon('bolt')}${u.cost}</span>
 </button>`
const all=p=>[...Object.keys(p.forged).reverse(),...ROSTER.map(u=>u.id)]
const teamBack=()=>S.selling&&S.filter==='nft'?'go:market':S.matchReturn?'go:brief:'+S.matchReturn.join(':'):'go:home'
export function studioLine(team,edit='go:team'){
 const leader=team[0],texts=bonuses(team)
 return html`<div class="party-preview">
 <div class="row"><b>${t('พลังทีม','Team power')} ${fmt(teamPower(team))}</b>${button(edit,t('จัดทีม','Edit team'),'trim frost','team')}</div>
 <div class="crew-tiles">${team.map((u,i)=>html`<button data-do="${S.view==='brief'?'inspect-brief':'go:person'}:${u.id}" title="${tr(u.name)}" class="unit-slot">${faceOf(u)}<span class="role-badge">${icon(u.role)}</span>${i===0?icon('crown','captain'):''}<span class="slot-info">Lv.${u.level}</span></button>`).join('')}</div>
 <div class="bonuses">${texts.map((v,i)=>html`<div>${icon(i?'sparkle':'crown')}${tr(v)}</div>`).join('')}</div></div>`
}
function filters(){
 const sel=S.filter||'all'
 const opts=['all','new','nft',...CLASSES]
 return html`<div class="selector-row">${opts.map(k=>html`<button title="${k==='all'?t('ทั้งหมด','All'):k==='new'?t('ตัวละครที่สร้างหรือผสมเอง','Couriers you created or merged'):k==='nft'?t('ลูกผสมที่สร้าง NFT ได้','Hybrids you can mint as NFTs'):tr(ROLES[k].name)}" aria-label="${k==='all'?t('ทั้งหมด','All'):k==='new'?t('ตัวละครที่สร้างหรือผสมเอง','Couriers you created or merged'):k==='nft'?t('ลูกผสมที่สร้าง NFT ได้','Hybrids you can mint as NFTs'):tr(ROLES[k].name)}" aria-pressed="${sel===k}" data-do="by-role:${k}">${k==='all'?t('ทุกสาย','All'):icon(k==='new'?'forge':k==='nft'?'kub':k)}${k!=='all'?html`<span>${k==='new'?t('สร้างเอง','Created'):k==='nft'?'NFT':tr(ROLES[k].name)}</span>`:''}</button>`).join('')}</div>`
}
function grid(tab){
 const p=S.p,filter=S.filter||'all',book=tab==='book'
 const rows=all(p).map(id=>fromBook(p,id)).filter(u=>{
   if(!book&&!p.units[u.id])return false
   if(filter!=='nft')return filter==='all'||filter==='new'&&typeof u.id==='string'||filter===u.role
   const family=p.merges?.[u.id]
   return !!family?.recipe&&(!S.selling||!p.market?.[u.id]&&isSealed(family.child))
 })
 if(!rows.length&&filter==='nft'&&S.selling){
   if(sealNotice())return ''
   return html`<div class="sheet stack mid"><p>${t('ยังไม่มีแสตมป์พร้อมลงขาย','No stamps available to list.')}</p>${button('open-nft',t('ดูแสตมป์ของฉัน','My stamps'),'gold','kub')} ${button('retry-seals',t('ตรวจอีกครั้ง','Check again'),'frost','replay')}</div>`
 }
 if(!rows.length&&filter==='nft')return html`<div class="sheet stack mid"><p>${t('ผสมตัวละครสองตัวเพื่อสร้างแสตมป์ดวงแรก','Merge two couriers to unlock your first stamp.')}</p>${button('go:merge',t('ผสมตัวละคร','Merge couriers'),'gold','sparkle')}</div>`
 if(!rows.length)return html`<div class="sheet stack mid"><p>${filter==='new'?t('ยังไม่มีตัวละครที่สร้างหรือผสมเอง','You haven’t created or merged any couriers yet.'):t('ยังไม่มีตัวละครสายนี้','You have no couriers in this role yet.')}</p>${button(filter==='new'?'go:forge':'go:team:book',filter==='new'?t('สร้างตัวละคร','Create a courier'):t('เปิดสมุดสะสม','Open Collection'),'gold',filter==='new'?'forge':'team')}</div>`
 return html`<div class="crew-grid">${rows.map(u=>{
  const own=p.units[u.id],n=p.team.indexOf(u.id)
  return html`<button class="card-unit rank-${u.rarity} ${own?'owned':'missing'} ${!book&&n===S.swap?'focus':''}" data-do="${!book&&Number.isInteger(S.swap)?'put':filter==='nft'?(S.selling?'market-pick':'merge-open'):'go:person'}:${u.id}" title="${tr(u.name)} ${tr(ROLES[u.role].name)}">
  <div>${faceOf(u)}<span class="role-badge">${icon(u.role)}</span>${sealMark(p.merges?.[u.id]?.child)}${n>=0?html`<i>${n+1}</i>`:''}</div>
  <b>${esc(tr(u.name))}</b>
  ${book?stars(u.rarity,u.rarity):''}
  <span>${own?'Lv.'+u.level+html`<em>${icon('bolt')}${u.cost}</em>`:coins({stamp:HIRE[u.rarity-1]})}</span>
  </button>`
 }).join('')}</div>`
}
function teamDeck(){
 const p=S.p,team=lineup(p)
 const selected=Number.isInteger(S.swap),leader=team[0]
 const texts=bonuses(team)
 return html`<section class="sheet party-main stack">
 <div class="row"><h2>${t('พลังทีม','Team power')}</h2>
 <b class="number-em">${icon('bolt')} ${fmt(teamPower(team))}</b>${button('sets',t('ทีมที่บันทึก','Saved teams'),'trim','bag')}</div>
 <div class="crew-tiles">${team.map((u,i)=>slot(u,i,S.swap===i)).join('')}</div>
 <button data-do="synergies" class="bonuses left">${texts.map((v,i)=>html`<div>${icon(i?'sparkle':'crown')}${tr(v)}</div>`).join('')}</button>
 <div class="row">${selected?html`<b class="small">${t('เลือกตัวละครแทน','Pick a replacement for')} ${tr(team[S.swap].name)}</b>${button('select-slot:'+S.swap,t('ยกเลิก','Cancel'),'trim','','')}`:html`<span class="small muted">${t('แตะช่องเพื่อสลับตัว ช่องแรกเป็นหัวหน้า','Tap to swap. Slot 1 is for your Captain.')}</span>${button('synergies',t('โบนัสทีม','Bonuses'),'trim','sparkle')}`}</div>
 </section>`
}
const bookHint=()=>S.filter==='nft'&&S.selling?t('เลือกตราแดงเพื่อตั้งราคา','Pick a red seal to set a price.'):S.filter==='nft'?t('แสตมป์ลูกผสม','Hybrid stamps'):t('แตะตัวละครเพื่ออัปเลเวลหรือปลดล็อก','Tap a courier to unlock it or level it up.')
const sealArt='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="#b3141a" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.01 5.76"/><circle cx="16" cy="16" r="11.5" fill="#d92a23"/><circle cx="16" cy="16" r="8.2" fill="none" stroke="#ff8f7d" stroke-width="1.1" opacity=".8"/><path d="M11.2 13.2h9.6v6.6h-9.6zM11.2 13.2l4.8 3.7 4.8-3.7" fill="none" stroke="#ffe9d6" stroke-width="1.3" stroke-linejoin="round"/></svg>'
const emptyArt='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="#7d86a3" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.01 5.76"/><circle cx="16" cy="16" r="11.5" fill="#e6e9f3"/><circle cx="16" cy="16" r="8.2" fill="none" stroke="#9aa3bd" stroke-width="1.1" stroke-dasharray="2 2"/><path d="M11.2 13.2h9.6v6.6h-9.6zM11.2 13.2l4.8 3.7 4.8-3.7" fill="none" stroke="#7d86a3" stroke-width="1.3" stroke-linejoin="round"/></svg>'
// Red confirms minting, never current ownership.
export const sealMark=(child,verified=false)=>{
 if(typeof child!=='string'||S.judge&&!verified)return ''
 const state=verified?'minted':sealState(child)
 const on=state==='minted',missing=state==='missing',error=state==='error'
 const label=on?t('สร้างแสตมป์ NFT แล้ว','NFT stamp minted'):missing?t('ยังไม่ได้สร้างแสตมป์ NFT','Stamp not minted'):error?t('ตรวจ NFT ไม่สำเร็จ','NFT check failed'):t('กำลังตรวจ NFT','Checking NFT')
 const style=on?'':missing?'empty':error?'empty unavailable':'empty pending'
 return html`<span data-seal="${esc(child)}" class="nft-seal ${style}" title="${label}">${on?sealArt:missing?emptyArt:icon(error?'offline':'time')}<span class="sr">${label}</span></span>`
}
function sealIds(){
 if(S.judge)return []
 if(S.view==='person')return [S.p.merges?.[S.focusId]?.child].filter(Boolean)
 return Object.entries(S.p.merges||{}).filter(([id,r])=>r.recipe&&(!S.selling||!S.p.market?.[id])).map(([,r])=>r.child)
}
function sealNotice(){
 const states=sealIds().map(sealState)
 if(states.some(s=>s==='unknown'||s==='checking'))return t('กำลังตรวจแสตมป์บน KUB…','Checking stamps on KUB…')
 if(states.includes('error'))return html`${t('ตรวจแสตมป์ไม่ครบ','Some stamps couldn’t be checked.')} ${button('retry-seals',t('ลองอีกครั้ง','Retry'),'trim frost','replay')}`
 return ''
}
const sealStatus='<div class="sheet seal-notice" role="status" id="seal-status"></div>'
function findSeals(){
 const box=$('seal-status')
 if(!box||S.judge)return
 const ids=sealIds()
 if(!ids.length)return
 const loading=checkSeals(ids,id=>{
   // A later screen shares pending lookups but owns its own DOM.
   if(!box.isConnected)return
   if(S.view==='team'&&S.selling){
     const el=$('crew-grid')
     if(isSealed(id)||!el.querySelector('.card-unit')){
       el.innerHTML=grid(S.crewTab)
       afterPaint(el)
     }
   }else{
     for(const el of root.querySelectorAll('[data-seal]'))if(el.dataset.seal===id)el.outerHTML=sealMark(id)
   }
   box.innerHTML=sealNotice()
 })
 // A retry must replace the previous error or empty state immediately.
 if(S.view==='team'&&S.selling){
   const el=$('crew-grid')
   if(!el.querySelector('.card-unit'))el.innerHTML=grid(S.crewTab)
 }else{
   for(const el of root.querySelectorAll('[data-seal]')){
     if(sealState(el.dataset.seal)==='checking')el.outerHTML=sealMark(el.dataset.seal)
   }
 }
 box.innerHTML=sealNotice()
 return loading
}
on('retry-seals',findSeals)
window.addEventListener('pageshow',e=>{if(e.persisted)findSeals()})
on('open-book',()=>{S.filter='all';S.swap=null;S.selling=false;go('team','book')})
// The NFT entry lists only merged couriers, the ones a family stamp can be minted for.
on('open-nft',()=>{S.filter='nft';S.swap=null;S.selling=false;go('team','book')})
// The market's sell button reuses the same list, with a tap picking the hybrid to offer.
on('open-sell',()=>{S.filter='nft';S.swap=null;S.selling=true;go('team','book')})
view('team',(tab='lineup')=>{
 const p=S.p
 S.crewTab=tab
 if(tab!=='book'||S.filter!=='nft')S.selling=false
 if(tab==='book')S.swap=null
 const n=Object.keys(p.units).filter(x=>Number.isInteger(+x)).length
 page(t('ตัวละคร','Couriers'),html`<div class="content stack crew-content">
 <div class="pill-toggle"><button data-do="go:team:lineup" class="${tab!=='book'?'on':''}">${t('จัดทีม','Team')}</button><button data-do="go:team:book" class="${tab==='book'?'on':''}">${t('สมุดสะสม','Collection')} ${n}/72</button></div>
 <div class="team-layout ${tab==='book'?'is-book':''}">
 ${tab==='book'?html`<div class="row"><p class="note grow">${Object.keys(p.forged).length?html`<b>${t('สร้างเอง ','Created ')}${Object.keys(p.forged).length} </b>`:''}<span id="book-hint">${bookHint()}</span></p>${button('go:forge',t('สร้างเอง','Create a courier'),'gold trim','forge')}</div>`:teamDeck()}
 <div class="stack unit-list">${filters()}${sealStatus}<div id="crew-grid">${grid(tab)}</div>
 ${tab==='lineup'?button('open-book',t('ปลดล็อกตัวละครในสมุดสะสม','Unlock couriers in Collection'),'frost','team'):''}</div>
 </div></div>`,{cls:'team-page',back:teamBack(),theme:2,active:'team'})
 if(!S.judge)void findSeals()
})
on('by-role',key=>{
 S.filter=key
 const leavingSale=S.selling&&key!=='nft'
 if(leavingSale){S.selling=false;refresh();return}
 const anchor=root.querySelector('.selector-row')
 anchor.outerHTML=filters()
 $('crew-grid').innerHTML=grid(S.crewTab)
 if($('book-hint'))$('book-hint').textContent=bookHint()
 if(key==='nft')void findSeals()
 afterPaint($('crew-grid'))
})
function editDeck(){
 const box=$('page-body'),y=box.scrollTop
 root.querySelector('.party-main').outerHTML=teamDeck()
 $('crew-grid').innerHTML=grid(S.crewTab)
 afterPaint(box);box.scrollTop=y
}
on('select-slot',i=>{
 if(S.swap===+i){S.swap=null;editDeck();return}
 if(Number.isInteger(S.swap))return execute('put:'+S.p.team[+i])
 S.swap=+i;editDeck()
})
let writing=false
on('put',async key=>{
 if(!Number.isInteger(S.swap)||writing)return
 const id=idOf(key),ids=[...S.p.team],prior=ids.indexOf(id)
 if(prior===S.swap){S.swap=null;editDeck();return}
 if(prior>=0)ids[prior]=ids[S.swap]
 ids[S.swap]=id;writing=true
 try{
  await transact({type:'team',ids});S.swap=null
  if(!root.querySelector('.party-main'))return
  editDeck();sound.fx('switch');const u=fromBook(S.p,id);sound.voice(cueFor(u));toast(tr(u.name)+t(' เข้าทีมแล้ว',' joined your team.'))
 }finally{writing=false}
})
on('synergies',()=>{
 const team=lineup(S.p),roles=new Set(team.map(u=>u.role))
 dialog(t('โบนัสทีม','Team bonuses'),html`<div class="stack"><h3>${t('โบนัสจากหัวหน้าทีมในช่องแรก','Your first courier is Captain')}</h3>
 ${Object.entries(LEADERS).map(([r,desc])=>html`<div class="flex ${team[0].role===r?'good':'muted'}">${icon(r)}<p>${tr(desc)}</p>${team[0].role===r?icon('check'):''}</div>`).join('')}
 ${line()}<h3>${t('จัดสายตามนี้เพื่อรับโบนัสเพิ่ม','Combine these roles for bonuses')}</h3>
 ${BONDS.map(b=>html`<div class="flex ${b.roles.length?b.roles.every(r=>roles.has(r))?'good':'muted':roles.size>=5?'good':'muted'}">${b.roles.length?b.roles.map(r=>icon(r)).join(''):icon('sparkle')}<p>${tr(b.name)}</p></div>`).join('')}</div>${button('close',t('เข้าใจแล้ว','Got it'),'gold','check')}`)
})
on('sets',()=>{
 const p=S.p
 dialog(t('ทีมที่บันทึก','Saved teams'),html`<p>${t('เก็บทีมได้ 3 ชุด แตะ “บันทึก” เพื่อเก็บทีมนี้ หรือ “เลือกใช้” เพื่อเปลี่ยนทีม','Tap Save to replace a saved team. Tap Use to switch teams.')}</p>${[0,1,2].map(i=>html`<div class="sheet preset">
 <div class="row"><b>${t('ชุดที่ ','Team ')}${i+1}</b>${button('set-save:'+i,t(p.sets[i]?'บันทึกทับ':'บันทึก','Save'),'trim','stamp')}${button('set-load:'+i,t('เลือกใช้','Use'),'gold trim','team',p.sets[i]?'':'disabled')}</div>
 <div class="row">${p.sets[i]?lineup(p,p.sets[i]).map(u=>faceOf(u)).join(''):html`<p class="muted">${t('ช่องว่าง','Empty slot')}</p>`}</div></div>`).join('')}`)
})
on('set-save',async i=>{await transact({type:'preset',id:+i,ids:S.p.team});sound.fx('post');execute('sets')})
on('set-load',async i=>{await transact({type:'team',ids:S.p.sets[+i]});S.swap=null;close();editDeck();sound.fx('switch')})
const attributes=u=>[[t('พลังชีวิต','Health'),u.hp,'heart'],[t('พลังโจมตี','Attack'),trainingDetail(u).attack,'swords'],[t('ความเร็ว','Speed'),u.speed,'boots'],[t('ระยะโจมตี','Range'),u.range,'ace'],[t('รอเรียกซ้ำ','Redeploy in'),u.cd+t(' วิ','s'),'time'],[t('ใช้พลังงาน','Energy cost'),u.cost,'bolt']]
// In the skill summary, put the percentage before its reference stat.
function talentBasis(skill){
 if(['lumi','drip','blaze','gale'].includes(skill))return t(' ของพลังโจมตี',' of attack')
 if(['bao','ward','vow','parcel','renew','mender'].includes(skill))return t(' ของพลังชีวิตสูงสุด',' of max HP')
 return ''
}
function upgradeLine(u,k,n,cap,label,mark){
 const offers=trainingQuotes(S.p,u,k)
 const talent=k==='rank'?trainingDetail(u):null
 return html`<section class="train-row"><div class="row"><b class="flex">${icon(mark)}${label} ${n}/${cap}</b>${offers.length?'':badge('check','MAX','light')}</div>
 ${talent?html`<p class="talent-line"><b>${tr(talent.label)} ${tr(talent.value)}${talentBasis(u.skill)}</b><small>${talent.fixed?t('ผลสกิลเท่าเดิม','Skill effect stays the same'):t('พลังโจมตี ','Attack ')+talent.factor}</small></p>`:''}
 ${offers.length?html`<div class="train-offers">${offers.map(({amount,done,price})=>{
    const heading=done?t('อัป '+done+(k==='level'?' เลเวล':' ขั้น'),(k==='level'?'Level up +':'Upgrade +')+done):t('ดูของที่ยังขาด','See what’s missing')
    return button('train:'+k+':'+amount,html`<span>${heading}</span>${talent?html`<small class="train-preview">${tr(talent.value)} → ${tr(trainingDetail(u,n+(done||1)).value)}</small>`:''}<span class="train-price">${coins(price)}</span>`, 'trim train-offer '+(amount===1&&done?'gold':'frost'))
 }).join('')}</div>`:''}</section>`
}
function details(u){
 const have=!!S.p.units[u.id]
 const id=u.id,p=S.p,bill=cost(u,'evolve'),inTeam=p.team.includes(id)
 return html`<div class="person-layout">
 <div class="identity">
 <div class="view-art bind-${p.seals?.[id]?.cover||0}">${unitCanvas(u,'profile-actor','idle')}${p.merges?.[id]?.recipe?html`<div class="person-seal">${sealMark(p.merges[id].child)}${inTeam?html`<i title="${t('ตำแหน่งในทีม','Team slot')}">${p.team.indexOf(id)+1}</i>`:''}</div>`:''}</div>
 <div class="sheet stack">
 <div class="row">${rarity(u)}${unitLabel(u)}</div>
 <p class="biography">${esc(tr(displayBio(u)))}</p>
 <button data-do="bark:${id}" class="speak">${icon('sound')}${esc(sound.line(cueFor(u)))}</button>
 ${have?html`<div class="courier-papers">${button('passport:'+id,t('สมุดเดินทาง','Flight book'),'trim frost','post')}
  ${button('courier-id:'+id,t('รหัสประจำตัว','Courier ID'),'trim','ticket')} </div>`:''}
 ${p.merges?.[id]?html`${sealStatus}${lineage(p,id)}${familyActions(id)}
  ${button('go:merge:'+p.merges[id].parents.join(':'),t('ดูพ่อแม่','View parents'),'trim full','sparkle')}`:''}
 <div class="row">${have?button('place:'+id,inTeam?t('เปลี่ยนตำแหน่ง','Swap slots'):t('เพิ่มเข้าทีม','Add to team'),'gold grow','team'):button('adopt:'+id,t('ปลดล็อก','Unlock')+' '+coins({stamp:HIRE[u.rarity-1]}),'gold grow','plus')}
 ${have&&(u.evolved||p.forged[id])?button('go:notary:'+id,t('KUB','KUB records'),'frost','kub'):''}</div>
 </div></div>
 <div class="sheet stack train-card">
 <div class="row"><h2>${tr(u.name)}</h2>${lv(u)}</div>
 <div class="stat-grid">${attributes(u).map(([name,value,mark])=>html`<div>${icon(mark)}<small>${name}</small><b>${value}</b></div>`).join('')}</div>
 <div class="ability-note"><b>${talentLabel(u)}</b><p>${tr(trainingDetail(u).desc)}</p>
 <p class="small muted">${tr(LEADERS[u.role])}</p><p class="small muted">${tr(ROLES[u.role].desc)}</p></div>
 ${have?html`
 ${upgradeLine(u,'level',u.level,MAX_LEVEL,t('เลเวลตัวละคร','Level'),'star')}
 ${upgradeLine(u,'rank',u.rank,MAX_RANK,t('สกิลตัวละคร','Skill'),'plume')}
 <div class="gear-group">${GEAR.map(k=>html`<button data-do="wear:${k}" aria-pressed="${k===u.gearType}" title="${tr(gearHint[k])}">${icon(k)}${tr(gearTitles[k])}</button>`).join('')}</div>
 <p class="small muted">${u.gear?tr(gearHint[u.gearType]):t('อัปขั้นแรกเพื่อ'+tr(gearHint[u.gearType]),'Upgrade once for '+tr(gearHint[u.gearType]).toLowerCase()+'.')} ${t('เปลี่ยนชิ้นได้ฟรี เลเวลเท่าเดิม','Swap for free. Gear keeps its level.')}</p>
 ${upgradeLine(u,'gear',u.gear,MAX_GEAR,t('อุปกรณ์','Gear'),'bag')}
 <div class="evo-block"><div class="row"><b>${u.evolved?t('ร่างพิเศษ','Evolved'):t('เปลี่ยนร่าง','Evolution')}</b>${u.evolved?badge('crown',t('สำเร็จ','Done'),'light'):bill?coins(bill):badge('lock','Lv.'+EVOLVE_LEVEL)}</div>
 <p class="small">${t('ได้ปีกทองกับท่าทางใหม่ พลังชีวิตและพลังโจมตีเพิ่ม 23% ของค่าพื้นฐาน','Gain golden wings and a 23% boost to base HP and attack.')}</p>
 ${!u.evolved?button('train:evolve:1',t('เปลี่ยนร่าง','Evolve'),'violet full','crown',bill?'':'disabled'):''}</div>`:html`<p class="muted">${t('ลุ้นจากการเปิดซอง หรือใช้แสตมป์ปลดล็อกตัวนี้ได้เลย','Open an envelope for a chance to get this courier, or spend stamps to unlock now.')}</p>`}
 </div></div>`
}
on('passport',async raw=>{
 const source=S.view,current=S.args
 const {openBook}=await import('./passport.js')
 if(S.view===source&&S.args===current)openBook(raw)
})
// Inspecting a card on the route screen keeps the route, tier and scroll
// position. Editing the actual squad still returns to the roster as usual.
on('inspect-brief',key=>{
 if(S.view==='brief'&&S.matchReturn)go('person',key,{route:S.matchReturn.slice(),y:$('page-body')?.scrollTop||0})
})
on('resume-brief',()=>{
 const origin=S.args[1]
 if(S.view!=='person'||!origin?.route)return
 go('brief',...origin.route)
 if($('page-body'))$('page-body').scrollTop=origin.y
})
view('person',(key,origin)=>{
 const id=idOf(key),u=fromBook(S.p,id)
 S.focusId=id
 page(tr(u.name),html`<div class="content">${details(u)}</div>`,{active:'team',cls:'person-page',theme:typeof id==='number'?id%12:7,back:origin?.route?'resume-brief':'go:team:'+(S.crewTab||'lineup')})
 motion()
 const child=S.p.merges?.[id]?.child
 if(child&&!S.judge)void findSeals()
})
function fixScroll(){
 const y=$('page-body')?.scrollTop||0
 refresh()
 if($('page-body'))$('page-body').scrollTop=y
}
on('train',async (kind,count)=>{
 const id=S.focusId,u=fromBook(S.p,id),bill=cost(u,kind)
 if(!canPay(S.p,bill))return dialog(t('ของไม่พอ','Not enough supplies'),html`<p>${t('ยังขาด','You still need')}</p>
 <div class="reward-line">${coins(Object.fromEntries(Object.entries(bill||{}).map(([k,n])=>[k,Math.max(0,n-S.p[k])])),true)} </div>
 ${button('go:missions',t('ดูรางวัลภารกิจ','View missions'),'gold','gift')}${button('go:modes',t('เล่นด่านหาเพิ่ม','Earn supplies'),'frost','compass')}`)
 if(kind==='evolve')return confirm(t('พร้อมเปลี่ยนร่างไหม','Ready to evolve?'),tr(u.name)+' '+t('จะได้ปีกทองและพลังเพิ่ม ใช้','will gain golden wings and extra power. This costs')+html`<span class="reward-line">${coins(bill,true)}</span>`,'evolve:'+id,t('เปลี่ยนร่าง','Evolve'))
 const {done}=await transact({type:'upgrade',kind,id,amount:+count})
 if(S.view!=='person')return
 sound.fx('upgrade');fixScroll()
 const effect=kind==='rank'?trainingDetail(fromBook(S.p,id)):null
 toast(effect?tr(effect.label)+' '+tr(trainingDetail(u).value)+' → '+tr(effect.value):t(kind==='level'?'เลเวลตัวละคร +':'เลเวลอุปกรณ์ +',kind==='level'?'Level +':'Gear level +')+done,effect?2200:1250)
})
on('wear',async kind=>{
 const id=S.focusId
 if(S.p.units[id].gearType===kind)return
 await transact({type:'equip',id,gearType:kind})
 if(S.view!=='person')return
 sound.fx('bell');fixScroll();toast(S.p.units[id].gear?tr(gearHint[kind]):t('อัปขั้นแรกเพื่อ'+tr(gearHint[kind]),'Upgrade once for '+tr(gearHint[kind]).toLowerCase()+'.'))
})
on('evolve',async key=>{
 const id=idOf(key)
 await transact({type:'upgrade',kind:'evolve',id})
 go('reveal',{type:'evolve',unit:fromBook(S.p,id)})
})
on('adopt',key=>{
 const id=idOf(key),unit=ROSTER[id]
 const missing=HIRE[unit.rarity-1]-S.p.stamp
 if(missing>0)return dialog(t('แสตมป์ไม่พอ','Not enough stamps'),html`<p>${t('หากต้องการปลดล็อก ','To unlock ')}${esc(tr(unit.name))} ${t('ยังขาดแสตมป์ ','you need ')}${fmt(missing)}${t(' ดวง เก็บเพิ่มได้จากภารกิจหรือด่านเนื้อเรื่อง',' more stamps. Complete missions or win Story stages.')}</p>
  ${button('go:missions',t('ดูภารกิจ','Missions'),'gold','gift')}${button('go:map',t('เลือกด่าน','Story'),'','map')}`)
 confirm(t('ยืนยันการปลดล็อก','Unlock this courier?'),tr(unit.name)+t(' ใช้แสตมป์ ',' costs ')+HIRE[unit.rarity-1]+t(' ดวง',' stamps.'),'hire:'+id,t('ตกลง','Unlock'))
})
on('hire',async key=>{
 const id=idOf(key)
 await transact({type:'hire',id})
 go('reveal',{type:'hire',unit:fromBook(S.p,id)})
})
on('place',key=>{
 const u=fromBook(S.p,idOf(key))
 dialog(t('เลือกตำแหน่งให้ ','Pick a slot for ')+tr(u.name),html`<p>${t('แตะช่องที่ต้องการสลับ ช่องแรกคือหัวหน้าทีม','Tap a slot to swap. The first slot is for your Captain.')}</p>
 <div class="crew-tiles">${lineup(S.p).map((m,i)=>slot(m,i,m.id===u.id).replace('select-slot:', 'move-here:'+u.id+':')).join('')}</div>`)
})
on('move-here',async (key,index)=>{
 const id=idOf(key),ids=[...S.p.team],prev=ids.indexOf(id)
 if(prev>=0)ids[prev]=ids[+index]
 ids[+index]=id;await transact({type:'team',ids})
 S.swap=null;S.filter='all';sound.fx('post');go('team')
})
