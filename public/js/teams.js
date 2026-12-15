import {S,$,root,html,esc,t,tr,on,view,go,refresh,present,execute,icon,sound,button,round,dialog,line,toast,avatar,close,coins,badge,stars,fmt,idOf,afterPaint} from './ui.js'
import {bar,header,nav,page,unitCanvas,motion,unitLabel,talentLabel,faceOf,confirm,lv} from './shell.js'
import {lineup,ROSTER,fromBook,rankTitle,gearTitles,gearHint,teamPower,CLASSES} from './roster.js'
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
const teamBack=()=>S.matchReturn?'go:brief:'+S.matchReturn.join(':'):'go:home'
export function studioLine(team,edit='go:team'){
 const leader=team[0],texts=bonuses(team)
 return html`<div class="party-preview">
 <div class="row"><b>${t('กำลังทีม','Team power')} ${fmt(teamPower(team))}</b>${button(edit,t('จัดทีม','Edit team'),'trim frost','team')}</div>
 <div class="crew-tiles">${team.map((u,i)=>html`<button data-do="${S.view==='brief'?'inspect-brief':'go:person'}:${u.id}" title="${tr(u.name)}" class="unit-slot">${faceOf(u)}<span class="role-badge">${icon(u.role)}</span>${i===0?icon('crown','captain'):''}<span class="slot-info">Lv.${u.level}</span></button>`).join('')}</div>
 <div class="bonuses">${texts.map((v,i)=>html`<div>${icon(i?'sparkle':'crown')}${tr(v)}</div>`).join('')}</div></div>`
}
function filters(){
 const sel=S.filter||'all'
 const opts=['all','new',...CLASSES]
 return html`<div class="selector-row">${opts.map(k=>html`<button title="${k==='all'?t('ทั้งหมด','All'):k==='new'?t('เฉพาะเพื่อนที่สร้างเอง','Show only forged couriers'):tr(ROLES[k].name)}" aria-label="${k==='all'?t('ทั้งหมด','All'):k==='new'?t('เฉพาะเพื่อนที่สร้างเอง','Show only forged couriers'):tr(ROLES[k].name)}" aria-pressed="${sel===k}" data-do="by-role:${k}">${k==='all'?t('ทุกสาย','All'):icon(k==='new'?'forge':k)}${k!=='all'?html`<span>${k==='new'?'AI':tr(ROLES[k].name)}</span>`:''}</button>`).join('')}</div>`
}
function grid(tab){
 const p=S.p,filter=S.filter||'all',book=tab==='book'
 const rows=all(p).map(id=>fromBook(p,id)).filter(u=>(book||!!p.units[u.id])&&(filter==='all'||filter==='new'&&typeof u.id==='string'||filter===u.role))
 if(!rows.length)return html`<div class="sheet stack mid"><p>${filter==='new'?t('ยังไม่มีเพื่อนที่สร้างเอง','You haven’t forged a courier yet.'):t('ยังไม่มีเพื่อนสายนี้ในทีม','You don’t have this role yet.')}</p>${button(filter==='new'?'go:forge':'go:team:book',filter==='new'?t('สร้างเพื่อน','Forge a courier'):t('เปิดสมุดสะสม','Explore the book'),'gold',filter==='new'?'forge':'team')}</div>`
 return html`<div class="crew-grid">${rows.map(u=>{
  const own=p.units[u.id],n=p.team.indexOf(u.id)
  return html`<button class="card-unit rank-${u.rarity} ${own?'owned':'missing'} ${!book&&n===S.swap?'focus':''}" data-do="${!book&&Number.isInteger(S.swap)?'put':'go:person'}:${u.id}" title="${tr(u.name)} ${tr(ROLES[u.role].name)}">
  <div>${faceOf(u)}<span class="role-badge">${icon(u.role)}</span>${n>=0?html`<i>${n+1}</i>`:''}</div>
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
 <div class="row"><h2>${t('ทีมส่งสาร','Flight crew')}</h2>
 <b class="number-em">${icon('bolt')} ${fmt(teamPower(team))}</b>${button('sets',t('ชุดทีม','Presets'),'trim','bag')}</div>
 <div class="crew-tiles">${team.map((u,i)=>slot(u,i,S.swap===i)).join('')}</div>
 <button data-do="synergies" class="bonuses left">${texts.map((v,i)=>html`<div>${icon(i?'sparkle':'crown')}${tr(v)}</div>`).join('')}</button>
 <div class="row">${selected?html`<b class="small">${t('เลือกตัวแทน','Replace')} ${tr(team[S.swap].name)}</b>${button('select-slot:'+S.swap,t('ยกเลิก','Cancel'),'trim','','')}`:html`<span class="small muted">${t('แตะเพื่อสลับ ช่องแรกนำทีม','Tap to swap. First leads.')}</span>${button('synergies',t('คู่หู','Bonds'),'trim','sparkle')}`}</div>
 </section>`
}
on('open-book',()=>{S.filter='all';S.swap=null;go('team','book')})
view('team',(tab='lineup')=>{
 const p=S.p
 S.crewTab=tab
 if(tab==='book')S.swap=null
 const n=Object.keys(p.units).filter(x=>Number.isInteger(+x)).length
 page(t('หน่วยส่งสาร','Couriers'),html`<div class="content stack crew-content">
 <div class="pill-toggle"><button data-do="go:team:lineup" class="${tab!=='book'?'on':''}">${t('จัดทีม','Formation')}</button><button data-do="go:team:book" class="${tab==='book'?'on':''}">${t('สมุดสะสม','Collection')} ${n}/72</button></div>
 <div class="team-layout ${tab==='book'?'is-book':''}">
 ${tab==='book'?html`<div class="row"><p class="note grow">${Object.keys(p.forged).length?html`<b>${t('สร้างเอง ','Forged ')}${Object.keys(p.forged).length} </b>`:''}${t('แตะดูพลังหรือปลดล็อก','Tap to inspect or recruit.')}</p>${button('go:forge',t('สร้างเอง','Forge'),'gold trim','forge')}</div>`:teamDeck()}
 <div class="stack unit-list">${filters()}<div id="crew-grid">${grid(tab)}</div>
 ${tab==='lineup'?button('open-book',t('เลือกเพิ่มจากสมุดสะสม','Recruit from the collection'),'frost','team'):''}</div>
 </div></div>`,{cls:'team-page',back:teamBack(),theme:2,active:'team'})
})
on('by-role',key=>{
 S.filter=key
 const anchor=root.querySelector('.selector-row')
 anchor.outerHTML=filters()
 $('crew-grid').innerHTML=grid(S.crewTab)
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
  editDeck();sound.fx('switch');const u=fromBook(S.p,id);sound.voice(cueFor(u));toast(tr(u.name)+t(' เข้าประจำตำแหน่ง',' joined the lineup.'))
 }finally{writing=false}
})
on('synergies',()=>{
 const team=lineup(S.p),roles=new Set(team.map(u=>u.role))
 dialog(t('หัวหน้าและคู่หู','Leaders & bonds'),html`<div class="stack"><h3>${t('คนแรกของทีมให้พลังพิเศษ','The first courier sets your bonus')}</h3>
 ${Object.entries(LEADERS).map(([r,desc])=>html`<div class="flex ${team[0].role===r?'good':'muted'}">${icon(r)}<p>${tr(desc)}</p>${team[0].role===r?icon('check'):''}</div>`).join('')}
 ${line()}<h3>${t('จับคู่เพิ่มพลัง','Pair up for extra power')}</h3>
 ${BONDS.map(b=>html`<div class="flex ${b.roles.length?b.roles.every(r=>roles.has(r))?'good':'muted':roles.size>=5?'good':'muted'}">${b.roles.length?b.roles.map(r=>icon(r)).join(''):icon('sparkle')}<p>${tr(b.name)}</p></div>`).join('')}</div>${button('close',t('เข้าใจแล้ว','Got it'),'gold','check')}`)
})
on('sets',()=>{
 const p=S.p
 dialog(t('ชุดทีมของฉัน','Team presets'),html`<p>${t('บันทึกทีมที่ใช้อยู่ หรือเรียกทีมที่เก็บไว้ออกมาบิน','Save this lineup or load a previous squad.')}</p>${[0,1,2].map(i=>html`<div class="sheet preset">
 <div class="row"><b>${t('ชุดที่ ','Team ')}${i+1}</b>${button('set-save:'+i,t('บันทึก','Save'),'trim','stamp')}${button('set-load:'+i,t('เลือกใช้','Load'),'gold trim','team',p.sets[i]?'':'disabled')}</div>
 <div class="row">${p.sets[i]?lineup(p,p.sets[i]).map(u=>faceOf(u)).join(''):html`<p class="muted">${t('ยังไม่มีทีม','Empty slot')}</p>`}</div></div>`).join('')}`)
})
on('set-save',async i=>{await transact({type:'preset',id:+i,ids:S.p.team});sound.fx('post');execute('sets')})
on('set-load',async i=>{await transact({type:'team',ids:S.p.sets[+i]});S.swap=null;close();editDeck();sound.fx('switch')})
const attributes=u=>[[t('ชีวิต','Health'),u.hp,'heart'],[t('พลังโจมตี','Attack'),trainingDetail(u).attack,'swords'],[t('ความเร็ว','Speed'),u.speed,'boots'],[t('ระยะ','Range'),u.range,'ace'],[t('เวลารอ','Cooldown'),u.cd+t(' วิ','s'),'time'],[t('พลังที่ใช้','Cost'),u.cost,'bolt']]
function upgradeLine(u,k,n,cap,label,mark){
 const offers=trainingQuotes(S.p,u,k)
 const talent=k==='rank'?trainingDetail(u):null
 return html`<section class="train-row"><div class="row"><b class="flex">${icon(mark)}${label} ${n}/${cap}</b>${offers.length?'':badge('check','MAX','light')}</div>
 ${talent?html`<p class="talent-line"><b>${tr(talent.label)} ${tr(talent.value)}</b><small>${talent.fixed?t('ผลท่าคงเดิม','Effect unchanged'):t('พลังโจมตี ','Attack ')+talent.factor}</small></p>`:''}
 ${offers.length?html`<div class="train-offers">${offers.map(({amount,done,price})=>{
    const heading=done?t('ฝึก +','Train +')+done:t('หาเพิ่มเพื่อฝึก +1','Get supplies for +1')
    return button('train:'+k+':'+amount,html`<span>${heading}</span>${talent?html`<small class="train-preview">${tr(talent.value)} → ${tr(trainingDetail(u,n+(done||1)).value)}</small>`:''}<span class="train-price">${coins(price)}</span>`, 'trim train-offer '+(amount===1&&done?'gold':'frost'))
 }).join('')}</div>`:''}</section>`
}
function details(u){
 const have=!!S.p.units[u.id]
 const id=u.id,p=S.p,bill=cost(u,'evolve'),inTeam=p.team.includes(id)
 return html`<div class="person-layout">
 <div class="identity">
 <div class="view-art bind-${p.seals?.[id]?.cover||0}">${unitCanvas(u,'profile-actor','idle')}</div>
 <div class="sheet stack">
 <div class="row">${rarity(u)}${unitLabel(u)}</div>
 <p class="biography">${esc(tr(u.bio))}</p>
 <button data-do="bark:${id}" class="speak">${icon('sound')}${esc(sound.line(cueFor(u)))}</button>
 ${have?html`<div class="courier-papers">${button('passport:'+id,t('สมุดเดินทาง','Flight book'),'trim frost','post')}
  ${button('courier-id:'+id,t('รหัสประจำตัว','Courier ID'),'trim','ticket')} </div>`:''}
 ${p.merges?.[id]?html`${lineage(p,id)}${familyActions(id)}
  ${button('go:merge:'+p.merges[id].parents.join(':'),t('ดูคู่ที่ผสม','View parents'),'trim full','sparkle')}`:''}
 <div class="row">${have?button('place:'+id,inTeam?t('เปลี่ยนตำแหน่ง','Move in team'):t('เข้าทีม','Join squad'),'gold grow','team'):button('adopt:'+id,t('ปลดล็อก','Recruit')+' '+coins({stamp:HIRE[u.rarity-1]}),'gold grow','plus')}
 ${have&&(u.evolved||p.forged[id])?button('go:notary:'+id,'KUB','frost','kub'):''}</div>
 </div></div>
 <div class="sheet stack train-card">
 <div class="row"><h2>${tr(u.name)}</h2>${lv(u)}</div>
 <div class="stat-grid">${attributes(u).map(([name,value,mark])=>html`<div>${icon(mark)}<small>${name}</small><b>${value}</b></div>`).join('')}</div>
 <div class="ability-note"><b>${talentLabel(u)}</b><p>${tr(trainingDetail(u).desc)}</p>
 <p class="small muted">${tr(LEADERS[u.role])}</p><p class="small muted">${tr(ROLES[u.role].desc)}</p></div>
 ${have?html`
 ${upgradeLine(u,'level',u.level,MAX_LEVEL,t('ระดับ','Level'),'star')}
 ${upgradeLine(u,'rank',u.rank,MAX_RANK,t('ท่า','Talent'),'plume')}
 <div class="gear-group">${GEAR.map(k=>html`<button data-do="wear:${k}" aria-pressed="${k===u.gearType}" title="${tr(gearHint[k])}">${icon(k)}${tr(gearTitles[k])}</button>`).join('')}</div>
 <p class="small muted">${u.gear?tr(gearHint[u.gearType]):t('โบนัสเริ่มที่ระดับ 1','Bonuses start at Lv. 1')} ${t('สลับฟรี ระดับเดิม','Free swaps keep the level.')}</p>
 ${upgradeLine(u,'gear',u.gear,MAX_GEAR,t('อุปกรณ์','Gear'),'bag')}
 <div class="evo-block"><div class="row"><b>${u.evolved?t('ร่างพิเศษ','Evolved'):t('เปลี่ยนร่าง','Evolution')}</b>${u.evolved?badge('crown',t('สำเร็จ','Done'),'light'):bill?coins(bill):badge('lock','Lv.'+EVOLVE_LEVEL)}</div>
 <p class="small">${t('ได้ปีกสีทองและท่าทางใหม่ พลังชีวิตและพลังโจมตีเพิ่ม 23% ของค่าเริ่มต้น','Golden wings and new animations. Adds 23% of base HP and attack.')}</p>
 ${!u.evolved?button('train:evolve:1',t('เปลี่ยนร่าง','Evolve'),'violet full','crown',bill?'':'disabled'):''}</div>`:html`<p class="muted">${t('เปิดซองหรือใช้แสตมป์เลือกปลดล็อกได้โดยตรง','Find in a letter or recruit directly with stamps.')}</p>`}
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
})
function fixScroll(){
 const y=$('page-body')?.scrollTop||0
 refresh()
 if($('page-body'))$('page-body').scrollTop=y
}
on('train',async (kind,count)=>{
 const id=S.focusId,u=fromBook(S.p,id),bill=cost(u,kind)
 if(!canPay(S.p,bill))return dialog(t('เก็บของเพิ่มอีกนิด','A few more supplies'),html`<p>${t('ต้องใช้อีก','Still needed')}</p>
 <div class="reward-line">${coins(Object.fromEntries(Object.entries(bill||{}).map(([k,n])=>[k,Math.max(0,n-S.p[k])])))} </div>
 ${button('go:missions',t('รับของภารกิจ','Collect rewards'),'gold','gift')}${button('go:modes',t('หาวัสดุ','Hunt materials'),'frost','compass')}`)
 if(kind==='evolve')return confirm(t('พร้อมเปลี่ยนร่างไหม','Ready to evolve?'),tr(u.name)+' '+t('เพิ่มพลังและปลดปีกสีทอง','Unlock golden wings and extra power'),'evolve:'+id,t('เปลี่ยนร่าง','Evolve'))
 const {done}=await transact({type:'upgrade',kind,id,amount:+count})
 if(S.view!=='person')return
 sound.fx('upgrade');fixScroll()
 const effect=kind==='rank'?trainingDetail(fromBook(S.p,id)):null
 toast(effect?tr(effect.label)+' '+tr(trainingDetail(u).value)+' → '+tr(effect.value):t('ฝึกสำเร็จ +','Trained +')+done,effect?2200:1250)
})
on('wear',async kind=>{
 const id=S.focusId
 if(S.p.units[id].gearType===kind)return
 await transact({type:'equip',id,gearType:kind})
 if(S.view!=='person')return
 sound.fx('bell');fixScroll();toast(S.p.units[id].gear?tr(gearHint[kind]):t('อัปอุปกรณ์ถึงระดับ 1 เพื่อรับโบนัส','Upgrade gear to level 1 for bonuses.'))
})
on('evolve',async key=>{
 const id=idOf(key)
 await transact({type:'upgrade',kind:'evolve',id})
 go('reveal',{type:'evolve',unit:fromBook(S.p,id)})
})
on('adopt',key=>{
 const id=idOf(key),unit=ROSTER[id]
 const missing=HIRE[unit.rarity-1]-S.p.stamp
 if(missing>0)return dialog(t('แสตมป์ไม่พอ','Not enough stamps'),html`<p>${esc(tr(unit.name))} ${t('ขาดอีก ','You need ')}${fmt(missing)}${t(' ดวง ทำภารกิจหรือชนะเพิ่ม',' more. Win flights or finish missions.')}</p>
  ${button('go:missions',t('ดูภารกิจ','Missions'),'gold','gift')}${button('go:map',t('ออกบิน','Take flight'),'','map')}`)
 confirm(t('ยืนยันการปลดล็อก','Confirm recruitment'),tr(unit.name)+' '+HIRE[unit.rarity-1]+t(' แสตมป์',' stamps'),'hire:'+id)
})
on('hire',async key=>{
 const id=idOf(key)
 await transact({type:'hire',id})
 go('reveal',{type:'hire',unit:fromBook(S.p,id)})
})
on('place',key=>{
 const u=fromBook(S.p,idOf(key))
 dialog(t('เลือกช่องให้ ','Pick a slot for ')+tr(u.name),html`<p>${t('แตะเพื่อนที่จะสลับ ช่องแรกคือหัวหน้า','Tap a courier to swap. The first slot leads.')}</p>
 <div class="crew-tiles">${lineup(S.p).map((m,i)=>slot(m,i,m.id===u.id).replace('select-slot:', 'move-here:'+u.id+':')).join('')}</div>`)
})
on('move-here',async (key,index)=>{
 const id=idOf(key),ids=[...S.p.team],prev=ids.indexOf(id)
 if(prev>=0)ids[prev]=ids[+index]
 ids[+index]=id;await transact({type:'team',ids})
 S.swap=null;S.filter='all';sound.fx('post');go('team')
})

