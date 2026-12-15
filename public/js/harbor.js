import {S,$,root,popup,applyPrefs,html,esc,t,tr,on,view,go,refresh,present,execute,icon,sound,button,round,dialog,line,save,toast,avatar,teardown,close,coins,badge,stars,fmt,local,idOf} from './ui.js'
import {bar,header,nav,page,unitCanvas,motion,unitLabel,skillName,remember,faceOf,updateBadges,syncText,earnLabels,confirm} from './shell.js'
import {lineup,ROSTER,fromBook,rankTitle,displayBio} from './roster.js'
import {cueFor} from './fight.js'
import {forgeExamples,cleanText,parseKit,fitRole,kindLabels,NATURES} from './forge.js'
import {inkFrame,sketchPad,printChoice,printName,selectedName,describeMatch,matchedText} from './sketch.js'
import {trainingDetail} from './training-detail.js'
import {TALENTS,ROLES} from './battle.js'
import {ISLANDS,stage} from './stages.js'
import {PITY,SUMMON_COST,RATES,HIRE,EXCHANGES} from './economy.js'
import {missions,pendingCount,achievements,achievementCount} from './progress.js'
import {transact,design,switchJudge,nowCalendar} from './net.js'
import {lineage,familyActions} from './merge-view.js'
import {FORGE_LIMIT} from './merge.js'
import {dayNumber} from './events.js'
const chip=(cmd,name,glyph,cls='',extra='')=>html`<button class="harbor-short ${cls}" data-do="${cmd}"><span>${icon(glyph)}${extra}</span>${name}</button>`
const chooseNext=p=>p.unlocked[0]
const chipTitle=(msg,id,num)=>html`<span class="supply-label">${icon(id)}${msg} <b>${fmt(num)}</b></span>`
function demoButton(){
 return html`<button class="dock-note judge-sign" data-do="normal">${icon('ticket')}<span class="wide-exit">${t('ออกจากโหมดทดลอง','Exit demo')}</span><span class="short-exit">${t('ออกจากเดโม','Exit demo')}</span></button>`
}
view('home',()=>{
 S.matchReturn=null;S.swap=null;S.filter='all'
 const p=S.p,i=chooseNext(p),s=stage(i),first=p.totals.tries===0&&!p.demo
 const crew=lineup(p)
 const n=pendingCount(p)
 const ping=n?html`<i class="notice" id="mail-ping">${n}</i>`:'<i class="notice" hidden id="mail-ping"></i>'
 const port=t('ไปรษณีย์ท่าตะวัน','Sunport mailroom')
 present('harbor',html`<div class="harbor-scene"><img src="/art/port.webp" alt="">
 <div class="pop-light"></div>
 <div class="port-crew">${[3,1,0,2,4].map((k,i)=>html`<button class="walker w-${i}" data-do="go:person:${crew[k].id}" aria-label="${tr(crew[k].name)}">${unitCanvas(crew[k],'','idle')}${k===0?icon('crown','captain'):''}</button>`).join('')}</div>
 </div>
 <header class="harbor-top">
 <button class="profile-tag bind-${p.seals?.[crew[0].id]?.cover||0}" data-do="go:profile">${faceOf(crew[0])}<span><b>${S.judge?'DEMO':tr(crew[0].name)}</b><small>${icon('star')} ${fmt(p.totalStars)}</small></span></button>
 <div class="port-note">${S.judge?demoButton():html`<button class="dock-note" id="link-state" data-do="go:profile">${syncText()}</button>`}</div>
 ${bar()}${round('settings',t('ตั้งค่า','Settings'),'gear')}
 </header>
 <div class="left-pier four">
 ${chip('go:missions',t('ภารกิจ','Missions'),'gift','pink',ping)}
 ${chip('go:friends',t('เพื่อน','Friends'),'helper','mint')}
 ${chip(S.judge?'go:notary':'go:express','KUB','kub','sea-green')}
 ${chip('go:summon',t('เปิดซอง','Summon'),'summon','gold')}
 </div>
 <div class="right-pier">
 ${chip('go:forge',t('สร้างตัวละคร','Create'),'forge','red')}
 ${chip('go:arena',t('ประลอง','Arena'),'swords','purple')}
 ${chip('go:daily',t('รายวัน','Daily'),'compass','blue')}
 </div>
 <div class="departure-wrap">
 <button class="departure" data-do="${first?'launch:campaign:0:0:learn':'go:brief:campaign:'+i+':0'}">
 <span class="post-wing">${icon('send')}</span><span>${first?t('เริ่มด่านแรก','Start stage 1'):t('เล่นด่านต่อไป','Play stage')}<small>${s.island+1}–${s.index+1} ${tr(s.name)}</small></span>${icon('next')}</button>
 </div>${nav('home')}`)
 motion();sound.music('home');updateBadges()
})
// One home entry for everything a player does with couriers they own.
on('couriers-menu',()=>dialog(t('จัดการตัวละคร','Manage couriers'),html`<div class="stack">
 ${button('go:merge',t('ผสมตัวละคร','Merge couriers'),'gold full','sparkle')}
 ${button('open-nft',t('แสตมป์ตัวละคร NFT','Courier NFT stamps'),'frost full','kub')}
 ${button('open-book',t('สมุดสะสม','Collection'),'frost full','team')}
 </div>`))
