import {S,$,root,html,esc,t,tr,on,view,go,refresh,present,execute,icon,sound,button,round,dialog,line,toast,avatar,close,coins,badge,stars,fmt,idOf,afterPaint,local,save,handlers,oops,popup} from './ui.js'
import {bar,header,nav,page,unitCanvas,motion,unitLabel,skillName,enemyBadge,faceOf,stampLevel,remember} from './shell.js'
import {lineup,ROSTER,fromBook,teamPower} from './roster.js'
import {ISLANDS,stage,ENEMIES,BOSSES} from './stages.js'
import {TIERS,modes,routeFor,themes,dayString,challenge} from './events.js'
import {starsOf,configFor,settle} from './progress.js'
import {ROLES,TALENTS,HZ,replay,result,scoreDetails,warningFraction} from './battle.js'
import {studioLine} from './teams.js'
import {request,transact,nowCalendar,loadFriends,connected} from './net.js'
import {POSTCARDS} from './postcards.js'
import {seedNote} from './seed-note.js'
import {traceDay} from './director.js'
const labelOf=s=>s.mode==='campaign'?s.island+1+'–'+(s.index+1)+' · '+tr(s.name):tr(modes[s.mode])+' · '+tr(s.name)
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
 return html`<button style="left:${x}%;top:${y}%" class="map-stop ${ok?star?'cleared':'open':'locked'} ${boss?'chief':''} ${next===i?'destination':''}" data-do="${ok?'go:brief:campaign:'+i+':'+tier:'locked:'+i+':'+tier}" title="${esc(labelOf(s))}" aria-label="${esc(labelOf(s))} · ${star}/3">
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
 ${header(t('แผนที่','Route map'),'go:home',button('go:album:'+island,t('โปสการ์ด','Postcards'),'trim','post'))}
 <section class="route-shell"><div class="island-head">
 ${round('go:map:'+((island+11)%12)+':'+tier,t('เกาะก่อน','Previous island'),'next','reverse')}
 <button data-do="islands" class="island-title"><b>${island+1} · ${tr(info.name)}</b> <small>${icon('star')}${starsOf(p,island,tier)}/45 ${icon('menu')}</small></button>
 ${round('go:map:'+((island+1)%12)+':'+tier,t('เกาะถัดไป','Next island'),'next')}
 </div>${tabs(tier,'go:map:'+island+':')}
 <div class="map-path">${trailMarkup(island,tier,true,next)}${trailMarkup(island,tier,false,next)}</div>
 <div class="map-footer"><button data-do="islands">${icon('map')} ${t('เลือกเกาะ','Islands')} ${island+1}/12</button>
 ${button('go:brief:campaign:'+next+':'+tier,t('ไปด่าน ','Flight ')+(Math.floor(next/15)+1)+'–'+(next%15+1),'gold trim','send',unlocked(p,next,tier)?'':'disabled')}</div>
 </section>${nav('map')}`)
 sound.music('home')
})
on('locked',(id,tt)=>{
 const n=+id,tier=+tt
 const prev=tier>0&&!S.p.stars[(tier-1)*180+n]
 toast(prev?t('ผ่านด่านนี้ที่ระดับ ','Clear this route on ')+tr(TIERS[tier-1]):t('ผ่านด่านก่อนหน้าเพื่อเปิดเส้นทาง','Clear the previous stop to unlock.'))
})
on('islands',()=>{
 const tier=S.mapTier
 dialog(t('หมู่เกาะไปรษณีย์','Mail islands'),html`<div class="islands-grid">${ISLANDS.map((a,i)=>html`<button data-do="go:map:${i}:${tier}" class="island-card">
 <img loading="lazy" src="/art/isle${i}.webp" alt=""><span>${i+1} · ${tr(a.name)}</span><small>${icon(unlocked(S.p,i*15,tier)?'star':'lock')} ${starsOf(S.p,i,tier)}/45</small></button>`).join('')}</div>`,'wide')
})
const story=(id,after=false,delivered=false)=>{
 const entry=POSTCARDS[id]
 const ok=after&&(delivered||!!S.p.stars[id])
 if(delivered)return html`<article class="letter first-post"><div class="row"><b>${icon('post')}${tr(entry.from)}</b><small>${t('จดหมายผู้ฝาก','From the sender')}</small></div>
 <p>${tr(entry.before)}</p><p><b>${t('ตอบกลับ','Reply')}</b> ${tr(entry.after)}</p></article>`
 return html`<article class="letter"><div class="row"><b>${icon('post')}${tr(entry.from)}</b><small>${ok?t('จดหมายตอบกลับ','Reply'):t('ถึงหน่วยส่งสาร','To the couriers')}</small></div>
 <p>${tr(ok?entry.after:entry.before)}</p></article>`
}
view('album',(raw=0)=>{
 const i=+raw,p=S.p
 const count=Object.keys(p.stars).filter(v=>v<180).length
 page(t('โปสการ์ด','Postcards'),html`<div class="content stack">
 <div class="row">${round('go:album:'+((i+11)%12),t('เกาะก่อน','Previous'),'next','reverse')}
 <h2 class="island-label">${tr(ISLANDS[i].name)} · ${count}/180</h2>${round('go:album:'+((i+1)%12),t('เกาะถัดไป','Next'),'next')}</div>
 <div class="postcards">${Array.from({length:15},(_,idx)=>{
  const a=i*15+idx,s=stage(a)
  return html`<button data-do="${p.stars[a]?'mail:'+a:unlocked(p,a)?'go:brief:campaign:'+a+':0':'locked:'+a+':0'}" class="sheet postcard ${p.stars[a]?'':'sealed'}">
  <div class="row"><b>${stampLevel(i,idx)} ${tr(s.name)}</b> ${icon(p.stars[a]?'post':'lock')}</div>
  <p>${p.stars[a]?tr(POSTCARDS[a].after):t('ส่งจดหมายถึง ','A letter for ')+tr(POSTCARDS[a].from)}</p></button>`
 }).join('')}</div></div>`,{theme:i,back:'go:map:'+i,active:'map'})
})
on('mail',n=>dialog(tr(stage(+n).name),story(+n)+story(+n,true)+button('go:brief:campaign:'+n+':0',t('บินอีกครั้ง','Fly again'),'gold','replay')))
const modeColors={tower:2,raid:8,daily:0,weekly:3,event:1,arena:10}
const info=m=>({
 tower:['tower',t('ขึ้นต่อไม่มีที่สิ้นสุด หาด้ายทองเพิ่ม','Climb as far as you can. Find extra thread.')],
 raid:['swords',t('ล่าขนนกจากบอส 18 ตัว','Challenge 18 bosses for plumes.')],
 daily:['kub',t('โจทย์จากบล็อก KUB วันนี้','Today’s KUB block sets the route.')],
 weekly:['time',t('บอสและขบวนใหม่ทุกวันจันทร์','A fresh boss convoy every Monday.')],
 event:['gift',t('เปลี่ยนเทศกาลทุก 3 วัน','A new festival every three days.')],
 arena:['trophy',t('ประลองทีมที่ผู้เล่นคนอื่นจัดไว้','Challenge real players’ saved teams.')]
})[m]
view('modes',()=>{
 const p=S.p,cal=nowCalendar()
 page(t('ภารกิจพิเศษ','Special flights'),html`<div class="content stack">
 <div class="mode-grid">${['daily','arena','event','tower','raid','weekly'].map(m=>{
 const arrived=p.eventBest[m]?.variant===cal.variants[m]
 const sub=m==='event'?tr(cal.event.name):m==='tower'?t('ชั้น ','Floor ')+p.floor:m==='raid'?Object.keys(p.raid).length+'/18':m==='arena'?p.season:arrived&&p.eventBest[m]?fmt(p.eventBest[m].score):m==='daily'&&cal.anchor?'#'+cal.anchor.number:t('พร้อมออกบิน','Ready')
 return html`<button class="mode-tile" data-do="${m==='raid'?'go:raids':m==='arena'?'go:arena':'go:brief:'+m+':0:0'}">
 <img loading="lazy" src="/art/isle${m==='event'?Math.floor(cal.event.id/15):modeColors[m]}.webp" alt="">
 <div class="row"><span>${icon(info(m)[0])}</span>${badge(m==='arena'?'swords':'flag',sub)}</div><div><h2>${tr(modes[m])}</h2><p>${m==='daily'&&!cal.anchor?t('ยังไม่มีบล็อก ใช้วันที่จัดด่าน','No block yet. Using the date.'):info(m)[1]}</p></div>
 </button>`}).join('')}</div></div>`,{theme:10,active:'modes'})
})
view('daily',()=>go('brief','daily',0,0))
view('raids',()=>{
 S.duoTrip=null
 const p=S.p
 page(t('บอสเรด','Boss raids'),html`<div class="content stack">
 <div class="route-lead"><div><small>${Object.keys(p.raid).length}/18</small><h2>${t('หยุดบอสแล้วส่งจดหมายให้ครบ','Stop the boss and deliver the mail')}</h2></div>${icon('plume')}</div>
 <button type="button" class="duo-intro" data-do="go:duo">${icon('helper')}<span><b>${t('ล่าบอสคู่หู','Raid partners')}</b><small>${t('จับคู่เพื่อนหรือบอต เก็บโปสการ์ด 9 ใบ','Pair up with a friend or bot for 9 postcards')}</small></span>${icon('next')}</button>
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
 return [t('ส่งครบ ','Deliver ')+s.target+t(' ฉบับ',' letters')+(s.boss!==null?t(' และชนะบอส',' and stop the boss'):'')+(s.postmark&&!s.postmark.bonus?t(' เก็บตรา ',' · Route stamps ×')+s.postmark.order.length:''),t('จบใน ','Finish within ')+s.par+t(' วิ','s'),t('พลังฐานเหลืออย่างน้อย ','Home HP ≥ ')+n+'%'+(s.postmark?.bonus?t(' และเก็บตรา ',' · Route stamps ×')+s.postmark.order.length:'')]
}
const waveNames=s=>[...new Set(s.threats)].map(n=>ENEMIES[n])
function challenges(s,cal){
 const block=s.mode==='daily'&&cal.anchor?html`<button data-do="about" class="kub-pill">${icon('kub')}KUB Testnet · #${cal.anchor.number} ${icon('info')}</button>`:''
 if(!s.reference)return ''
 const r=s.reference
 return html`<div class="director-card">${block}
 <div class="row"><b>${t('ผู้กำกับด่าน AI','AI director')}</b>${button('director',t('ผลทดสอบ','Trials'),'trim','info')}</div>
 <p class="small">${t('ใช้ระดับทีมจริง · พลังฐานเท่ากันทุกคน','Your own levels · Same base HP for everyone')}</p>
 <p class="small"><b>${t('ทีมอ้างอิง','Reference squad')} Lv.${s.level}</b> · ${r.timed.win?t('จับจังหวะชนะใน ','Timed win in ')+(r.timed.ticks/HZ).toFixed(1)+t(' วิ','s'):t('ทีมจับจังหวะแพ้','Timed team lost')} · ${r.idle.win?t('ออโต้ชนะ','Auto won'):t('ออโต้แพ้','Auto lost')}</p></div>`
}
function trailOfDay(s,cal){
 const a=cal.anchor,path=s.mode==='daily'&&traceDay(a)
 if(!path)return html`<p class="muted small">${t('เลขจัดด่าน','Wave seed')} · ${s.directorSeed}</p>`
 const same=path.raw===a.seed&&cal.variants.daily===path.variant&&path.seed===s.directorSeed
 return html`<section class="seed-trace">
 <div class="row"><b>${icon('kub')} <a href="https://testnet.kubscan.com/block/${Number(a.number)}" target="_blank" rel="noopener">#${Number(a.number)} ↗</a></b>
 <span class="${same?'proof-ok':'hot'}">${same?t('✓ คำนวณซ้ำตรงกัน','✓ Recomputed'):t('ตรวจเลขอีกครั้ง','Check seed')}</span></div>
 <p>${t('8 หลักแรกของแฮช','First 8 hex digits')} <b>${path.prefix}</b> → ${path.raw}</p>
 <p>${t('เลขตั้งต้น','Block seed')} ${path.raw} → ${t('เลขจัดด่าน','Wave seed')} <b>${s.directorSeed}</b></p>
 ${seedNote(path)}
 </section>`
}
on('director',()=>{
 const {s,cal}=S.brief
 dialog(t('ผลลองสนาม','Director trials'),html`<div class="director-flex"><section class="stack"><p>${t('ระบบเลือกชุดระลอก ทดสอบการบุก 2 วิธี แล้วปรับแรงกดดันก่อนเปิดด่าน ระดับเดียวกัน เจอขบวนเดียวกัน','The director composes waves, tests two tactics and tunes pressure before opening a shared stage per tier.')}</p>
 ${trailOfDay(s,cal)}</section><section class="stack">
 <p class="muted small">${t('ทีมอ้างอิง','Reference squad')} · Lv.${s.level}</p>
 ${s.trials.map((r,i)=>html`<div class="sheet stack"><b>${t('รอบ ','Trial ')}${i+1} · ×${r.pressure}</b>${[r.timed,r.idle].map((o,n)=>html`<div class="row"><span>${n?t('ออโต้','Auto'):t('จับจังหวะ','Timed')}</span>${badge(o.win?'check':'close',o.win?t('ชนะ','Won'):t('แพ้','Lost'))} <small>${(o.ticks/HZ).toFixed(1)}${t(' วิ','s')} · ${o.delivered}/${s.target}</small></div>`).join('')}</div>`).join('')}
 </section></div>${button('close',t('กลับ','Back'),'gold','check')}`,'wide director-detail')
})
on('letter-goals',()=>{
 const s=S.brief?.s
 if(S.view!=='brief'||s?.mode!=='campaign')return
 dialog(labelOf(s),html`${story(s.id)}
 <div class="sheet goals">${goals(s).map(d=>html`<div>${icon('star')}${d}</div>`).join('')}</div>
 ${button('close',t('กลับไปเตรียมทีม','Back to the team'),'gold','check')}`)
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
 <div><h2>${esc(tr(s.name))}</h2>${storyMode?html`<button class="route-envelope" type="button" data-do="letter-goals" aria-haspopup="dialog">${stars(score)} ${icon('post')}${t('เป้าดาว · จดหมาย','Goals & letter')}</button>`:html`<strong>${tr(modes[mode])}</strong>`}</div>
 ${b?enemyBadge(b.id,true,'solo-boss'):''}</div>`
 const main=html`<div class="brief-main stack">
 ${heroImg}${tabs(tier,'go:brief:'+mode+':'+id+':',n=>!storyMode||unlocked(p,id,n))}
 <div class="sheet stack">
 <div class="row"><h3>${tr(s.ruleName)}</h3>${badge('flag',t('แนะนำ ','Suggested ')+'Lv.'+s.level)}</div>
 <p>${esc(tr(s.desc))}</p>
 ${s.postmark?html`<section class="flight-order"><h3>${icon('post')} ${s.postmark.bonus?t('เก็บตราเพื่อลุ้นดาวดวงที่สาม','Stamp for the third star'):t('เก็บตราผ่านทางให้ครบ','Collect route stamps')}</h3>
 <p>${req.practice?t('เก็บสกิลไว้ให้พร้อมก่อนเตือน แตะได้ตั้งแต่เริ่มเตือน','Have the skill ready before the warning. Tap as soon as it appears.'):t('เก็บสกิลให้พร้อมก่อนเตือน แตะตอนแถบเขียว','Save each skill before the warning. Tap on green.')}</p>
 <div class="stamp-pairs">${s.postmark.order.map((code,i)=>html`<span>${icon(['shield','gust','heal','send'][code-7])}${skillName(code)}<small>${tr(ROLES[s.counters[i]].name)}</small></span>`).join(icon('next'))}</div>
 ${s.postmark.lesson&&s.tier===0&&[2,3,4,9].includes(s.id)?html`<b class="small">${t('แตะออโต้ให้ช่วยส่งคน พอปุ่มสว่างให้แตะสกิลเอง','Tap Auto to dispatch couriers. Tap the glowing skill yourself.')}</b>`:''}
 <small class="ink-risk">${t('ถ้าไม่ป้องกัน ฐานเสียพลังราว ','An unblocked first warning costs about ')}${Math.round(warningFraction(s)*100)}%${t(' ตั้งแต่ครั้งแรก',' of home HP.')}</small>
 <small>${t('มีสายที่ระบุในสนามตอนเก็บตรา ขบวนวิ่งเร็วขึ้น 3 วิ','Have the listed role on the field for a 3s team speed boost.')}</small></section>`:''}
 <div class="enemy-line">${b?html`<button data-do="threat:boss:${b.id}">${enemyBadge(b.id,true)}${icon('crown')}</button>`:''}${waveNames(s).map(u=>html`<button data-do="threat:enemy:${u.id}" title="${tr(u.name)}">${enemyBadge(u.id)}</button>`).join('')}
 ${button('waves',t('ระลอก','Waves'),'trim','time')}</div>
 <p class="advice">${icon('sparkle')} ${esc(tr(s.hint))}</p>
 ${b&&s.bossWard?html`<p class="small">${t('แก้ทางพิเศษด้วย','Special counter')} ${skillName(b.reply)} · ${t('บอสคลั่งเมื่อผ่านไป ','Enrages after ')}${s.rage}s</p>`:''}
 <div class="counter-tags">${s.counters.map(r=>badge(r,tr(ROLES[r].name)+(roles.has(r)?' ✓':''),roles.has(r)?'included':'needed')).join('')}</div>
 </div>${!storyMode?challenges(s,cal):''}</div>`
 const detail=html`<div class="stack brief-detail"><div class="sheet stack">
 ${studioLine(units,'edit-team')}${storyMode?html`<button class="helper-pick" data-do="go:friends">${who?faceOf(who.hero):icon('helper')}${who?t('ยืม ','Borrow ')+tr(who.hero.name):t('ยืมเพื่อนช่วยส่ง','Borrow a courier')} ${icon('next')}</button>`:''}</div>
 <div class="sheet goals">${goals(s).map(d=>html`<div>${icon('star')}${d}</div>`).join('')}</div>
 ${storyMode?story(s.id):''}
 ${req.practice?badge('heart',t('โหมดสบาย · รางวัลครบ','Relaxed · Full rewards')):''}</div>`
 present('page brief-page',html`<img class="page-scene" src="/art/isle${s.island}.webp" alt="">
 ${header(storyMode?t('เที่ยวบิน ','Flight ')+(s.island+1)+'–'+(s.index+1):tr(modes[mode]),returnTo,round('brief-settings',t('ตัวช่วย','Flight options'),'gear'))}
 <div class="paper-body scroll" id="page-body"><div class="content brief-grid">${main}${detail}</div></div>
 <div class="action-dock">${button('edit-team',t('จัดทีม','Team'),'','team')}${button('launch:'+mode+':'+id+':'+tier,t('ออกบิน','Take flight'),'gold punch','play')}</div>`)
 if(S.leaveShow&&mode==='daily')handlers.get('show-daily')?.()
 sound.music('home')
})
on('brief-settings',()=>{
 dialog(t('ตัวช่วยการเล่น','Flight options'),html`<p>${t('ใช้เฉพาะแคมเปญ แตะเก็บตราได้ตั้งแต่เริ่มเตือน โบนัสฟื้นพลังและลดความเสียหายจะลดลงเมื่อทีมเก่งกว่าด่านมาก ได้รางวัลครบ','Campaign only, full rewards. Collect stamps as soon as warnings appear. Energy and defense boosts taper off for overleveled teams.')}</p>
 ${button('relax',S.prefs.practice?t('กลับสู่โหมดปกติ','Use normal difficulty'):t('เปิดโหมดสบาย','Use relaxed mode'),'gold','heart')}
 ${button('settings',t('ตั้งค่าเพิ่มเติม','More settings'),'','gear')}`)
})
on('relax',()=>{S.prefs.practice=!S.prefs.practice;save('settings',S.prefs);refresh()})
on('edit-team',()=>{S.swap=null;S.filter='all';go('team')})
on('threat',(kind,id)=>{
 const boss=kind==='boss',u=(boss?BOSSES:ENEMIES)[+id]
 if(boss)sound.voice('boss-'+id,{force:true})
 dialog(tr(u.name),html`<div class="center">${enemyBadge(+id,boss,'large-ink')}</div>
 <p>${tr(u.desc)}</p>${boss?html`<p><b>${tr(u.stance)}</b> · ${tr(u.warning)}</p>`:''}
 <div class="row"><b>${t('รับมือด้วย','Counter with')}</b>${unitLabel({role:u.counter})}</div>
 <p class="muted">${tr(ROLES[u.counter].desc)}</p>
 ${button('close',t('เข้าใจแล้ว','Got it'),'gold','check')}`)
})
on('waves',()=>{
 const s=S.brief.s
 dialog(t('ขบวนที่จะเจอ','Incoming waves'),html`<p class="muted">${t('เครื่องหมาย ? คือกำลังเสริมที่เลือกจากวิธีเล่นของคุณ','? means reinforcements selected in response to your play.')}</p>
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
 if(fail)msg=html`<p class="small hot">${fail==='offline'?t('ผลนี้ยังไม่ได้ยืนยัน เชื่อมต่อแล้วลองอีกครั้ง','Unverified. Reconnect and retry.'):t('ข้อมูลเปลี่ยนไป ผลนี้ยังไม่ได้รางวัล','Progress changed. This flight was not credited.')}</p>${button('resubmit',t('ส่งผลอีกครั้ง','Retry sync'),'trim','replay')}`
 else if(!info)msg=html`<div class="center small"><i class="spinner"></i>${t('กำลังตรวจผล','Checking replay')}</div>`
 else if(info.training)msg=t('สนามฝึก · ไม่คิดอันดับ','Training · No rating')
 else msg=html`
 ${Object.keys(info.grants||{}).length?html`<div class="reward-line">${coins(info.grants,true)}</div>`:''}
 ${info.direct?html`<div class="row direct-reward">${avatar(ROSTER[info.direct.id])}<b>${tr(ROSTER[info.direct.id].name)} · ${info.direct.owned?t('ฝากของมา','Duplicate gifts'):t('ปลดล็อกแล้ว','New recruit')}</b></div>`:''}
 ${info.seal?button('passport:'+info.seal.id,(info.seal.letter?t('บันทึกหัวหน้า · ','Captain · ')+esc(tr(g.team[0].name)):t('ตราใหม่','New stamp'))+ ' · '+info.seal.covered+'/12','seal-award',info.seal.letter?'post':'stamp'):''}
 ${info.direct?.bonus?html`<div class="reward-line">${coins(info.direct.bonus,true)}</div>`:''}
 ${g.enemy?html`<p>${info.first?t('คะแนนอารีนา ','Rating ')+info.score+' ('+(info.delta>0?'+':'')+info.delta+')':t('ประลองซ้ำ · อันดับคงเดิม','Rematch · Unrated')}</p>`:''}
 ${info.pid?button('go:proof:'+info.pid,t('ดูใบรับรองผล','Verify receipt'),'frost full','kub'):''}
 ${summary.queued?html`<small class="muted">${t('รอเซิร์ฟเวอร์ตรวจผลซ้ำ','Pending server replay')}</small>`:info.settled?html`<small class="muted">${t('ตรวจผลและบันทึกแล้ว','Replay checked and saved')}</small>`:''}`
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
 const advance=next?button('go:brief:campaign:'+nextId+':'+s.tier,resume?t('กลับไปด่าน ','Resume ')+(1+Math.floor(nextId/15))+'–'+(nextId%15+1):t('ด่านถัดไป','Next stop'),'gold punch grow','next'):s.mode==='tower'&&win?button('go:brief:tower:0:'+s.tier,t('ขึ้นชั้นต่อไป','Next floor'),'gold punch grow','tower'):g.enemy?button('go:arena',t('อารีนา','Arena'),'gold punch grow','swords'):button(win?home:'again',win?(storyMode?t('กลับแผนที่','World map'):s.mode==='raid'?(home.startsWith('go:duo:')?t('ดูผลคู่หู','Partner result'):t('เลือกบอส','Choose boss')):t('ด่านท้าทาย','Special flights')):t('ลองใหม่','Retry'),'gold punch grow',win?'compass':'replay')
 const endName=g.enemy?(win?t('ชนะการประลอง!','Duel won!'):t('แพ้การประลอง','Duel lost')):win?t('ส่งถึงมือแล้ว!','Delivered!'):r.reason==='clock'?t('หมดเวลา','Time’s up'):t('จัดทีมแล้วลุยใหม่','Regroup and fly')
 const missed=g.enemy?[]:r.goals.map((ok,i)=>ok?null:goals(s)[i]).filter(Boolean)
 present('result-view '+(win?'win':'loss'),html`<img src="/art/isle${s.island}.webp" class="end-plate" alt="">
 <div class="end-wrap scroll"><div class="end-content">
 <div class="podium"><small>${esc(labelOf(s))}</small>
 <h1 class="win-title">${endName}</h1>${g.enemy?html`<div class="duel-line">${t('เรา','Us')} ${r.delivered} ${icon('post')} ${r.rivalDelivered} ${t('คู่แข่ง','Rival')}</div>`:stars(r.stars)}
 <div class="winner-group">${[1,0,2].map(i=>unitCanvas(g.team[i],'champion',win?'victory':'idle')).join('')}</div>
 </div><article class="panel award-sheet stack">
 <div class="flight-stats">${badge('time',(r.ticks/HZ).toFixed(1)+t(' วิ','s'))}${badge('post',r.delivered+'/'+g.target,'',t('ส่งจดหมายแล้ว ','Delivered ')+r.delivered+t(' จาก ',' of ')+g.target+t(' ฉบับ',' letters'))}${badge('shield',r.perfect,'',t('สะท้อนสำเร็จ ','Perfect parries ')+r.perfect+t(' ครั้ง',''))}<button data-do="score" class="score-breakdown" aria-label="${t('วิธีคิดคะแนน','Score details')} ${fmt(r.score)}">${badge('trophy',fmt(r.score)+' ›')}</button></div>
 ${g.enemy?html`<div class="time-contest"><b>${t('เวลาคุมสะพาน','Bridge control')}</b><strong>${(r.held/HZ).toFixed(2)} · ${(r.rivalHeld/HZ).toFixed(2)} ${t('วิ','s')}</strong></div><div class="versus-track"><i style="width:${Math.min(100,100*r.held/r.ticks)}%"></i><i style="width:${Math.min(100,100*r.rivalHeld/r.ticks)}%"></i></div>`:''}
 <section id="receipt-summary" class="mid"></section>
 ${S.prefs.hints||!win?html`<p class="post-coach">${icon('sparkle')} ${esc(tr(tip))}</p>`:''}
 <div class="row">${!win&&!g.enemy?button('edit-team',t('จัดทีม','Crew'),'grow','team'):''}${advance}</div>
 ${!win&&!g.enemy?button('compare-run',t('ลองแผนจากรีเพลย์','Test another plan'),'frost full','sparkle'):''}
 ${isForge?html`<div class="row creator-actions">${button('go:notary:'+g.team[0].id,S.judge?t('ตัวอย่างใบผู้สร้าง','Sample receipt'):t('รับตราผู้สร้าง','Creator receipt'),'sea grow','kub')}${!S.judge&&S.id&&S.p.team[0]===g.team[0].id?button('invite-leader',t('ชวนเพื่อนยืม','Invite a friend'),'gold grow','share'):''}</div>`:''}
 ${!win&&s.mode==='raid'?button(home,home.startsWith('go:duo:')?t('กลับไปเลือกคู่บอส','Back to raid partners'):t('เลือกบอสตัวอื่น','Choose another boss'),'trim full','swords'):''}
 ${win&&storyMode?story(s.id,true,true):''}
 ${missed.length?html`<p class="small muted">${t('เป้าหมายต่อไป','Next goal')} · ${missed.join(' / ')}</p>`:''}
 <div class="row award-actions">${button('go:home',t('ฐาน','Home'),'trim','home','data-back')}${!g.enemy&&win&&s.mode!=='tower'?button('again',t('บินซ้ำ','Retry'),'trim','replay'):''}
 ${button('watch:last',t('ดูซ้ำ','Replay'),'trim','play')}${button('stats',t('สถิติ','Stats'),'trim','info')}</div>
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
  victory:t('ชนะ','Victory'),time:t('วินาทีเต็มที่เหลือ × 5','Whole seconds left × 5'),home:t('สัดส่วนพลังฐาน × 370','Home HP ratio × 370'),
  parries:t('สะท้อน × 135','Parries × 135'),foes:t('หยุดศัตรู × 16','Foes × 16'),mail:t('จดหมาย × 180','Letters × 180'),
  combo:t('สะท้อนต่อเนื่องสูงสุด × 25','Best streak × 25'),raid:t('ความเสียหาย × 0.22','Damage × 0.22'),
  mastery:t('ดาวดวงที่ 2 และ 3 ดวงละ 600','Extra stars × 600')
 }
 dialog(t('วิธีคิดคะแนน','Score breakdown'),html`<div class="sheet stack">
 ${Object.entries(parts).filter(([k])=>k==='raid'?g.stage.mode==='raid':k!=='mastery'||g.stage.postmark).map(([k,v])=>html`<div class="row"><b>${labels[k]}</b> <span>${fmt(v)}</span></div>`).join('')}
 ${line()}<h3 class="row">${t('รวม','Total')}<b>${fmt(score)}</b></h3></div>
 <p class="small">${g.enemy?t('ผลประลองดูจำนวนจดหมายที่ส่ง ถ้าเท่ากันดูเวลาคุมสะพาน ถ้ายังเสมอฝ่ายรับชนะ','Arena ties on letters are decided by bridge time. An exact tie goes to the defender.'):g.stage.postmark?.bonus?t('สะท้อนและหยุดศัตรูเพิ่มคะแนน ดาววัดจากชัยชนะ เวลา และพลังฐาน ด่านนี้ต้องเก็บตราด้วยจึงจะได้ครบสามดาว','Parry and stop enemies for points. Stars depend on victory, time and home HP. You also need a stamp to earn all three.'):t('หยุดศัตรูและสะท้อนเพื่อเพิ่มคะแนน ดาววัดจากชัยชนะ เวลา และพลังฐาน','Knockouts and parries add points. Stars depend on victory, time and home HP.')}</p>
 ${button('close',t('กลับ','Back'),'gold','check')}`)
})
on('stats',()=>{
 const {g,res:r}=S.args[0],x=r.stats
 dialog(t('บันทึกการบิน','Battle log'),html`<div class="sheet stack">${[
 ...(g.lastCarrier?[[t('ผู้ส่งฉบับสุดท้าย','Final courier'),esc(tr(g.lastCarrier.name))]]:[]),
 ...(g.stage.postmark?[[t('ตราผ่านทาง','Route stamps'),g.stamps+'/'+g.stage.postmark.order.length]]:[]),
 [t('คำสั่งที่บันทึก','Recorded inputs'),g.inputs.length],[t('ตัวในสนามพร้อมกันสูงสุด','Peak units on field'),x.peak],[t('ส่งผู้ส่งสาร','Dispatched'),x.deploys],[t('หยุดศัตรู','Knockouts'),x.kills],[t('พลังที่ใช้','Energy spent'),x.energySpent],[t('ความเสียหายที่ทำ','Damage dealt'),x.damage],[t('ฐานโดนโจมตี','Home damage'),x.baseDamage],[t('จากตัวบิน','From flyers'),x.air],[t('จากสัญญาณเตือน','From warnings'),x.warningHits],[t('ฟื้นฟู','Healing'),x.healing],[t('สะท้อนแม่นยำ','Perfect timing'),x.perfect],[t('พลาดจังหวะ','Missed warnings'),x.missed],[t('คุมสะพาน','Bridge held'),(g.held/HZ).toFixed(1)+t(' วิ','s')],[t('เลขตั้งต้น','Seed'),g.seed],[t('รหัสรีเพลย์','Replay digest'),r.digest]
 ].map(([k,n])=>html`<div class="row"><b>${k}</b> <span>${n}</span></div>`).join('')}</div>${g.mailLog.length?html`<h3>${t('บันทึกส่งถึงมือ','Delivery log')}</h3><div class="sheet stack">${g.mailLog.map(e=>html`<div class="row"><b>${(e.tick/HZ).toFixed(1)}${t(' วิ','s')} · ${esc(tr(e.carrier.name))}</b> <span>+${e.count}</span></div>`).join('')}</div>`:''}${button('score',t('วิธีคิดคะแนน','Score breakdown')+' · '+fmt(r.score),'sea','trophy')}${button('watch:last',t('ดูซ้ำ','Watch replay'),'gold','play')}`)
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

