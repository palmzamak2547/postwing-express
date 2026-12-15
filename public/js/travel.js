import {S,$,root,html,esc,t,tr,on,view,go,refresh,present,execute,icon,sound,button,round,dialog,line,toast,avatar,close,coins,badge,stars,fmt,idOf,afterPaint,local,save,handlers,oops,popup} from './ui.js'
import {bar,header,nav,page,unitCanvas,motion,unitLabel,skillName,enemyBadge,faceOf,stampLevel,remember} from './shell.js'
import {lineup,ROSTER,fromBook,teamPower} from './roster.js'
import {ISLANDS,stage,ENEMIES,BOSSES,stageDescription,stageHint} from './stages.js'
import {TIERS,modes,routeFor,themes,dayString,challenge} from './events.js'
import {starsOf,configFor,settle} from './progress.js'
import {ROLES,TALENTS,HZ,replay,result,scoreDetails,warningFraction} from './battle.js'
import {studioLine} from './teams.js'
import {request,transact,nowCalendar,loadFriends,connected} from './net.js'
import {POSTCARDS} from './postcards.js'
import {seedNote} from './seed-note.js'
import {traceDay} from './director.js'
const labelOf=s=>s.mode==='campaign'?s.island+1+'–'+(s.index+1)+' '+tr(s.name):tr(modes[s.mode])+' '+tr(s.name)
const unlocked=(p,i,tier=0)=>i>=0&&i<=p.unlocked[tier]&&(!tier||p.stars[(tier-1)*180+i])
const tabs=(tier,cmd,check=()=>true)=>html`<div class="pill-toggle tiers">${TIERS.map((r,i)=>html`<button class="${tier===i?'on':''}" data-do="${cmd+i}" ${check(i)?'':'disabled'}>${tr(r)}${check(i)?'':icon('lock')}</button>`).join('')}</div>`
const points=(num,portrait)=>{
 const cols=portrait?3:5
 return Array.from({length:num},(_,idx)=>{
  const row=Math.floor(idx/cols)
  const col=row%2?cols-1-idx%cols:idx%cols
  const rows=15/cols
  const x=(col+.5)*100/cols+Math.sin(row*2+1)*3.8
  const y=(row+.5)*100/rows+Math.cos(col*1.9-0.65)*3.05
  return [x,y]
 })
}
function trailMarkup(island,tier,portrait,next){
 const marks=points(15,portrait),p=S.p
 const line=marks.map(([x,y],i)=>i===0?'M'+x+' '+y:'L'+x+' '+y).join(' ')
 return html`<div class="route-trail ${portrait?'trail-p':'trail-w'}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${line}" fill="none" stroke="#10274cba" stroke-width="9" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${line}" fill="none" stroke="#ffe099" stroke-width="4" stroke-dasharray="6 7" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
 ${marks.map(([x,y],j)=>{
 const i=island*15+j,ok=unlocked(p,i,tier),star=p.stars[180*tier+i]||0
 const s=stage(i,tier)
 const boss=s.boss!==null
 return html`<button style="left:${x}%;top:${y}%" class="map-stop ${ok?star?'cleared':'open':'locked'} ${boss?'chief':''} ${next===i?'destination':''}" data-do="${ok?'go:brief:campaign:'+i+':'+tier:'locked:'+i+':'+tier}" title="${esc(labelOf(s))}" aria-label="${esc(labelOf(s))} ${star}/3">
  <span>${!ok?icon('lock'):boss?enemyBadge(s.boss,true):j+1}</span>${boss||!ok?html`<b>${j+1}</b>`:''}
  ${ok?stars(star):''}${next===i?icon('pin','destination-pin'):''}
 </button>`}).join('')}</div>`
}
view('map',(raw,tt)=>{
 const p=S.p,tier=Number(tt??S.mapTier??0),next=p.unlocked[tier]
 const island=Math.max(0,Math.min(11,Number(raw??Math.floor(next/15))))
 S.mapTier=tier;S.mapAt=island
 const info=ISLANDS[island]
 present('itinerary',html`<img class="page-scene" src="/art/isle${island}.webp" alt="">
 ${header(t('แผนที่','Stage map'),'go:home',button('go:album:'+island,t('โปสการ์ด','Postcards'),'trim','post'))}
 <section class="route-shell"><div class="island-head">
 ${round('go:map:'+((island+11)%12)+':'+tier,t('เกาะก่อนหน้า','Previous island'),'next','reverse')}
 <button data-do="islands" class="island-title"><b>${island+1} ${tr(info.name)}</b> <small>${icon('star')}${starsOf(p,island,tier)}/45 ${icon('menu')}</small></button>
 ${round('go:map:'+((island+1)%12)+':'+tier,t('เกาะถัดไป','Next island'),'next')}
 </div>${tabs(tier,'go:map:'+island+':')}
 <div class="map-path">${trailMarkup(island,tier,true,next)}${trailMarkup(island,tier,false,next)}</div>
 <div class="map-footer"><button data-do="islands">${icon('map')} ${t('เลือกเกาะ','Islands')} ${island+1}/12</button>
 ${button('go:brief:campaign:'+next+':'+tier,t('ไปด่าน ','Stage ')+(Math.floor(next/15)+1)+'–'+(next%15+1),'gold trim','send',unlocked(p,next,tier)?'':'disabled')}</div>
 </section>${nav('map')}`)
 sound.music('home')
})
on('locked',(id,tt)=>{
 const n=+id,tier=+tt
 const prev=tier>0&&!S.p.stars[(tier-1)*180+n]
 toast(prev?t('ต้องผ่านด่านนี้ในระดับ','First clear this stage on ')+tr(TIERS[tier-1]):t('ผ่านด่านก่อนหน้าเพื่อปลดล็อก','Finish the previous stage to unlock this one.'))
})
on('islands',()=>{
 const tier=S.mapTier
 dialog(t('หมู่เกาะไปรษณีย์','Choose an island'),html`<div class="islands-grid">${ISLANDS.map((a,i)=>html`<button data-do="go:map:${i}:${tier}" class="island-card">
 <img loading="lazy" src="/art/isle${i}.webp" alt=""><span>${i+1} ${tr(a.name)}</span><small>${icon(unlocked(S.p,i*15,tier)?'star':'lock')} ${starsOf(S.p,i,tier)}/45</small></button>`).join('')}</div>`,'wide')
})
const story=(id,after=false,delivered=false)=>{
 const entry=POSTCARDS[id]
 const ok=after&&(delivered||!!S.p.stars[id])
 if(delivered)return html`<article class="letter first-post"><div class="row"><b>${icon('post')}${tr(entry.from)}</b><small>${t('ข้อความจากผู้ส่ง','From the sender')}</small></div>
 <p>${tr(entry.before)}</p><p><b>${t('คำตอบ','Reply')}</b> ${tr(entry.after)}</p></article>`
 return html`<article class="letter"><div class="row"><b>${icon('post')}${tr(entry.from)}</b><small>${ok?t('จดหมายตอบกลับ','Reply'):t('ถึงหน่วยส่งสาร','To the couriers')}</small></div>
 <p>${tr(ok?entry.after:entry.before)}</p></article>`
}
view('album',(raw=0)=>{
 const i=+raw,p=S.p
 const count=Object.keys(p.stars).filter(v=>v<180).length
 page(t('โปสการ์ด','Postcards'),html`<div class="content stack">
 <div class="row">${round('go:album:'+((i+11)%12),t('เกาะก่อนหน้า','Previous'),'next','reverse')}
 <h2 class="island-label">${tr(ISLANDS[i].name)} ${count}/180</h2>${round('go:album:'+((i+1)%12),t('เกาะถัดไป','Next'),'next')}</div>
 <div class="postcards">${Array.from({length:15},(_,idx)=>{
  const a=i*15+idx,s=stage(a)
  return html`<button data-do="${p.stars[a]?'mail:'+a:unlocked(p,a)?'go:brief:campaign:'+a+':0':'locked:'+a+':0'}" class="sheet postcard ${p.stars[a]?'':'sealed'}">
  <div class="row"><b>${stampLevel(i,idx)} ${tr(s.name)}</b> ${icon(p.stars[a]?'post':'lock')}</div>
  <p>${p.stars[a]?tr(POSTCARDS[a].after):t('จดหมายจาก','A letter from ')+tr(POSTCARDS[a].from)}</p></button>`
 }).join('')}</div></div>`,{theme:i,back:'go:map:'+i,active:'map'})
})
on('mail',n=>dialog(tr(stage(+n).name),story(+n)+story(+n,true)+button('go:brief:campaign:'+n+':0',t('เล่นด่านนี้อีกครั้ง','Play again'),'gold','replay')))
const modeColors={tower:2,raid:8,daily:0,weekly:3,event:1,arena:10}
const info=m=>({
 tower:['tower',t('ผ่านแต่ละชั้นเพื่อเก็บด้ายทอง','Climb the tower to earn gold thread.')],
 raid:['swords',t('สู้กับบอส 18 ตัวเพื่อเก็บขนนก','Defeat 18 bosses to earn plumes.')],
 daily:['kub',t('ด่านใหม่ทุกวันจากข้อมูล KUB','A new stage each day using KUB block data.')],
 weekly:['time',t('เปลี่ยนบอสและศัตรูทุกวันจันทร์','New enemies and a new boss every Monday.')],
 event:['gift',t('เปลี่ยนเทศกาลทุก 3 วัน','A new festival every three days.')],
 arena:['trophy',t('แข่งกับทีมของผู้เล่นคนอื่น','Battle teams set by other players.')]
})[m]
view('modes',()=>{
 const p=S.p,cal=nowCalendar()
 page(t('โหมดอื่น','Modes'),html`<div class="content stack">
 <div class="mode-grid">${['daily','arena','event','tower','raid','weekly'].map(m=>{
 const arrived=p.eventBest[m]?.variant===cal.variants[m]
 const sub=m==='event'?tr(cal.event.name):m==='tower'?t('ชั้น ','Floor ')+p.floor:m==='raid'?Object.keys(p.raid).length+'/18':m==='arena'?p.season:arrived&&p.eventBest[m]?fmt(p.eventBest[m].score):m==='daily'&&cal.anchor?'#'+cal.anchor.number:t('พร้อมเล่น','Ready')
 return html`<button class="mode-tile" data-do="${m==='raid'?'go:raids':m==='arena'?'go:arena':'go:brief:'+m+':0:0'}">
 <img loading="lazy" src="/art/isle${m==='event'?Math.floor(cal.event.id/15):modeColors[m]}.webp" alt="">
 <div class="row"><span>${icon(info(m)[0])}</span>${badge(m==='arena'?'swords':'flag',sub)}</div><div><h2>${tr(modes[m])}</h2><p>${m==='daily'&&!cal.anchor?t('ยังไม่มีข้อมูล KUB ใช้วันที่สร้างด่านแทน','No KUB data yet. Today’s date sets the stage.'):info(m)[1]}</p></div>
 </button>`}).join('')}</div></div>`,{theme:10,active:'modes'})
})
view('daily',()=>go('brief','daily',0,0))
view('raids',()=>{
 S.duoTrip=null
 const p=S.p
 page(t('บุกบอส','Boss raids'),html`<div class="content stack">
 <div class="route-lead"><div><small>${Object.keys(p.raid).length}/18</small><h2>${t('ปราบบอสและส่งจดหมายให้ครบ','Defeat the boss and deliver all letters')}</h2></div>${icon('plume')}</div>
 <button type="button" class="duo-intro" data-do="go:duo">${icon('helper')}<span><b>${t('บุกบอสเป็นคู่','Duo raids')}</b><small>${t('จับคู่กับเพื่อนหรือบอตเพื่อสะสมโปสการ์ด 9 ใบ','Team up with a friend or a bot to collect 9 postcards.')}</small></span>${icon('next')}</button>
 <div class="raid-grid">${BOSSES.map((b,i)=>html`<button class="sheet raid-item" data-do="go:brief:raid:${i}:0">
 ${enemyBadge(i,true)}<div><b>${tr(b.name)}</b><small>${tr(b.stance)}</small><span>${p.raid[i]?icon('trophy')+fmt(p.raid[i]):icon('flag')+'Lv.'+routeFor({mode:'raid',id:i,tier:0},p,nowCalendar()).level}</span></div></button>`).join('')}</div>
 </div>`,{theme:8,back:'go:modes',active:'modes'})
})
function makeReq(mode,id,tier){
 const p=S.p
 const helper=mode==='campaign'&&p.helper&&S.links.find(c=>c.id===p.helper)
 return {mode,id:Number(id),tier:Number(tier),seq:p.seq,ids:[...p.team],practice:mode==='campaign'&&S.prefs.practice,helper:helper?helper.id:''}
}
const modeBack=(mode,id,tier)=>mode==='campaign'?'go:map:'+Math.floor(id/15)+':'+tier:mode==='raid'?(S.duoTrip?.raid===id?'go:duo:'+S.duoTrip.partner+':'+Math.floor(id/2):'go:raids'):mode==='arena'?'go:arena':'go:modes'
function goals(s){
 const n=[75,88,97][s.tier]
 const stamps=s.postmark?t(' และเก็บให้ครบ '+s.postmark.order.length+' ตรา',' and collect '+s.postmark.order.length+(s.postmark.order.length===1?' stamp':' stamps')):''
 return [
   t('ส่งจดหมายให้ครบ ','Deliver ')+s.target+t(' ฉบับ',' letters')+(s.boss!==null?t(' ปราบบอส',' and defeat the boss'):'')+(!s.postmark?.bonus?stamps:''),
   t('ชนะภายใน ','Finish within ')+s.par+t(' วิ','s'),
   t('ฐานเหลือพลังชีวิตอย่างน้อย ','Keep base HP at or above ')+n+'%'+(s.postmark?.bonus?stamps:'')
 ]
}
const waveNames=s=>[...new Set(s.threats)].map(n=>ENEMIES[n])
function challenges(s,cal){
 const block=s.mode==='daily'&&cal.anchor?html`<button data-do="about" class="kub-pill">${icon('kub')}KUB Testnet #${cal.anchor.number} ${icon('info')}</button>`:''
 if(!s.reference)return ''
 const r=s.reference
 return html`<div class="director-card">${block}
 <div class="row"><b>${t('AI ปรับความยาก','AI difficulty test')}</b>${button('director',t('ดูผลทดสอบ','Details'),'trim','info')}</div>
 <p class="small">${t('ใช้เลเวลของทีมคุณ ทุกทีมเริ่มด้วยพลังชีวิตฐานเท่ากัน','Use your own team. Everyone starts with the same base HP.')}</p>
 <p class="small"><b>${t('ทีมทดสอบ','Test team')} Lv.${s.level}</b> ${r.timed.win?t('ใช้สกิลชนะใน ','Won with skills in ')+(r.timed.ticks/HZ).toFixed(1)+t(' วิ','s'):t('ใช้สกิลแล้วแพ้','Lost with skills')} ${r.idle.win?t('เปิดออโต้ชนะ','Won on Auto'):t('เปิดออโต้แพ้','Lost on Auto')}</p></div>`
}
function trailOfDay(s,cal){
 const a=cal.anchor,path=s.mode==='daily'&&traceDay(a)
 if(!path)return html`<p class="muted small">${t('รหัสสร้างด่าน','Stage seed')} ${s.directorSeed}</p>`
 const same=path.raw===a.seed&&cal.variants.daily===path.variant&&path.seed===s.directorSeed
 return html`<section class="seed-trace">
 <div class="row"><b>${icon('kub')} <a href="https://testnet.kubscan.com/block/${Number(a.number)}" target="_blank" rel="noopener">#${Number(a.number)} ↗</a></b>
 <span class="${same?'proof-ok':'hot'}">${same?t('✓ รหัสตรงกัน','✓ Seeds match'):t('รหัสไม่ตรงกัน','Seeds differ')}</span></div>
 <p>${t('8 หลักแรกของแฮช','First 8 hex digits')} <b>${path.prefix}</b> → ${path.raw}</p>
 <p>${t('เลขตั้งต้น','Block seed')} ${path.raw} → ${t('รหัสสร้างด่าน','Stage seed')} <b>${s.directorSeed}</b></p>
 ${seedNote(path)}
 </section>`
}
on('director',()=>{
 const {s,cal}=S.brief
 dialog(t('ผลทดสอบความยาก','Difficulty tests'),html`<div class="director-flex"><section class="stack"><p>${t('AI ลองเล่นทั้งแบบกดสกิลและแบบอัตโนมัติเพื่อปรับความยาก ทุกคนที่เลือกระดับเดียวกันจะเจอศัตรูชุดเดียวกัน','The AI tests Auto with and without skills to set the difficulty. Everyone on the same difficulty faces the same enemies.')}</p>
 ${trailOfDay(s,cal)}</section><section class="stack">
 <p class="muted small">${t('ทีมทดสอบ','Test team')} Lv.${s.level}</p>
 ${s.trials.map((r,i)=>html`<div class="sheet stack"><b>${t('รอบ ','Trial ')}${i+1} ×${r.pressure}</b>${[r.timed,r.idle].map((o,n)=>html`<div class="row"><span>${n?t('ออโต้','Auto'):t('กดสกิล','With skills')}</span>${badge(o.win?'check':'close',o.win?t('ชนะ','Won'):t('แพ้','Lost'))} <small>${(o.ticks/HZ).toFixed(1)}${t(' วิ','s')} ${o.delivered}/${s.target}</small></div>`).join('')}</div>`).join('')}
 </section></div>${button('close',t('กลับ','Back'),'gold','check')}`,'wide director-detail')
})
on('letter-goals',()=>{
 const s=S.brief?.s
 if(S.view!=='brief'||s?.mode!=='campaign')return
 dialog(labelOf(s),html`${story(s.id)}
 <div class="sheet goals">${goals(s).map(d=>html`<div>${icon('star')}${d}</div>`).join('')}</div>
 ${button('close',t('กลับไปเตรียมทีม','Back to team'),'gold','check')}`)
})
view('brief',(mode='campaign',nid=0,nt=0)=>{
 const id=Number(nid),tier=Number(nt)
 const p=S.p,cal=nowCalendar(),req=makeReq(mode,id,tier)
 const s=routeFor(req,p,cal)
 const storyMode=mode==='campaign',who=storyMode?S.links.find(c=>c.id===req.helper):null
 const units=lineup(p),roles=new Set(units.map(x=>x.role))
 const score=p.stars[tier*180+id]||0
 S.brief={s,req,cal};S.matchReturn=[mode,id,tier]
 const b=s.boss!==null?BOSSES[s.boss]:null
 const returnTo=modeBack(mode,id,tier)
 const heroImg=html`<div class="brief-banner"><img src="/art/isle${s.island}.webp" alt="">
 <div class="row">${badge('map',tr(ISLANDS[s.island].name))}${badge('time',s.limit+t(' วิ','s'))}</div>
 <div><h2>${esc(tr(s.name))}</h2>${storyMode?html`<button class="route-envelope" type="button" data-do="letter-goals" aria-haspopup="dialog">${stars(score)} ${icon('post')}${t('วิธีเก็บดาว','Star goals')}</button>`:html`<strong>${tr(modes[mode])}</strong>`}</div>
 ${b?enemyBadge(b.id,true,'solo-boss'):''}</div>`
 const main=html`<div class="brief-main stack">
 ${heroImg}${tabs(tier,'go:brief:'+mode+':'+id+':',n=>!storyMode||unlocked(p,id,n))}
 <div class="sheet stack">
 <div class="row"><h3>${tr(s.ruleName)}</h3>${badge('flag',t('แนะนำ ','Suggested ')+'Lv.'+s.level)}</div>
 <p>${esc(tr(stageDescription(s)))}</p>
 ${s.postmark?html`<section class="flight-order"><h3>${icon('post')} ${s.postmark.bonus?t('เก็บตราให้ครบเพื่อรับดาวดวงที่ 3','Collect stamps for the third star'):t('เก็บตราตามลำดับ','Collect stamps in order')}</h3>
 <p>${req.practice?t('เมื่อมีสัญญาณเตือน กดสกิลที่แสดงเพื่อเก็บตราได้เลย','Tap the skill shown as soon as the warning appears.'):t('รอแถบเตือนเปลี่ยนเป็นสีเขียว แล้วกดสกิลที่แสดงเพื่อเก็บตรา','Wait for the warning bar to turn green, then tap the skill shown.')}</p>
 <div class="stamp-pairs">${s.postmark.order.map((code,i)=>html`<span>${icon(['shield','gust','heal','send'][code-7])}${skillName(code)}<small>${tr(ROLES[s.counters[i]].name)}</small></span>`).join(icon('next'))}</div>
 ${s.postmark.lesson&&s.tier===0&&[2,3,4,9].includes(s.id)?html`<b class="small">${t('เปิดออโต้ให้เกมส่งตัวละครลงสนาม แล้วกดสกิลเองเมื่อปุ่มสว่าง','Auto deploys couriers. You still need to tap skills when they glow.')}</b>`:''}
 <small class="ink-risk">${t('ถ้าป้องกันการโจมตีครั้งแรกไม่ทัน ฐานจะเสียพลังชีวิตราว ','Miss the first warning and your base loses about ')}${Math.round(warningFraction(s)*100)}%${t(' ของพลังชีวิตเต็ม',' of its HP.')}</small>
 <small>${t('ถ้ามีตัวละครสายที่ระบุอยู่ในสนามตอนเก็บตรา ทั้งทีมจะวิ่งเร็วขึ้น 3 วิ','Collect a stamp with the listed role on the field to speed up your team for 3s.')}</small></section>`:''}
 <div class="enemy-line">${b?html`<button data-do="threat:boss:${b.id}">${enemyBadge(b.id,true)}${icon('crown')}</button>`:''}${waveNames(s).map(u=>html`<button data-do="threat:enemy:${u.id}" title="${tr(u.name)}">${enemyBadge(u.id)}</button>`).join('')}
 ${button('waves',t('ดูศัตรู','Waves'),'trim','time')}</div>
 <p class="advice">${icon('sparkle')} ${esc(tr(stageHint(s)))}</p>
 ${b&&s.bossWard?html`<p class="small">${t('แก้ทางบอสด้วย','Counter with')} ${skillName(b.reply)} ${t('บอสคลั่งเมื่อผ่านไป ','Boss enrages after ')}${s.rage}s</p>`:''}
 <div class="counter-tags">${s.counters.map(r=>badge(r,tr(ROLES[r].name)+(roles.has(r)?' ✓':''),roles.has(r)?'included':'needed')).join('')}</div>
 </div>${!storyMode?challenges(s,cal):''}</div>`
 const detail=html`<div class="stack brief-detail"><div class="sheet stack">
 ${studioLine(units,'edit-team')}${storyMode?html`<button class="helper-pick" data-do="go:friends">${who?faceOf(who.hero):icon('helper')}${who?t('ยืม ','Assist from ')+tr(who.hero.name):t('ยืมตัวละครจากเพื่อน','Borrow a courier')} ${icon('next')}</button>`:''}</div>
 <div class="sheet goals">${goals(s).map(d=>html`<div>${icon('star')}${d}</div>`).join('')}</div>
 ${storyMode?story(s.id):''}
 ${req.practice?badge('heart',t('โหมดช่วยเล่น ได้รางวัลครบ','Easy mode, full rewards')):''}</div>`
 present('page brief-page',html`<img class="page-scene" src="/art/isle${s.island}.webp" alt="">
 ${header(storyMode?t('ด่าน ','Stage ')+(s.island+1)+'–'+(s.index+1):tr(modes[mode]),returnTo,round('brief-settings',t('ตั้งค่าด่าน','Easy mode'),'gear'))}
 <div class="paper-body scroll" id="page-body"><div class="content brief-grid">${main}${detail}</div></div>
 <div class="action-dock">${button('edit-team',t('จัดทีม','Team'),'','team')}${button('launch:'+mode+':'+id+':'+tier,t('เริ่มด่าน','Start stage'),'gold punch','play')}</div>`)
 if(S.leaveShow&&mode==='daily')handlers.get('show-daily')?.()
 sound.music('home')
})
on('brief-settings',()=>{
 dialog(t('โหมดช่วยเล่น','Easy mode'),html`<p>${t('ใช้ได้เฉพาะด่านเนื้อเรื่อง กดสกิลเก็บตราได้ทันทีที่มีสัญญาณเตือน พลังงานฟื้นเร็วขึ้นและโดนโจมตีเบาลง ถ้าทีมเก่งกว่าด่านมาก เกมจะช่วยน้อยลง ยังได้รางวัลครบ','Story stages only. Get full rewards and collect stamps as soon as warnings appear. Energy recharges faster and you take less damage. These boosts shrink if your team is far above the suggested level.')}</p>
 ${button('relax',S.prefs.practice?t('ปิดโหมดช่วยเล่น','Turn off Easy mode'):t('เปิดโหมดช่วยเล่น','Turn on Easy mode'),'gold','heart')}
 ${button('settings',t('ตั้งค่าเพิ่มเติม','More settings'),'','gear')}`)
})
on('relax',()=>{S.prefs.practice=!S.prefs.practice;save('settings',S.prefs);refresh()})
on('edit-team',()=>{S.swap=null;S.filter='all';go('team')})
on('threat',(kind,id)=>{
 const boss=kind==='boss',u=(boss?BOSSES:ENEMIES)[+id]
 if(boss)sound.voice('boss-'+id,{force:true})
 dialog(tr(u.name),html`<div class="center">${enemyBadge(+id,boss,'large-ink')}</div>
 <p>${tr(u.desc)}</p>${boss?html`<p><b>${tr(u.stance)}</b> ${tr(u.warning)}</p>`:''}
 <div class="row"><b>${t('รับมือด้วย','Counter with')}</b>${unitLabel({role:u.counter})}</div>
 <p class="muted">${tr(ROLES[u.counter].desc)}</p>
 ${button('close',t('เข้าใจแล้ว','Got it'),'gold','check')}`)
})
on('waves',()=>{
 const s=S.brief.s
 dialog(t('ศัตรูที่กำลังจะมา','Incoming waves'),html`<p class="muted">${t('ช่องที่มี ? เกมจะเลือกศัตรูตามวิธีเล่นของคุณ','Enemies marked ? change based on how you play.')}</p>
 ${s.waves.map(w=>html`<div class="row"><b>${(w.at/HZ).toFixed(1)}s</b><div class="enemy-line">${w.spawns.map(k=>k.adapt?badge('sparkle','?'):html`<span class="wave-ink">${enemyBadge(k.id,k.boss)}${k.elite?icon('star'):''}</span>`).join('')}</div></div>`).join('')}
 ${button('close',t('กลับ','Back'),'gold','check')}`)
})
export function launch(mode='campaign',raw=0,nt=0,tutorial=''){
 const req=makeReq(mode,+raw,+nt)
 const helper=req.helper?S.links.find(c=>c.id===req.helper)?.hero:null
 if(helper)remember(helper)
 const config=configFor(S.p,req,nowCalendar(),helper)
 const basic=config.team[0].id===0&&config.team[1].id===1
 const learn=req.mode==='campaign'&&req.id===0&&req.tier===0&&!S.judge&&!S.p.totals.tries
 S.matchReturn=[mode,+raw,+nt]
 go('flight',{config,req,spotlight:!!(S.leaveShow&&tutorial==='spotlight'&&req.mode==='campaign'&&req.id===179),tutorial:(learn||tutorial==='learn')&&basic,forge:tutorial==='forge'||learn&&!basic})
}
on('launch',launch)
on('settling',summary=>{
 handlers.get('warmPack')?.()
 const {g,args,res}=summary
 const packet={inputs:g.inputs,digest:res.digest}
 const cmd=g.enemy?{...packet,type:'ranked',pid:args.pid}:{...packet,type:'battle',req:args.req}
 const re={config:args.config,inputs:g.inputs,result:res}
 if(S.judge)S.demoSaved=re
 else{save('lastReplay',re);S.latest=re}
 const finishing=args.casual?Promise.resolve({grants:{},training:true}):transact(cmd)
 finishing.then(info=>{
  summary.info=info
  if(info.settled){
    summary.queued=true
    info.settled.then(accepted=>{
      if(summary.info!==info)return
      summary.queued=false
      if(!accepted)summary.fail='conflict'
      if(S.view==='result'&&S.args[0]===summary)renderAward(summary)
    })
  }
  if(S.view==='result'&&S.args[0]===summary)renderAward(summary)
 }).catch(e=>{
   summary.fail=e.message
   if(S.view==='result'&&S.args[0]===summary)renderAward(summary)
 })
})
function renderAward(summary){
 const el=$('receipt-summary')
 if(!el)return
 const {info,fail,g}=summary
 let msg
 if(fail)msg=html`<p class="small hot">${fail==='offline'?t('ยังตรวจผลไม่ได้ ลองเชื่อมต่อแล้วส่งอีกครั้ง','Couldn’t check your result. Reconnect and try again.'):t('ข้อมูลเกมเปลี่ยนไป ยังรับรางวัลรอบนี้ไม่ได้','Your save changed. Rewards haven’t been added.')}</p>${button('resubmit',t('ส่งผลอีกครั้ง','Resend result'),'trim','replay')}`
 else if(!info)msg=html`<div class="center small"><i class="spinner"></i>${t('กำลังตรวจผล','Checking replay')}</div>`
 else if(info.training)msg=t('รอบซ้อม ไม่คิดอันดับ','Unrated practice')
 else msg=html`
 ${Object.keys(info.grants||{}).length?html`<div class="reward-line">${coins(info.grants,true)}</div>`:''}
 ${info.direct?html`<div class="row direct-reward">${avatar(ROSTER[info.direct.id])}<b>${tr(ROSTER[info.direct.id].name)} ${info.direct.owned?t('ซ้ำ ได้ของรางวัลแทน','Duplicate rewards'):t('ปลดล็อกแล้ว','Unlocked')}</b></div>`:''}
 ${info.seal?button('passport:'+info.seal.id,(info.seal.letter?t('จดหมายจาก','Captain ')+esc(tr(g.team[0].name)):t('ตราใหม่','New stamp'))+ ' '+info.seal.covered+'/12','seal-award',info.seal.letter?'post':'stamp'):''}
 ${info.direct?.bonus?html`<div class="reward-line">${coins(info.direct.bonus,true)}</div>`:''}
 ${g.enemy?html`<p>${info.first?t('คะแนนประลอง ','Rating ')+info.score+' ('+(info.delta>0?'+':'')+info.delta+')':t('แข่งซ้ำ ไม่คิดอันดับ','Unrated rematch')}</p>`:''}
 ${info.pid?button('go:proof:'+info.pid,t('ดูใบรับรองผล','View match record'),'frost full','kub'):''}
 ${summary.queued?html`<small class="muted">${t('รอเกมยืนยันผล','Waiting for the server to check your result')}</small>`:info.settled?html`<small class="muted">${t('ตรวจผลและบันทึกแล้ว','Result verified and saved')}</small>`:''}`
 el.innerHTML=msg
}
on('resubmit',()=>{
 const data=S.args[0];if(!data?.fail)return
 data.fail=null;renderAward(data);handlers.get('settling')(data)
})
view('result',data=>{
 const {g,res:r,tip,args}=data,s=g.stage,win=r.outcome==='win',storyMode=s.mode==='campaign'
 const resume=args.forge&&!S.judge&&storyMode&&s.id===0&&s.tier===0&&S.p.unlocked[0]>1
 const nextId=resume?S.p.unlocked[0]:s.id+1
 const next=storyMode&&win&&s.id<179&&unlocked(S.p,nextId,s.tier)
 const isForge=win&&typeof g.team[0].id==='string'&&S.p.team[0]===g.team[0].id
 const home=modeBack(s.mode,args.req?.id??s.id,s.tier)
 const advance=next?button('go:brief:campaign:'+nextId+':'+s.tier,resume?t('กลับไปด่าน ','Resume ')+(1+Math.floor(nextId/15))+'–'+(nextId%15+1):t('ด่านถัดไป','Next stage'),'gold punch grow','next'):s.mode==='tower'&&win?button('go:brief:tower:0:'+s.tier,t('ขึ้นชั้นต่อไป','Next floor'),'gold punch grow','tower'):g.enemy?button('go:arena',t('ประลอง','Arena'),'gold punch grow','swords'):button(win?home:'again',win?(storyMode?t('กลับแผนที่','World map'):s.mode==='raid'?(home.startsWith('go:duo:')?t('ดูคะแนนคู่','Duo scores'):t('เลือกบอส','Choose boss')):t('โหมดอื่น','Modes')):t('ลองใหม่','Retry'),'gold punch grow',win?'compass':'replay')
 const endName=g.enemy?(win?t('ชนะการประลอง!','You won!'):t('แพ้การประลอง','You lost')):win?t('ส่งถึงมือแล้ว!','Delivered!'):r.reason==='clock'?t('หมดเวลา','Time’s up'):t('รอบนี้แพ้ ลองอีกทีนะ','Stage failed')
 const missed=g.enemy?[]:r.goals.map((ok,i)=>ok?null:goals(s)[i]).filter(Boolean)
 present('result-view '+(win?'win':'loss'),html`<img src="/art/isle${s.island}.webp" class="end-plate" alt="">
 <div class="end-wrap scroll"><div class="end-content">
 <div class="podium"><small>${esc(labelOf(s))}</small>
 <h1 class="win-title">${endName}</h1>${g.enemy?html`<div class="duel-line">${t('เรา','Us')} ${r.delivered} ${icon('post')} ${r.rivalDelivered} ${t('คู่แข่ง','Rival')}</div>`:stars(r.stars)}
 <div class="winner-group">${[1,0,2].map(i=>unitCanvas(g.team[i],'champion',win?'victory':'idle')).join('')}</div>
 </div><article class="panel award-sheet stack">
 <div class="flight-stats">${badge('time',(r.ticks/HZ).toFixed(1)+t(' วิ','s'))}${badge('post',r.delivered+'/'+g.target,'',t('ส่งจดหมายแล้ว ','Delivered ')+r.delivered+t(' จาก ',' of ')+g.target+t(' ฉบับ',' letters'))}${badge('shield',r.perfect,'',t('สะท้อนสำเร็จ ','Perfect parries ')+r.perfect+t(' ครั้ง',''))}<button data-do="score" class="score-breakdown" aria-label="${t('วิธีคิดคะแนน','Score details')} ${fmt(r.score)}">${badge('trophy',fmt(r.score)+' ›')}</button></div>
 ${g.enemy?html`<div class="time-contest"><b>${t('เวลาคุมสะพาน','Bridge control')}</b><strong>${(r.held/HZ).toFixed(2)} / ${(r.rivalHeld/HZ).toFixed(2)} ${t('วิ','s')}</strong></div><div class="versus-track"><i style="width:${Math.min(100,100*r.held/r.ticks)}%"></i><i style="width:${Math.min(100,100*r.rivalHeld/r.ticks)}%"></i></div>`:''}
 <section id="receipt-summary" class="mid"></section>
 ${S.prefs.hints||!win?html`<p class="post-coach">${icon('sparkle')} ${esc(tr(tip))}</p>`:''}
 <div class="row">${!win&&!g.enemy?button('edit-team',t('จัดทีม','Team'),'grow','team'):''}${advance}</div>
 ${!win&&!g.enemy?button('compare-run',t('ฝึกเล่นด่านนี้ด้วยแผนใหม่','Practice a new strategy'),'frost full','sparkle'):''}
 ${isForge?html`<div class="row creator-actions">${button('go:notary:'+g.team[0].id,S.judge?t('ตัวอย่างใบรับรอง','Sample certificate'):t('ขอใบรับรองผู้สร้าง','Creator certificate'),'sea grow','kub')}${!S.judge&&S.id&&S.p.team[0]===g.team[0].id?button('invite-leader',t('ให้เพื่อนยืม','Lend Captain'),'gold grow','share'):''}</div>`:''}
 ${!win&&s.mode==='raid'?button(home,home.startsWith('go:duo:')?t('กลับไปบุกบอสเป็นคู่','Back to duo raids'):t('เลือกบอสตัวอื่น','Choose another boss'),'trim full','swords'):''}
 ${win&&storyMode?story(s.id,true,true):''}
 ${missed.length?html`<p class="small muted">${t('เป้าหมายที่ยังขาด','Goals remaining')} ${missed.join(' / ')}</p>`:''}
 <div class="row award-actions">${button('go:home',t('ฐาน','Home'),'trim','home','data-back')}${!g.enemy&&win&&s.mode!=='tower'?button('again',t('เล่นอีกครั้ง','Retry'),'trim','replay'):''}
 ${button('watch:last',t('ดูรีเพลย์','Replay'),'trim','play')}${button('stats',t('สถิติ','Stats'),'trim','info')}</div>
 </article></div></div>`)
 // Swallow the tail of a rapid deployment gesture as the result sheet enters.
 // This is bound to this panel so retry/back cannot disable the next screen.
 const panel=root.querySelector('.end-wrap')
 panel.inert=true
 setTimeout(()=>{panel.inert=false},win?350:285)
 motion();sound.music('home');renderAward(data)
})
on('compare-run',async()=>{
 const data=S.args[0]
 const {practice}=await import('./lessons.js')
 practice(data)
})
on('again',()=>{
 const data=S.args[0],req=data.args.req
 if(req)launch(req.mode,req.id,req.tier,data.args.spotlight?'spotlight':'')
})
on('score',()=>{
 const {g}=S.args[0],{parts,score}=scoreDetails(g)
 const labels={
  victory:t('ชนะ','Victory'),time:t('เวลาที่เหลือ (วินาทีเต็ม) × 5','Whole seconds left × 5'),home:t('สัดส่วนพลังชีวิตฐานที่เหลือ × 370','Remaining base HP ratio × 370'),
  parries:t('จำนวนครั้งที่สะท้อน × 135','Parries × 135'),foes:t('จำนวนศัตรูที่ปราบ × 16','Enemies defeated × 16'),mail:t('จดหมายที่ส่งถึง × 180','Letters delivered × 180'),
  combo:t('สะท้อนต่อเนื่องสูงสุด × 25','Best streak × 25'),raid:t('ความเสียหาย × 0.22','Damage × 0.22'),
  mastery:t('ดาวดวงที่ 2 และ 3 ดวงละ 600','Extra stars × 600')
 }
 dialog(t('วิธีคิดคะแนน','Score breakdown'),html`<div class="sheet stack">
 ${Object.entries(parts).filter(([k])=>k==='raid'?g.stage.mode==='raid':k!=='mastery'||g.stage.postmark).map(([k,v])=>html`<div class="row"><b>${labels[k]}</b> <span>${fmt(v)}</span></div>`).join('')}
 ${line()}<h3 class="row">${t('รวม','Total')}<b>${fmt(score)}</b></h3></div>
 <p class="small">${g.enemy?t('ทีมที่ส่งจดหมายได้มากกว่าชนะ ถ้าส่งได้เท่ากัน ทีมที่คุมสะพานนานกว่าชนะ ถ้ายังเสมอ ฝ่ายป้องกันชนะ','Most letters delivered wins. If tied, whoever held the bridge longer wins. If still tied, the defender wins.'):g.stage.postmark?.bonus?t('สะท้อนการโจมตีและปราบศัตรูเพื่อเพิ่มคะแนน ถ้าอยากได้ 3 ดาว ต้องชนะให้ทันเวลา รักษาพลังชีวิตฐานและเก็บตราให้ครบ','Defeat enemies and parry attacks to score points. For three stars, win within the time goal, keep enough base HP and collect the required stamps.'):t('สะท้อนการโจมตีและปราบศัตรูเพื่อเพิ่มคะแนน จำนวนดาวขึ้นอยู่กับผลแพ้ชนะ เวลา และพลังชีวิตที่เหลือของฐาน','Defeat enemies and parry attacks to score points. Stars depend on winning, time and remaining base HP.')}</p>
 ${button('close',t('กลับ','Back'),'gold','check')}`)
})
on('stats',()=>{
 const {g,res:r}=S.args[0],x=r.stats
 dialog(t('สถิติรอบนี้','Battle log'),html`<div class="sheet stack">${[
 ...(g.lastCarrier?[[t('คนส่งจดหมายฉบับสุดท้าย','Final courier'),esc(tr(g.lastCarrier.name))]]:[]),
 ...(g.stage.postmark?[[t('ตราผ่านทาง','Route stamps'),g.stamps+'/'+g.stage.postmark.order.length]]:[]),
 [t('คำสั่งที่บันทึก','Actions recorded'),g.inputs.length],[t('ตัวละครในสนามมากที่สุด','Most units on the field'),x.peak],[t('จำนวนครั้งที่ส่งตัวละคร','Couriers deployed'),x.deploys],[t('ศัตรูที่ปราบได้','Knockouts'),x.kills],[t('พลังงานที่ใช้','Energy spent'),x.energySpent],[t('ความเสียหายที่ทำ','Damage dealt'),x.damage],[t('ความเสียหายที่ฐานได้รับ','Damage to base'),x.baseDamage],[t('จากศัตรูที่บินได้','From flying enemies'),x.air],[t('จากท่าที่มีสัญญาณเตือน','From missed warnings'),x.warningHits],[t('ฟื้นฟู','Healing'),x.healing],[t('สะท้อนสำเร็จ','Perfect timing'),x.perfect],[t('พลาดจังหวะ','Missed warnings'),x.missed],[t('คุมสะพาน','Bridge held'),(g.held/HZ).toFixed(1)+t(' วิ','s')],[t('เลขตั้งต้น','Seed'),g.seed],[t('รหัสรีเพลย์','Replay ID'),r.digest]
 ].map(([k,n])=>html`<div class="row"><b>${k}</b> <span>${n}</span></div>`).join('')}</div>${g.mailLog.length?html`<h3>${t('เวลาส่งจดหมายแต่ละฉบับ','Delivery log')}</h3><div class="sheet stack">${g.mailLog.map(e=>html`<div class="row"><b>${(e.tick/HZ).toFixed(1)}${t(' วิ','s')} ${esc(tr(e.carrier.name))}</b> <span>+${e.count}</span></div>`).join('')}</div>`:''}${button('score',t('วิธีคิดคะแนน','Score breakdown')+' '+fmt(r.score),'sea','trophy')}${button('watch:last',t('ดูรีเพลย์','Watch replay'),'gold','play')}`)
})
let backAfterWatch=null
on('watch',async (pid,verified)=>{
 const watch=pid==='signed'?verified:pid==='last'?(S.judge?S.demoSaved:S.latest||local('lastReplay',null)):pid==='sample'?(await fetch('/data/sample.json').then(r=>r.json())).match:(await request({op:'proof',pid})).match
 if(!watch?.config)throw Error('proof')
 const test=result(replay(watch.config,watch.inputs))
 if(test.digest!==watch.result.digest)throw Error('proof')
 backAfterWatch=[S.view,...S.args]
 watch.config.team.forEach(remember);watch.config.defense?.forEach(remember);if(watch.config.helper)remember(watch.config.helper)
 go('flight',{config:watch.config,watch})
})
on('replay-back',()=>{const route=backAfterWatch||['home'];backAfterWatch=null;go(...route)})