on('normal',()=>{switchJudge(false);go('home')})
on('normal-forge',()=>{switchJudge(false);go('forge')})
on('judge',()=>{switchJudge(true);go('home')})
on('supplies',()=>{
 const p=S.p
 dialog(t('ของที่มี','Supplies'),html`<div class="stack">${[
 ['coin',t('ใช้อัปเลเวลและอุปกรณ์ ได้ทุกครั้งที่ชนะ','Level up couriers and upgrade gear. Earn coins with each win.')],
 ['stamp',t('ใช้เปิดซองหรือเลือกตัวละครจากสมุดสะสม','Open envelopes or pick a courier from your collection.')],
 ['plume',t('ใช้อัปสกิลและเปลี่ยนร่าง หาเพิ่มได้จากโหมดบุกบอส','Upgrade skills and evolve couriers. Earn extra plumes from bosses.')],
 ['thread',t('ใช้อัปเกรดอุปกรณ์ หาเพิ่มได้จากหอคอย','Upgrade gear. Climb the tower to earn extra thread.')]
 ].map(([k,txt])=>html`<div class="supply-row">${chipTitle(tr(earnLabels[k]),k,p[k])}<p>${txt}</p></div>`).join('')}</div>
 ${line()}<h3>${t('แลกของเป็นเหรียญ','Convert spare supplies')}</h3>
 ${Object.entries(EXCHANGES).map(([id,[n,coin]])=>button('exchange:'+id,coins({[id]:n})+icon('next')+coins({coin}),'frost','',''+(p[id]<n?'disabled':''))).join('')}
 ${button('go:missions',t('ดูภารกิจ','See missions'),'gold','gift')}`)
})
on('exchange',(id)=>{
 const [n,coin]=EXCHANGES[id]
 dialog(t('เลือกจำนวนที่ต้องการแลก','How many sets?'),html`
  <p>${t('มีอยู่ ','You have ')}${coins({[id]:S.p[id]},true)}</p>
  ${[1,5,10].map(lots=>button('cost-exchange:'+id+':'+lots,'×'+lots+' '+coins({[id]:n*lots})+icon('next')+coins({coin:coin*lots}),'frost full','',S.p[id]<n*lots?'disabled':'')).join('')}
  ${button('supplies',t('ย้อนกลับ','Back'),'trim')}`)
})
on('cost-exchange',(id,lots)=>{
 const [n,coin]=EXCHANGES[id]
 confirm(t('ยืนยันการแลก','Confirm exchange'),t('ใช้ ','Spend ')+fmt(n*lots)+' '+tr(earnLabels[id])+t(' แลก ',' for ')+fmt(coin*lots)+' '+tr(earnLabels.coin),'pay-exchange:'+id+':'+lots)
})
on('pay-exchange',async (id,lots)=>{
 const {grants}=await transact({type:'exchange',id,lots:+lots})
 sound.fx('reward');refresh();execute('supplies')
 toast(t('ได้รับ ','Received ')+fmt(grants.coin)+' '+tr(earnLabels.coin))
})
function aim(p){
 const last=p.unlocked[0]
 const n=Object.keys(p.units).filter(k=>Number.isInteger(+k)).length
 const average=Math.floor(lineup(p).reduce((v,u)=>v+u.level,0)/5)
 const recommended=stage(last).level
 if(!p.demo&&p.totals.crafted<1&&p.totals.tries<=3)return ['go:forge','forge',t('ลองสร้างตัวละครด้วย AI','Create your first courier')]
 if(average<recommended)return ['go:team','team',t('อัปเลเวลเฉลี่ยของทีมให้ถึง ','Raise your team to level ')+recommended]
 if(p.totals.evolved<1&&lineup(p).some(u=>u.level>=15))return ['go:team','crown',t('อัปตัวละครให้ถึงเลเวล 20 แล้วเปลี่ยนร่าง','Evolve a courier at level 20')]
 if(!p.stars[179])return ['go:map','map',t('ไปต่อที่ ','Reach ')+tr(ISLANDS[Math.floor(last/15)].name)+' '+(last%15+1)+'/15']
 if(!p.stars[539]){
   const tier=!p.stars[359]?1:2,id=p.unlocked[tier]
   return ['go:brief:campaign:'+id+':'+tier,'star',t('เล่นระดับ','Take on ')+(tier===1?t('ท้าทาย','Hard'):t('ตำนาน','Legend'))+' '+(Math.floor(id/15)+1)+'–'+(id%15+1)]
 }
 if(n<72)return ['open-book','team',t('สะสมตัวละคร ','Collect couriers ')+n+'/72']
 if(p.totalStars<1620){
   const key=Array.from({length:540},(_,i)=>i).find(i=>p.stars[i]!==3)
   if(key!=null)return ['go:brief:campaign:'+(key%180)+':'+Math.floor(key/180),'star',t('เก็บดาวให้ครบ ','Collect stars ')+p.totalStars+'/1620']
 }
 return ['go:brief:tower:0:0','tower',t('พิชิตหอคอยชั้น ','Reach tower floor ')+p.floor]
}
view('missions',(tab='daily')=>{
 const p=S.p,a=aim(p),tasks=tab==='daily'?missions(p):achievements(p)
 const can=pendingCount(p)
 page(t('ภารกิจ','Missions'),html`<div class="content stack">
 <div class="route-lead"><div class="grow"><small>${t('เป้าหมายถัดไป','Next goal')}</small><h2>${a[2]}</h2></div>${round(a[0],a[2],a[1],'gold')}</div>
 <div class="pill-toggle"><button data-do="go:missions:daily" class="${tab==='daily'?'on':''}">${t('รายวัน','Daily')}</button>
 <button data-do="go:missions:all" class="${tab!=='daily'?'on':''}">${t('ความสำเร็จ','Milestones')} ${p.claim.length}/${achievementCount}</button></div>
 <div class="row"><p class="note grow">${tab==='daily'?t('รับรางวัลก่อนเที่ยงคืนตามเวลาไทย','Claim daily rewards before midnight in Bangkok.'):t('รับรางวัลแล้วดูเป้าหมายถัดไปได้','Claim to see the next goal.')}</p>${button('claim:all',t('รับทั้งหมด','Claim all')+(can?' ('+can+')':''),'gold trim','gift',can?'':'disabled')}</div>
 <div class="mission-list">${tasks.sort((a,b)=>Number(!b.claimed&&b.value>=b.goal)-Number(!a.claimed&&a.value>=a.goal)).map(q=>html`<article class="sheet task">
 <div class="row"><h3>${tr(q.name)}</h3><b>${fmt(Math.min(q.value,q.goal))} / ${fmt(q.goal)}</b></div>
 <div class="progress-rail"><i style="width:${Math.min(100,q.value/q.goal*100)}%"></i></div>
 <div class="row">${coins(q.price)}${q.claimed?badge('check',t('รับแล้ว','Claimed'),'light'):button('claim:'+q.id,q.value>=q.goal?t('รับ','Claim'):t('ยังไม่ครบ','In progress'),'trim '+(q.value>=q.goal?'gold':''),'',q.value>=q.goal?'':'disabled')}</div></article>`).join('')}</div>
 </div>`,{active:'home'})
})
on('claim',async id=>{
 const {grants,n}=await transact({type:'claim',id})
 sound.fx('reward');refresh()
 dialog(t('รับรางวัลแล้ว ','Rewards claimed ×')+n+t(' รายการ',''),html`<div class="reward-line">${coins(grants,true)}</div>${button('close',t('ตกลง','Great!'),'gold','check')}`)
})
const designNotice=()=>S.prefs.localInk?
 t('เก็บคำบรรยายไว้ในเครื่อง คนอื่นเห็นจังหวัดที่เลือกได้','Your description stays on this device. The province is public.'):
 t('DeepSeek อาจเห็นข้อความนี้ อย่าใส่ข้อมูลส่วนตัว คนอื่นเห็นจังหวัดได้','DeepSeek may see your text. Omit personal details. Your courier’s province is public.')
const modelChoice=()=>html`<button class="option" data-do="ink-switch" role="switch" aria-checked="${!!S.prefs.localInk}"${S.making?' disabled':''}>${t('เก็บคำบรรยายไว้ในเครื่องนี้เท่านั้น','Keep my description on this device')}<span class="toggle ${S.prefs.localInk?'on':''}"></span></button>`
const ownJob=()=>Object.hasOwn(ROLES,$('dream')?.dataset.job)?$('dream').dataset.job:''
const jobTitle=code=>code?tr(ROLES[code].name):t('เลือกสาย','Pick a role')
function jobChip(code){
 return icon(code||'team')+'<span>'+jobTitle(code)+'</span>'+icon('next')
}
on('ink-job',()=>{
 if(!$('dream')||S.making)return
 const selected=ownJob()
 dialog(t('อยากให้ตัวละครทำอะไรในทีม','How should they help?'),html`
   <p>${t('เลือกสายเอง หรือให้เกมเลือกจากคำบรรยายของคุณ','Pick a role or let the game choose one based on your description.')}</p>
   <button type="button" class="btn full" aria-pressed="${!selected}" data-do="job-pick:auto">${icon('forge')}${t('ให้เกมเลือกให้','Choose for me')}${!selected?icon('check'):''}</button>
   <div class="press-jobs">${Object.entries(ROLES).map(([code,v])=>html`<button type="button" data-do="job-pick:${code}" aria-pressed="${selected===code}">
     <b>${icon(code)}${tr(v.name)}${selected===code?icon('check'):''}</b><small>${tr(v.desc)}</small>
   </button>`).join('')}</div>`,'wide')
})
on('job-pick',choice=>{
 const input=$('dream'),btn=$('ink-job')
 if(!input||!btn||S.making||choice!=='auto'&&!Object.hasOwn(ROLES,choice))return
 const code=choice==='auto'?'':choice
 input.dataset.job=code
 btn.innerHTML=jobChip(code)
 btn.setAttribute('aria-label',code?t('เลือกสาย ','Choose ')+jobTitle(code):jobTitle(code))
 btn.classList.toggle('chosen',!!code)
 close();sound.fx('letter')
 input.dispatchEvent(new Event('change'))
 btn.focus({preventScroll:true})
})
view('forge',()=>{
 const hints=forgeExamples.map(tr)
 const prefill=S.draft||''
 const left=Math.max(0,FORGE_LIMIT-(S.p.forgeDay?.day===dayNumber()?S.p.forgeDay.count:0))
 present('workshop forge-page',html`<div class="special-art"><img src="/art/forge.webp" alt=""><div class="magic-dust"></div>${inkFrame()}</div>
 ${header(t('สร้างตัวละคร','Create a courier'),'go:home')}
 <div class="work-card-wrap scroll"><div class="panel work-card stack">
 <div class="row press-choices">${printName()}<button type="button" class="cast-book" data-do="ink-job" id="ink-job" aria-haspopup="dialog">${jobChip('')}</button>${printChoice()}</div>
 <label for="dream">${t('อยากได้ตัวอะไร ทำอะไรได้บ้าง','What should your courier look like and do?')}</label>
 <textarea rows="2" id="dream" autocomplete="off" aria-describedby="ink-privacy" maxlength="160" placeholder="${esc(hints[1])}">${esc(prefill)}</textarea>
 <div class="sample-chips">${[t('แมวสายฟ้า','Bolt cat'),t('ช้างหมอ','Elephant medic'),t('มังกรโล่','Guardian dragon'),t('นกฮูกดีดซึง','Owl bard'),t('ช้างสุรินทร์','Surin silk')].map((v,i)=>html`<button data-do="example:${i}" aria-label="${v}"><span class="sample-long">${v}</span><span class="sample-short" aria-hidden="true">${t(['แมว','ช้าง','มังกรโล่','นกฮูก','สุรินทร์'][i],['Cat','Elephant','Dragon','Owl','Surin'][i])}</span></button>`).join('')}</div>
 <button type="button" id="ink-privacy" class="muted work-note" data-do="forge-help" aria-haspopup="dialog">${icon('info')} <span>${designNotice()}</span></button>
 ${button('create',html`<span id="create-action"></span>${S.judge?'':html`<small>${t('เหลือ ','')}${left}${t(' ตัว',' left today')}</small>`}`,'gold punch','forge','id="create-btn"')}
 </div></div>`)
 const input=$('dream')
 const labelAction=()=>{
   const label=$('create-action')
   if(label)label.textContent=input.value.trim()?t('สร้างตัวละคร','Create courier'):t('สร้างตัวนี้','Create this one')
 }
 input.addEventListener('input',labelAction)
 input.addEventListener('change',labelAction)
 labelAction()
 sketchPad()
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('create-btn')?.click()}})
 sound.music('home')
})
on('ink-switch',()=>{
 if(S.making||S.view!=='forge')return
 S.prefs.localInk=!S.prefs.localInk
 applyPrefs()
 $('ink-privacy').querySelector('span').textContent=designNotice()
 execute('forge-help')
})
on('forge-help',()=>dialog(t('วิธีสร้างตัวละคร','How to create a courier'),html`
 ${modelChoice()}
 <p class="small">${t('เปิดตัวเลือกนี้เพื่อเก็บคำบรรยายไว้ในเครื่อง เกมยังบันทึกตัวละครและแสดงจังหวัดที่เลือก','Turn this on to keep your words private. The game still saves your courier and shows its province.')}</p>
 <p>${t('ลองพิมพ์ว่า “ช้างสีชมพูที่รักษาเพื่อนได้” ถ้าอยากกำหนดหน้าที่เอง ให้แตะ “เลือกสาย”','Try “a pink elephant who heals friends.” Tap “Pick a role” to choose its job.')}</p>
 <p>${t('ตัวใหม่จะเป็นหัวหน้าทีม แตะ “ใช้ทีมเดิม” เพื่อเปลี่ยนกลับได้','Your courier becomes captain. Tap “Restore team” to switch back.')}</p>
 <p>${t('สร้างฟรีวันละ 5 ตัว รวมตัวอย่างด้วย เก็บตัวที่สร้างและผสมได้รวม 40 ตัว','Create up to 5 a day, including examples. You can keep 40 created and merged couriers in total.')}</p>
 ${button('close',t('กลับไปออกแบบ','Back to design'),'gold','forge')}`))
on('example',i=>{
 const input=$('dream')
 if(!input||S.making||!forgeExamples[+i])return
 S.draft=tr(forgeExamples[+i]);input.value=S.draft;input.dispatchEvent(new Event('change'));sound.fx('letter')
})
on('create',async()=>{
 const input=$('dream')
 if(!input||S.making)return
 if(!S.judge&&S.p.forgeDay?.day===dayNumber()&&S.p.forgeDay.count>=FORGE_LIMIT){
   toast(t('วันนี้สร้างครบ 5 ตัวแล้ว พรุ่งนี้สร้างได้อีก','You’ve created five couriers today. Try again tomorrow.'))
   return
 }
 const raw=input.value.trim()||tr(forgeExamples[1]),job=ownJob()
 cleanText(raw)
 const origin=S.judge
 S.making=true
 if(!input.value.trim()){input.value=raw;input.dispatchEvent(new Event('change'))}
 input.blur();input.disabled=true
 const choices=[...root.querySelectorAll('.sample-chips button,.cast-book,#ink-name,#create-btn,#ink-privacy,[data-do="go:merge"]')]
 for(const c of choices)c.disabled=true
 const btn=$('create-btn'),original=btn.innerHTML
 btn.innerHTML=html`<i class="spinner"></i> ${t('กำลังสร้างตัวละคร…','Creating your courier…')}`
 root.querySelector('.workshop').classList.add('firing')
 sound.fx('forge')
 try{
   const data=await design(raw)
   if(S.view!=='forge'||!btn.isConnected||S.judge!==origin)return
   data.kit=fitRole(data.kit,job)
   const {slot,asked}=selectedName(input,raw)
   if(slot)data.kit.callSign=slot
   else delete data.kit.callSign
   const previous=[...S.p.team]
   const {id}=await transact({type:'forge',kit:data.kit,id:data.id})
   S.draft=''
   const u=fromBook(S.p,id)
   if(!btn.isConnected)return
   sound.preload(cueFor(u))
   go('reveal',{type:'forge',unit:u,engine:data.engine,previous,job,draft:fitRole(parseKit(raw),job),match:describeMatch(raw,data.kit)})
   if(asked&&!u.callSign&&input.dataset.pick!=='0')toast(t('ชื่อนี้ใช้ไม่ได้ เกมเลือกชื่อใหม่ให้แล้ว','That name was unavailable. We picked a new one.'))
 }catch(e){
   if(e.message!=='limit')throw e
   toast(Object.keys(S.p.forged).length>=40?t('เก็บตัวที่สร้างและผสมครบ 40 ตัวแล้ว','Your collection is full (40/40)'):t('วันนี้สร้างครบ 5 ตัวแล้ว พรุ่งนี้สร้างได้อีก','You’ve created five couriers today. Try again tomorrow.'))
 }finally{
   S.making=false
   if(btn.isConnected){for(const c of choices)c.disabled=false;input.disabled=false;btn.innerHTML=original;root.querySelector('.workshop')?.classList.remove('firing')}
 }
})
view('summon',()=>{
 const p=S.p
 present('workshop summon-page',html`<div class="special-art"><img src="/art/summon.webp" alt=""><div class="magic-dust"></div></div>
 ${header(t('เปิดซอง','Summon'),'go:home',bar(['stamp']))}
 <div class="work-card-wrap scroll"><div class="panel work-card stack">
 <div class="row"><h2>${t('สุ่มตัวละคร','Random courier')}</h2>${button('odds',t('ดูโอกาส','Odds'),'trim','info')}</div>
 <div><div class="row"><b>${t('ได้ตัวตำนานในไม่เกิน ','Legendary in up to ')}${PITY-p.pity} ${t('ซอง',PITY-p.pity===1?'pack':'packs')}</b><span class="small muted">${p.pity}/${PITY}</span></div>
 <div class="progress-rail"><i style="width:${100*p.pity/PITY}%"></i></div></div>
 <div class="draw-buttons">${[1,5,10].map(n=>button('pull:'+n,html`<b>${t('เปิด','Open')} ×${n}</b><small>${icon('stamp')}${fmt(SUMMON_COST*n)}</small>`,(n===1?'gold':'')+' draw'+(p.stamp<n*SUMMON_COST?' poor':''))).join('')}</div>
 ${button('open-book',t('เลือกตัวละครจากสมุดสะสม','Choose from collection'),'sea','team')}
 </div></div>${nav('summon')}`)
 sound.music('home')
})
on('odds',()=>{
 dialog(t('โอกาสได้ตัวละครแต่ละระดับ','Summon odds'),html`<div class="sheet stack">${RATES.map((r,i)=>html`<div class="row"><b>${tr(rankTitle[i+1])}</b><b>${Math.round(r*100)}%</b>${coins({stamp:HIRE[i]})}</div>`).join('')}</div>
 <p>${t('ตัวละครระดับเดียวกันมีโอกาสออกเท่ากัน ตัวเลขข้างรูปแสตมป์คือราคาถ้าเลือกซื้อเอง','Couriers of the same rarity have equal odds. The stamp price is what you pay to pick one directly.')}</p>
 <p>${t('ถ้าเปิด 14 ซองแล้วยังไม่ได้ตัวระดับตำนาน ซองที่ 15 จะได้แน่นอน ได้แล้วเริ่มนับใหม่ เปิดทีละหลายซองก็นับเหมือนกัน','If your first 14 packs have no legendary, pack 15 guarantees one. A legendary resets the count, even when opening multiple packs.')}</p>
 <p>${t('ถ้าได้ตัวซ้ำ จะได้รับเหรียญ แสตมป์ ขนนก และด้ายทองแทน ใช้เฉพาะของที่หาได้ในเกม','Duplicates return coins, stamps, plumes and thread. Earn everything through play.')}</p>${button('close',t('เข้าใจแล้ว','Got it'),'gold','check')}`)
})
let opening=false
on('pull',async n=>{
 if(opening)return
 const p=S.p
 if(p.stamp<+n*SUMMON_COST){
  dialog(t('แสตมป์ไม่พอ','Not enough stamps'),html`<p>${t('ยังขาดอีก ','You need ')}${fmt(+n*SUMMON_COST-p.stamp)} ${t('ดวง เล่นด่านหรือทำภารกิจเพื่อหาเพิ่ม','more stamps. Earn them from deliveries and missions.')}</p>${button('go:missions',t('ดูภารกิจ','Missions'),'gold','gift')}${button('go:map',t('เล่นด่าน','Play stage'),'','map')}`)
  return
 }
 opening=true
 const host=root.querySelector('.workshop')
 try{
   host?.classList.add('firing');sound.fx('letter')
   const {rolls}=await transact({type:'pull',n:+n})
   if(!host?.isConnected||!rolls)return
   const best=[...rolls].sort((a,b)=>Number(a.owned)-Number(b.owned)||ROSTER[b.id].rarity-ROSTER[a.id].rarity)[0]
   go('reveal',{type:'summon',unit:fromBook(S.p,best.id),rolls,best})
 }finally{opening=false;host?.classList.remove('firing')}
})
const calls={merge:['ได้ลูกผสมแล้ว!','New hybrid!'],forge:['สร้างตัวละครสำเร็จ!','Courier created!'],summon:['ได้ตัวละครใหม่!','New courier!'],evolve:['เปลี่ยนร่างสำเร็จ!','Evolved!'],hire:['ยินดีต้อนรับ!','Welcome aboard!']}
const engineNames={record:['ตัวอย่างที่บันทึกไว้','Recorded example'],model:['AI เลือกให้','AI design'],cache:['ใช้แบบเดิมจาก AI','Saved AI design'],local:['สร้างในเครื่อง','On device']}
// Never store or echo the prompt. The local projection is a second bounded
// classification and only lives for the duration of the reveal screen.
on('ink-decisions',()=>{
 const data=S.args[0]
 if(S.view!=='reveal'||data?.type!=='forge')return
 inkDecisions(data)
})
function inkValues(){
 const nature=v=>t(...NATURES.find(a=>a[0]===v.mood).slice(1))
 return [
  [t('สัตว์','Animal'),v=>tr(kindLabels[v.kind])],
  [t('หน้าที่','Role'),v=>tr(ROLES[v.role].name)],
  [t('นิสัย','Nature'),nature],
  [t('สกิล','Skill'),v=>tr(TALENTS[v.skill].name)]
 ]
}
function inkSummary(data){
 const {unit:u,draft:d,engine}=data
 if(!d||!['model','cache'].includes(engine))return ''
 const values=inkValues()
 const i=[1,3,0,2].find(n=>values[n][1](u)!==values[n][1](d))
 const note=i===undefined?t('ตรงกับตัวอย่างทั้ง 4 ข้อ','Matches preview'):t('ตัวอย่าง','Preview')+' '+values[i][1](d)
 const from=i===undefined?note:note+' → '+values[i][1](u)
 return html`<button type="button" class="ink-shift" data-do="ink-decisions" aria-label="${esc(t(...engineNames[engine])+' '+from+' '+t('ดูรายละเอียด','Compare details'))}" aria-haspopup="dialog">
   <span class="ink-change">${i===undefined?note:html`<span>${note}</span>${icon('next')}<b>${values[i][1](u)}</b>`}</span><span class="badge ink-reason">${icon('info')}${t(...engineNames[engine])}</span>
 </button>`
}
export function inkDecisions(data){
 const {unit:u,draft:d,engine}=data
 const recognized=engine==='record'?t('ลองเทียบว่าเมื่อเจอคำว่า “พันแผล” เกมกับ DeepSeek เลือกสกิลต่างกันยังไง ตัวอย่างนี้มาจากเกมวันที่ 15 ธ.ค. 2569','In a live run on 15 Dec 2026, DeepSeek interpreted a Thai request for an owl who bandages friends.'):
  engine==='model'?t('DeepSeek เลือกจากคำบรรยายของคุณ แล้วเกมตรวจอีกครั้ง','DeepSeek interpreted this sentence. The game checked its choices.'):
  engine==='cache'?t('เกมใช้แบบที่ DeepSeek เคยเลือกให้คำบรรยายนี้ แล้วตรวจอีกครั้ง','The game rechecked a saved DeepSeek design for this sentence.'):
  t('เกมเลือกสกิลจากคำที่รู้จักในเครื่อง ใช้ชุดสกิลเดียวกับ AI','The game matched your words with skills on this device.')
 const values=inkValues()
 const learned=engine!=='local'
 const changed=values.some(([,label])=>label(d)!==label(u))
 dialog(t('เกมเลือกสกิลยังไง','How we picked your courier'),html`
  <div class="row"><b class="flex">${icon('forge')} ${t(...engineNames[engine])}</b>${unitLabel(u)}</div>
  <p class="small">${recognized}${data.job?html` <b>${t('สาย','Role ')}${jobTitle(data.job)}</b>`:''}</p>
  <table class="ink-options"><thead><tr><th>${t('ตัวเลือก','Detail')}</th>${learned?html`<th>${t('ตัวอย่าง','Preview')}</th>`:''}<th>${t('ผลที่ได้','Result')}</th></tr></thead>
    <tbody>${values.map(([key,value])=>html`<tr><th>${key}</th>${learned?html`<td>${value(d)}</td>`:''}<td class="${learned&&value(d)!==value(u)?'ink-diff':''}">${value(u)}</td></tr>`).join('')}</tbody></table>
  ${learned&&!changed?html`<p class="small muted">${t('ผลที่ได้ตรงกับตัวอย่างทั้ง 4 ข้อ','Both designs agree on these four choices.')}</p>`:''}
  <div class="sheet stack">
   <b>${tr(TALENTS[u.skill].name)} (${t('1 ใน 4 สกิล','1 of 4 skills')})</b>
   <p>${tr(trainingDetail(u).desc)}</p>
   <p class="flex">${icon('bolt')} ${t('ใช้พลังงาน ','Energy ')}${u.cost} ${icon('time')} ${t('รอ ','Wait ')}${u.cd}${t(' วิ','s')}</p>
   <p class="small muted">${t('เกมเป็นคนกำหนดค่าพลังและเวลารอ การพิมพ์ตัวเลขในคำบรรยายไม่มีผล','The game sets stats and cooldowns. Numbers in a prompt grant no extra power.')}</p>
  </div>
  ${button('close',engine==='record'?t('กลับไปดูด่านวันนี้','Back to daily challenge'):t('กลับไปดูตัวละคร','Back to courier'),'gold','check')}`)
}
view('reveal',data=>{
 const {type,unit:u,engine,rolls,best}=data
 const forge=type==='forge',ev=type==='evolve',merged=type==='merge'
 const cue=cueFor(u)
 const captain=S.judge?t('เป็นหัวหน้าทีมแล้ว','Your new captain'):html`<span class="ink-lead">${t('เป็นหัวหน้าทีมแล้ว','Your new captain')} <button type="button" data-do="keep-team">${icon('replay')}${t('ใช้ทีมเดิม','Restore team')}</button></span>`
 const next=forge||merged?button('launch:campaign:0:0:forge',t('เล่นด่าน 1–1','Play stage 1–1'),'punch gold','send'):button('go:person:'+u.id,t('ดูตัวละคร','View courier'),'gold punch','team')
 const name=best?.owned?t('ได้ตัวซ้ำ รับของแทน!','Duplicate rewards!'):t(...calls[type])
 const list=rolls?.length>1?html`<div class="reveal-list">${rolls.map(r=>html`<button data-do="go:person:${r.id}">${avatar(ROSTER[r.id])}<small>${r.owned?t('ซ้ำ','Owned'):t('ใหม่','New')}</small></button>`).join('')}</div>`:''
 const perks={}
 for(const r of rolls||[])if(r.bonus)for(const [k,v] of Object.entries(r.bonus))perks[k]=(perks[k]||0)+v
 present('reveal reveal-'+type,html`<div class="rays"></div><div class="twinklers">${Array.from({length:16},(_,i)=>html`<b style="--x:${(i*17)%98}%;--y:${(i*43)%93}%;animation-delay:-${i*.14}s">${icon('sparkle')}</b>`).join('')}</div>
 <div class="reveal-host scroll"><div class="reveal-grid">
 <div class="reveal-hero"><h1>${name}</h1><div class="new-actor">${unitCanvas(u,'showcase')}<div class="floor-shine"></div></div>
 <button class="hero-say" data-do="bark:${u.id}" aria-label="${t('ฟังเสียง','Listen')} ${esc(sound.line(cue))}">${icon('sound')}${esc(sound.line(cue))}</button></div>
 <div class="reveal-text panel stack"><div class="row"><h2>${esc(tr(u.name))}</h2>${unitLabel(u)}</div>
 ${merged?lineage(S.p,u.id):forge&&inkSummary(data)||html`<div class="row"><span class="rarity rank-${u.rarity}">${stars(u.rarity,u.rarity)}${tr(rankTitle[u.rarity])}</span>${forge?html`<button type="button" class="badge ink-reason" data-do="ink-decisions" aria-label="${t(...engineNames[engine])} ${t('ดูวิธีเลือกสกิล','See how this skill was chosen')}">${icon('info')}${t(...engineNames[engine])}</button>`:ev?badge('crown',t('ร่างพิเศษ','Evolved')):''}</div>`}
 ${forge?matchedText(data.match):''}
 ${merged?html`<div class="merge-traits"><b>${tr(TALENTS[u.skill].name)}</b><span>HP ${u.hp}</span><span>${t('โจมตี','ATK')} ${u.atk}</span></div>${captain}${familyActions(u.id)}`:html`<p><b>${tr(TALENTS[u.skill].name)}</b> ${tr(trainingDetail(u).desc)}</p>`}
 ${forge?html`<p class="muted small">${esc(tr(displayBio(u)))} ${captain}</p>`:''}
 ${list}${Object.keys(perks).length?html`<div class="reward-line">${coins(perks)}</div>`:''}
 ${next}<div class="row">${merged?button('go:merge',t('ผสมต่อ','Merge again'),'grow frost','sparkle'):forge||ev?button('go:notary:'+u.id,S.judge?t('ตัวอย่างใบรับรอง','Sample certificate'):t('ใบรับรอง KUB','KUB certificate'),'grow frost','kub'):button('go:summon',t('เปิดอีก','Open more'),'grow','summon')}
 ${button('go:home',t('หน้าหลัก','Home'),'grow','','data-back')}</div>
 </div></div></div>`)
 sound.fx(forge||merged?'forge':ev?'evolve':'summon');sound.voice(cue,{force:true})
 motion()
})
on('keep-team',()=>{
 const data=S.args[0]
 if(S.judge||S.view!=='reveal'||!data?.previous||data.unit.id!==S.p.team[0])return
 const old=fromBook(S.p,data.previous[0])
 dialog(t('กลับไปใช้ทีมเดิม','Restore the previous team'),html`
   <div class="row keep-crew">${data.previous.map(id=>faceOf(fromBook(S.p,id))).join('')}</div>
   <p>${esc(tr(old.name))}${t(' จะกลับมาเป็นหัวหน้า ส่วน',' will lead again. ')}${esc(tr(data.unit.name))}${t(' จะยังอยู่ในสมุดสะสม เพิ่มเข้าทีมได้ทุกเมื่อ',' stays in your collection.')}</p>
   <div class="row">${button('close',t('ยกเลิก','Cancel'),'grow')}${button('keep-confirm',t('ใช้ทีมเดิม','Restore team'),'grow gold','team')}</div>`)
})
on('keep-confirm',async()=>{
 const data=S.args[0]
 if(S.judge||S.view!=='reveal'||!data?.previous||data.unit.id!==S.p.team[0]||data.restoring)return
 data.restoring=true
 try{
   await transact({type:'team',ids:data.previous})
   if(S.view==='reveal'&&S.args[0]===data){sound.fx('switch');go('home');toast(t('กลับมาใช้ทีมเดิมแล้ว','Previous team restored'))}
 }finally{data.restoring=false}
})
on('bark',id=>{const u=fromBook(S.p,idOf(id));sound.voice(cueFor(u),{force:true});if(u.instrument)sound.motif(u.instrument,.073);if(S.view!=='reveal')toast(sound.line(cueFor(u)))})
