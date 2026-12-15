import {S,$,go,view,on,handlers,html,esc,icon,t,tr,present,button,round,avatar,dialog,sound,toast,local,save,close,stars} from './ui.js'
import {request,sessionRequest} from './net.js'
import {HZ,replay,result} from './battle.js'
import {flightPlan} from './director.js'
import {relayConfig,passId} from './express-core.js'
import {rehearsal} from './express-archive.js'
import {drawQR} from './invite.js'
import {eventScore} from '../event-score.js'
import {dayNumber,dayString} from './events.js'
import {walletDialog} from './express-wallet.js'

const short=value=>value.slice(0,8)+'…'+value.slice(-6)
const jump=(url,label)=>html`<a class="ex-jump" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a>`
const seconds=ticks=>(ticks/HZ).toFixed(1)+t(' วิ','s')
const raceTime=ticks=>(ticks/HZ).toFixed(2)+t(' วิ','s')
function raceResult(rival,leg,res){
 if(!rival||rival.leg!==leg||res.outcome!=='win')return ''
 const diff=res.ticks-rival.ticks
 const outcome=diff===0?t('ทำเวลาได้เท่ากัน!','You tied!'):
   diff<0?t('เร็วกว่า ','You beat it by ')+raceTime(-diff):t('ช้ากว่า ','You were ')+raceTime(diff)+t('',' slower')
 return html`<p class="ex-fine ex-race-result">${outcome}</p>`
}
const isResult=()=>S.view==='ex-result'
const here=run=>isResult()&&S.args[0]===run
const historyKey='express-last'
const book=()=>[local(historyKey+'0',null),local(historyKey+'1',null)].map(x=>passId(x?.id)?x:null)
const last=id=>location.origin+'/?express='+id
let pending=null,loaded=null,validUntil=0
async function getBoard(){
 if(!navigator.onLine)throw Error('offline')
 if(loaded&&validUntil>Date.now()&&loaded.kub.day===new Date(Date.now()+25200000).toISOString().slice(0,10))return loaded
 if(!pending){
  const first=window.postwingBoard
  delete window.postwingBoard
  pending=(first||request({op:'express'},14000)).then(packet=>{
   if(!packet?.board?.pass)throw Error('offline')
   loaded=packet.board;validUntil=Date.now()+90000;return loaded
  }).finally(()=>{pending=null})
 }
 return pending
}
function header(back='go:home'){
 return html`<header class="ex-head">${button(back,'<span class="sr">'+t('กลับ','Back')+'</span>','back','next','data-back')}
 <img class="ex-brand" src="/art/wordmark.svg" alt="POSTWING"><div class="flex">
 <button class="chip" data-do="language:${t('en','th')}">${t('EN','ไทย')}</button>${round('settings',t('ตั้งค่า','Settings'),'gear')}</div></header>`
}
const frame=(body,back)=>present('express scroll',html`${header(back)}<div class="ex-wrap">${body}</div>`)
const rankButton=()=>button('ex-ranks',t('อันดับรายวัน','Daily ranks'),'ex-ranking','trophy')
const loading=label=>frame(html`<div class="ex-loading" role="status">${avatar(0,'dispatch')}<h2>${label}</h2>${button('ex-archive',t('ซ้อมแบบออฟไลน์','Practice offline'),'frost','play')}</div>`)
view('express',(id=null,leg=0)=>{
 if(id==='1'&&new URLSearchParams(location.search).get('ranks')==='1')return go('ex-ranks',{leg:0})
 const proof=passId(id)
 loading(proof?t('กำลังตรวจผลการเล่น…','Checking the score…'):t('กำลังโหลดด่านวันนี้…','Loading today’s stage…'))
 const el=document.querySelector('.ex-loading')
 if(proof){
  request({op:'express-check',id},16000).then(ticket=>{
   if(!el.isConnected)return
   const {record}=ticket,config=relayConfig(record,record.replay.leg)
   const r=result(replay(config,record.replay.inputs))
   if(r.digest!==record.replay.result.digest)throw Error('proof')
   go('ex-result',{board:{...record,pass:ticket.pass},config,leg:record.replay.leg,res:r,ticket,shared:true,inputs:record.replay.inputs})
  }).catch(()=>{if(el.isConnected)frame(html`<div class="ex-loading"><h2>${t('เปิดผลการเล่นไม่ได้','Couldn’t verify this score')}</h2><p>${t('เช็กอินเทอร์เน็ตและลิงก์อีกครั้ง ลิงก์ใช้ได้ 31 วัน','Check your connection and link. Links last 31 days.')}</p>${button('go:express:'+id,t('ลองอีกครั้ง','Try again'),'gold','replay')}${button('go:express',t('ไปด่านวันนี้','Today’s stage'),'frost','play')}</div>`)})
  return
 }
 getBoard().then(board=>{if(el.isConnected)go('ex-board',board,+leg===1?1:0,false)})
 .catch(()=>{if(el.isConnected)go('ex-board',rehearsal,0,true)})
})
on('ex-archive',()=>go('ex-board',rehearsal,0,true))
on('ex-ranks',()=>{
 const leg=isResult()?S.args[0].leg:S.args[1]
 const day=isResult()&&!S.args[0].practice?S.args[0].board.kub.day:undefined
 go('ex-ranks',{leg,day,back:[S.view,...S.args]})
})
on('ex-ranks-back',()=>go(...(S.args[0].back||['express'])))
on('ex-ranks-leg',n=>go('ex-ranks',{...S.args[0],leg:+n}))
on('ex-ranks-play',()=>go('express',null,S.args[0].leg))
const rankRequests=new Map()
function fetchRanks(day){
 if(!rankRequests.has(day)){
  const fetch=request({op:'express-ranks',day},10500).then(p=>p.ranks).catch(()=>null).finally(()=>rankRequests.delete(day))
  rankRequests.set(day,fetch)
 }
 return rankRequests.get(day)
}
on('ex-ranks-refresh',()=>{
 const state=S.args[0]
 if(!state.ranks?.rows)return go('ex-ranks',{...state,ranks:null})
 state.refreshing=true
 state.stale=false
 updateRanks(state)
})

const rankDate=day=>new Intl.DateTimeFormat(t('th-TH','en-GB'),{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}).format(new Date(day))
function rankDates({today,venue,day}){
 const options=[]
 const current=dayNumber(Date.parse(today))
 for(let n=current;n>=current-30&&dayString(n)>=venue;n--)options.push(dayString(n))
 if(!options.includes(venue))options.push(venue)
 if(options.length===1)return html`<b>${rankDate(day)}</b>`
 return html`<select id="ex-rank-day" aria-label="${t('วันที่ของด่าน','Route date')}">
 ${options.map(d=>html`<option value="${d}" ${day===d?'selected':''}>${rankDate(d)}${d===today?t(' (วันนี้)',' (Today)'):d===venue?t(' (วันงาน)',' (Event day)'):''}</option>`).join('')}
 </select>`
}
function rankGroup(rows,showCourse){
 const {guided,assisted,course,helper}=rows[0]
 return html`<section class="ex-division">
 <h2>${guided?t('มีคำแนะนำ','With tips'):t('เล่นอิสระ','Free play')}
 <span class="ex-assist-tag">${assisted&&Number.isInteger(helper)?avatar(helper,'dispatch',false):''}${assisted?t('ใช้ตัวช่วย','Assist'):t('ไม่ใช้ตัวช่วย','No assist')}</span>
 ${showCourse?html`<small>${t('ด่าน','Course')} ${esc(course.slice(2,8))}</small>`:''}</h2>
 <ol>${rows.map(({id,score,ticks,rank,txHash})=>html`<li>
 <b class="ex-place">#${rank}</b>
 <div class="ex-run"><strong>${score.toLocaleString('en-US')} <small>${t('คะแนน','pts')}</small></strong>
 <span>${raceTime(ticks)}</span></div>
 <div class="ex-run-id">${t('เที่ยว ','Flight ')}${esc(id.slice(0,6))}
 ${jump('https://kubscan.com/tx/'+txHash,'KUB Scan')}</div>
 ${button('go:express:'+id,t('ท้าแข่ง','Race'),'gold','play')}
 </li>`).join('')}</ol></section>`
}
function rankList({ranks,leg,refreshing,stale}){
 if(!ranks||ranks.status==='unavailable')return html`<div class="ex-empty" role="status">
 <h2>${t('ยังตรวจอันดับบน KUB ไม่ได้','KUB ranks unavailable')}</h2>
 <p>${t('ลองใหม่อีกครั้ง หรือเล่นด่านวันนี้ได้เลย','Retry in a moment or play today’s stage.')}</p>
 ${button('ex-ranks-refresh',t('ลองอีกครั้ง','Retry'),'frost','replay')}</div>`
 const rows=ranks.rows.filter(r=>r.leg===leg)
 const groups=[]
 for(const row of rows){
  if(row.rank===1)groups.push([])
  groups[groups.length-1].push(row)
 }
 const multiple=new Set(rows.map(r=>r.course)).size>1
 const partial=ranks.status==='partial'
 return html`${groups.map(group=>rankGroup(group,multiple)).join('')}
 ${!rows.length&&!partial?html`<div class="ex-empty"><h2>${t('ยังไม่มีคะแนนในขานี้','No ranked flights yet')}</h2>
 ${ranks.day===ranks.today?html`<p>${t('เล่นให้ชนะแล้วบันทึกคะแนนบน KUB เพื่อขึ้นอันดับ มีค่าธรรมเนียม','Win a flight and save it on KUB to enter. Gas applies.')}</p>`:''}</div>`:''}
 ${partial?html`<p class="ex-fine" role="status">${t('ยังตรวจคะแนนไม่ครบ อันดับอาจเปลี่ยนได้','More blocks to check. Ranks may change.')}</p>`:''}
 ${ranks.missing?html`<p class="ex-fine">${t('ไม่นับเที่ยวที่ตรวจรีเพลย์ไม่ได้ ','Unverified replays excluded ')}(${ranks.missing})</p>`:''}
 ${stale?html`<p class="ex-fine ex-rank-stale" role="status">${t('อัปเดตไม่ได้ แสดงอันดับที่ตรวจไว้ก่อนหน้า','Update failed. Showing the last verified ranks.')}</p>`:''}
 <div class="ex-rank-meta"><span>${t('ตรวจถึงบล็อก ','Checked through block ')}${ranks.through}</span>
 ${button('ex-ranks-refresh',refreshing?t('กำลังตรวจ…','Checking…'):stale?t('ลองอีกครั้ง','Retry'):partial?t('ตรวจต่อ','Check more'):t('รีเฟรช','Refresh'),'','replay',refreshing?'disabled aria-busy="true"':'')}</div>`
}
function updateRanks(state){
 const list=$('ex-rank-list')
 list.innerHTML=rankList(state)
 if(!state.refreshing)return
 fetchRanks(state.day).then(result=>{
  if(!list.isConnected)return
  state.refreshing=false
  state.stale=!result?.rows||result.day!==state.day||result.status==='unavailable'
  if(!state.stale){
   const rollover=state.ranks.today!==result.today
   state.ranks=result
   if(rollover)return go('ex-ranks',state)
  }
  list.innerHTML=rankList(state)
 })
}
view('ex-ranks',state=>{
 const {leg,ranks}=state
 if(!ranks){
  frame(html`<div class="ex-loading" role="status">${avatar(0,'dispatch')}<h2>${t('กำลังตรวจอันดับบน KUB…','Checking KUB scores…')}</h2>
  ${button('ex-ranks-play',t('เล่นด่านวันนี้','Play today’s stage'),'gold','play')}</div>`,'ex-ranks-back')
  const el=document.querySelector('.ex-loading')
  fetchRanks(state.day).then(result=>{
   if(!el.isConnected)return
   go('ex-ranks',{...state,day:result?.day??state.day,ranks:result||{status:'unavailable'}})
  })
  return
 }
 frame(html`<article class="ex-card ex-rank-card">
 <div class="ex-postcard">
 <img class="ex-sky" alt="" src="/art/postcard.webp">
 <div class="ex-land"><div>${icon('kub')} KUB MAINNET</div>
 <h1>${t('อันดับรายวัน','Daily ranks')}</h1></div>
 <div class="ex-stamp">${icon('trophy')}</div>
 </div>
 <div class="ex-pad">
 ${ranks.day?html`<div class="ex-rank-date">${rankDates(ranks)}<span>${t('เวลาไทย','Bangkok time')}</span></div>`:''}
 <div class="ex-legs">${[t('ขาไป','Outbound'),t('ขากลับ','Return')].map((name,i)=>html`<button data-do="ex-ranks-leg:${i}" aria-pressed="${leg===i}">${name}</button>`).join('')}</div>
 ${ranks.archive?html`<p class="ex-fine">${t('ย้อนหลังเฉพาะเที่ยววันงานที่เก็บใบคะแนนไว้','Archive of the event flight with a preserved ticket.')}</p>`:''}
 <div id="ex-rank-list"></div>
 ${button('ex-ranks-play',t('เล่นด่านวันนี้','Play today’s stage'),'gold','play')}
 <details><summary>${t('วิธีจัดอันดับ','How ranking works')}</summary>
 <p>${t('จัด 10 อันดับแรกตามคะแนนของแต่ละด่าน แยกขา การเล่นตามคำแนะนำ และการใช้ตัวช่วย คะแนนเท่ากันดูเวลาในเกมที่สั้นกว่า','Top 10 per course by score, then fastest game time. Each leg, tips mode and Assist choice ranks separately.')}</p>
 <p>${t('ใช้วันที่ของด่านตามเวลาไทย นับเที่ยวเดียวแม้มีหลายตรา ผู้บันทึกอาจไม่ใช่คนเล่น ไม่มีรางวัล','We use the route date in Bangkok. Each flight counts once, including all seals. Anyone can submit a score. No prizes.')}</p>
 <p>${t('รอ 3 การยืนยันบน KUB อัปเดตทุก 30 วินาทีเมื่อเปิดดู','Scores need 3 confirmations on KUB. Refresh after 30 seconds for new flights.')}</p></details>
 </div></article>`,'ex-ranks-back')
 updateRanks(state)
 $('ex-rank-day')?.addEventListener('change',e=>go('ex-ranks',{...state,day:e.target.value,ranks:null,refreshing:false,stale:false}))
})
on('ex-refresh',()=>{validUntil=0;go('express')})
const pair=(n,what,id,source,helper)=>html`<button class="ex-stop ex-s${n}" data-do="ex-info:${n}"><i>${helper?avatar(helper,'dispatch',false):n===1?icon('kub'):n===2?'<svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true"><path fill="currentColor" d="M6 5H29L25 10H2ZM2 13H25L29 18H6ZM6 21H29L25 26H2Z"/></svg>':icon('helper')}</i>
 <strong>${what}</strong><small>${esc(id)}</small>${source==='archive'?'<em>'+t('ข้อมูลเก่า','Archive')+'</em>':''}</button>`
function line(board,helper){
 const {kub,sol,usdt}=board
 return html`<div class="ex-line">${pair(1,'KUB Mainnet','#'+kub.number,kub.source)}${pair(2,'Solana','#'+sol.slot,sol.source)}${pair(3,'USDT',helper?t('ตัวช่วยฟรี','Free Assist'):t('ไม่มีตัวช่วย','No helper'),usdt.source,helper)}</div>`
}
function flightCard(board,config,leg,practice,summary){
 const s=config.stage,helper=config.helper,win=summary?.res.outcome==='win'
 const b=board.kub
 return html`<div class="ex-postcard">
 <img class="ex-sky" alt="" fetchpriority="high" src="/art/${s.island===0?'postcard':'isle'+s.island}.webp">
 <div class="ex-ribbon">${icon('send')} ${practice?t('รอบซ้อม','Practice'):new Intl.DateTimeFormat(t('th-TH','en-GB'),{timeZone:'UTC',day:'numeric',month:'short'}).format(new Date(b.day+'T00:00:00Z'))}</div>
 <div class="ex-stamp">${avatar(helper||0,'dispatch')}<span>${leg?'02':'01'}</span></div>
 <div class="ex-land"><div>${leg?'SOLANA → KUB':'KUB → SOLANA'}</div>
 <h1>${summary?.shared?t('เวลาที่ต้องเอาชนะ','Time to beat'):summary?(win?t('ส่งครบแล้ว!','Delivered!'):t('ยังไม่ผ่านด่าน','Stage failed')):t('ไปรษณีย์สองฟ้า','Twin Sky Express')}</h1>

 </div></div>`
}
function hero(board,config,leg,practice,summary){
 return html`<div class="ex-atlas">${flightCard(board,config,leg,practice,summary)}
 ${line(board,config.helper)}</div>`
}
view('ex-board',(board,leg,practice,rival=null)=>{
 let config
 try{config=relayConfig(board,leg)}catch{
  frame(html`<div class="ex-loading"><h2>${t('ด่านนี้ยังเล่นไม่ได้','Stage unavailable')}</h2>${button('ex-archive',t('เล่นด่านฝึกแทน','Play a practice stage'),'gold','play')}</div>`);return
 }
 const s=config.stage,saved=book()
 frame(html`<article class="ex-card">
 ${hero(board,config,leg,practice)}
 <div class="ex-pad">
 <div class="ex-legs">${[t('ขาไป','Outbound'),t('ขากลับ','Return')].map((name,i)=>html`<button data-do="ex-leg:${i}" aria-pressed="${leg===i}">${saved[i]?.day===board.kub.day?'✓ ':''}${name}</button>`).join('')}</div>
 <div class="ex-goal"><h2>${t('ส่งจดหมาย ','Deliver ')}${s.target}${t(' ฉบับ',' letters')}${s.boss!=null?t(' และปราบบอส',' and beat the boss'):''}</h2>
 <span>${rival?.leg===leg?t('เป้าหมาย ','Beat ')+raceTime(rival.ticks):tr(s.name)}</span></div>
 <p class="ex-coach">${rival?.leg===leg?t('เลือก “เล่นอิสระ” เพื่อแข่งกับเวลา หรือเล่นตามคำแนะนำเพื่อฝึกก่อน','Choose Free play to race the clock or Play with tips to practice.'):t('แตะตัวละครให้ข้ามสะพาน แต่ละตัวที่ถึงอีกฝั่งจะส่งจดหมายได้ 1 ฉบับ','Tap a courier to send them across the bridge. Each crossing delivers one letter.')}</p>
 <div class="ex-buttons">
 ${button('ex-fly:guide',t('เล่นตามคำแนะนำ','Play with tips'),'gold punch','play')}
 ${button('ex-fly:free',t('เล่นอิสระ','Free play'),'frost','compass')}</div>
 <div class="ex-fine">${practice?t('รอบซ้อมจะไม่บันทึกคะแนน','Practice scores won’t be saved.'):t('เล่นฟรี ไม่ต้องเชื่อมกระเป๋า','Play for free. No wallet needed.')}</div>
 ${practice?button('ex-refresh',t('เชื่อมต่อใหม่','Reconnect'),'','replay'):''}
 <div class="ex-links ex-quiet">${button('ex-info:0',t('วิธีเล่น','How to play'),'','sparkle')}
 ${rankButton()}${button('ex-history',t('ประวัติ','History'),'','stamp')}</div>
 </div></article>
 <div class="ex-rail">${button('go:forge',t('สร้างตัวละคร','Create'),'navy','forge')}${button('go:merge',t('ผสมตัวละคร','Merge'),'navy','sparkle')}${button('go:home',t('หน้าหลัก','Home'),'navy','home')}</div>`)
 sound.music('home')
})
on('ex-history',()=>{
 const saved=book()
 dialog(t('ประวัติการเล่น','Recent scores'),html`<p>${t('เครื่องนี้เก็บผลล่าสุดของขาไปและขากลับ คุณเปิดดูและแชร์ผลได้ 31 วัน','This device keeps your last score for each route. Check or share it for 31 days.')}</p>
 ${saved.map((row,i)=>row?button('go:express:'+row.id,(i?'SOL → KUB':'KUB → SOL')+' '+esc(row.day),'gold','stamp'):html`<p class="muted">0${i+1} ${t('ยังไม่มีผลการเล่น','No score yet')}</p>`).join('')}`)
})
on('ex-leg',n=>go('ex-board',S.args[0],+n,S.args[2],S.args[3]))
on('ex-fly',mode=>{
 const [board,leg,practice,rival]=S.args,config=relayConfig(board,leg),guided=mode==='guide'
 const plan=guided?flightPlan(config):null
 handlers.get('warmPack')?.()
 sound.unlock()
 go('flight',{config,challenge:{kind:guided?'practice':'express',plan,label:leg?'SOL → KUB':'KUB → SOL',splits:[],
  back:['ex-board',board,leg,practice,rival],express:true,
  report({g,res,tip}){
   const run={board,leg,config,inputs:g.inputs,res,tip,practice,guided,rival}
   go('ex-result',run)
   if(!practice&&res.outcome==='win')void submit(run)
  }}})
})
async function submit(run){
 if(run.busy||run.shared||run.ticket?.seal||run.practice)return
 run.busy=true;run.failed=false
 if(here(run))renderStatus(run)
 try{
  const ticket=await sessionRequest({op:'express-finish',day:run.board.kub.day,route:run.board.sol.digest,pass:run.board.pass,leg:run.leg,inputs:run.inputs,digest:run.res.digest},17000)
  run.ticket=ticket
  if(ticket.seal)remember(ticket)
 }catch(e){run.failed=e.message}
 finally{run.busy=false;if(here(run))renderStatus(run)}
}
function remember({record}){
 save(historyKey+record.replay.leg,{id:record.id,day:record.kub.day})
}
on('ex-retry',()=>submit(S.args[0]))
function boardOf(){return isResult()?S.args[0].board:S.args[0]}
on('ex-info',n=>{
 const board=boardOf(),{kub,sol,usdt}=board,tx=usdt.transfer
 const config=relayConfig(board,isResult()?S.args[0].leg:S.args[1]),s=config.stage
 const source=x=>x.source==='archive'?t('ข้อมูลที่บันทึกไว้','Archive'):x.source==='cache'?t('ข้อมูลล่าสุดที่เก็บไว้','Saved copy'):x.source==='offline'?t('ยังตรวจไม่ได้','Unavailable'):'RPC'
 const evidence=(label,v)=>html`<div class="ex-fact"><b>${label}</b><span class="selectable">${esc(v)}</span></div>`
 if(n==='1')return dialog('KUB Mainnet (96)',html`<p>${t('ทุกคนได้เล่นบนเกาะเดียวกัน เกมเลือกเกาะจากบล็อกแรกของ KUB หลังเที่ยงคืนตามเวลาไทย','Everyone plays on the same island. The first KUB block after midnight in Bangkok determines which one.')}</p>
 ${jump(kub.url,'#'+kub.number+' '+source(kub))}${evidence('Block hash',kub.hash)}
 ${evidence(t('รหัส 8 ตัวแรกใช้เลือกเกาะ','How the first 8 characters pick the island'),kub.hash.slice(0,10)+' → '+kub.seed+' → '+(s.island+1))}
 ${button('ex-info:2',t('ดูวิธีเลือกศัตรู','How enemies are chosen'),'gold','next')}`)
 if(n==='2')return dialog('Solana Mainnet',html`<p>${t('เกมใช้รหัสบล็อกจาก KUB และ Solana กำหนดว่าศัตรูจะมาในลำดับไหน แล้วใช้ข้อมูลเดิมตรวจผลหลังจบเกม','The game uses block hashes from KUB and Solana to set the order of enemies. The server uses the same order to check your score.')}</p>
 ${jump(sol.url,'Slot '+sol.slot+' '+source(sol))}${evidence('Solana blockhash',sol.blockhash)}
 ${evidence('KUB + Solana',sol.digest)}${evidence(t('รหัสด่านและชื่อด่าน','Stage number and name'),sol.seed+' → '+tr(s.name))}
 ${button('ex-info:3',t('ดูวิธีเลือกตัวช่วย','How the assist works'),'gold','helper')}`)
 if(n==='3')return dialog('Bridged USDT on KUB',html`<p>${t('เกมใช้รหัส 2 ตัวท้ายจากรายการโอน USDT บน KUB เพื่อเลือกตัวช่วย ถ้ามีตัวช่วยให้แตะเรียกฟรีได้ 1 ครั้งต่อรอบ','The last two characters of a public USDT transfer ID pick the helper. When available, tap Assist once per round for free.')}</p>
 ${tx?html`${jump(tx.url,tx.amount+' USDT #'+tx.block+' '+source(usdt))}${evidence('Transfer',tx.tx)}
 <div class="ex-helper">${avatar(config.helper,'dispatch')}<b>0x${tx.tx.slice(-2)} → ${tr(config.helper.name)}</b></div>
 <p>${t('รายการนี้เป็นการโอนของคนอื่น คุณไม่ต้องจ่ายอะไร ถ้าถือ USDT อยู่แล้ว หลังชนะจะเซ็นรับลายซองพิเศษได้','You don’t pay for this transfer. If you hold Bridged USDT on KUB, you can sign a message after winning to get a gold seal.')}</p>`:t('ยังไม่พบรายการที่ยืนยันได้','No transfer verified for this round.')}
 ${jump(usdt.token.explorer,'KUB '+short(usdt.token.address))}`)
 if(n==='0')return dialog(t('วิธีเล่น','How to play'),html`<ol class="ex-rules">
  <li>${t('แตะตัวละครเพื่อส่งลงสนาม หรือเปิดออโต้ให้เกมส่งให้','Tap a courier to send them across, or turn on Auto to send them for you.')}</li>
  <li>${t('พอแถบเป็นสีเขียว ให้แตะกางโล่เพื่อสะท้อนการโจมตี','Tap Guard when the bar turns green to reflect the attack.')}</li>
  ${config.helper?html`<li>${t('แตะ “ตัวช่วย” เพื่อเรียก','Tap Assist to call ')}<b>${esc(tr(config.helper.name))}</b>${t('ฟรี 1 ครั้ง',' once for free.')}</li>`:''}
 </ol><p>${t('ถ้าเลือกเล่นตามคำแนะนำ เกมจะหยุดรอให้แตะปุ่มที่มีลูกศร','In Play with tips, the game waits for you to tap the button with the arrow.')}</p>
 ${button('close',t('กลับไปเลือกโหมด','Back to stage'),'gold','check')}
 ${button('ex-info:4',t('เกมเลือกด่านยังไง','How we choose the stage'),'','sparkle')}`)
 dialog(t('เกมเลือกด่านยังไง','How we choose the stage'),html`<p>${t('เกมให้บอตลองเล่นสองวิธี แล้วเลือกด่านที่บอตชนะเมื่อกดสกิลถูกจังหวะ แต่แพ้เมื่อเปิดออโต้อย่างเดียว','Two bots try the same stage. We choose a stage where the bot that times its skills wins and the one using only Auto loses.')}</p>
 ${evidence(tr(s.name)+' '+s.trials.length+t(' รอบ',' trials'),t('กดสกิล ','Timed skills ')+s.reference.timed.delivered+'/'+s.target+' Auto '+s.reference.idle.delivered+'/'+s.target)}
 ${evidence(t('เวลาที่บอตใช้เมื่อไม่เรียกตัวช่วย','Time without an assist'),seconds(s.reference.timed.ticks))}
 <p>${t('เราใช้ Codex ช่วยเขียนโค้ดอ่านข้อมูลและตรวจจับลายเซ็นปลอม','We used Codex to read blockchain data, replay each run and test for invalid signatures.')}</p>
 ${button('ex-info:1',t('ดูวิธีเลือกเกาะ','See how KUB picks the island'),'gold','kub')}`)
})
view('ex-result',run=>{
 const {board,config,leg,res,practice,tip,shared}=run
 const win=res.outcome==='win'
 const controls=html`<div class="ex-buttons">
 ${button(shared||!win?'ex-race':'ex-next',shared?t('เล่นด่านนี้','Play this stage'):win?(leg?t('เล่นขาไป','Outbound trip'):t('เล่นขากลับ','Return trip')):t('ลองอีกครั้ง','Try again'),'gold','play')}
 ${button('ex-watch',t('ดูรีเพลย์','Watch replay'),'frost','replay')}</div>`
 frame(html`<article class="ex-card">
 ${hero(board,config,leg,practice,run)}
 <div class="ex-pad">
 <div class="ex-stat">${stars(res.stars)}<b>${icon('send')} ${res.delivered}/${config.stage.target}</b><b>${icon('time')} ${shared||run.rival?.leg===leg?raceTime(res.ticks):seconds(res.ticks)}</b></div>
 ${raceResult(run.rival,leg,res)}
 ${win?'':html`<p>${esc(tr(tip))}</p>`}
 ${shared||!win?controls:''}
 <div id="ex-status" aria-live="polite"></div>
 ${!shared&&win?controls:''}
 ${!win||!tip?'':html`<p class="ex-fine ex-tip">${icon('sparkle')} ${esc(tr(tip))}</p>`}
 <div class="ex-links ex-quiet">${rankButton()}</div>
 </div></article>
 <div class="ex-rail">${button('go:express',t('ด่านวันนี้','Today’s route'),'navy','compass')}${button('go:merge',t('ผสมตัวละคร','Merge'),'navy','sparkle')}${button('go:home',t('หน้าหลัก','Home'),'navy','home')}</div>`,'go:express')
 renderStatus(run)
})
function renderStatus(run){
 const container=$('ex-status')
 if(!container)return
 const {ticket,practice,busy,res}=run
 if(res.outcome!=='win'){container.innerHTML=button('ex-info:0',t('วิธีเล่น','How to play'),'navy','sparkle');return}
 if(!ticket?.seal){
  const message=practice?t('รอบซ้อมจะไม่บันทึกคะแนน','Practice scores won’t be saved.'):busy?t('กำลังตรวจผล…','Checking the score…'):ticket?t('ตรวจคะแนนแล้ว แต่ยังออกใบรับรองไม่ได้ ลองตรวจอีกครั้ง','Score checked. Try again to get your certificate.'):run.failed==='guest'?t('อนุญาตให้เว็บใช้คุกกี้ แล้วกดตรวจอีกครั้ง','Enable cookies for the game and check again.'):run.failed==='expired'?t('หมดเวลารับใบรับรองของรอบนี้แล้ว ลองเล่นด่านวันนี้','This round expired. Try today’s stage.'):t('ยังตรวจคะแนนไม่ได้ อย่าเพิ่งปิดหน้านี้ ลองตรวจอีกครั้ง','Couldn’t verify this score. Keep this page open and try again.')
  container.innerHTML=html`<p class="ex-fact">${message}</p>${!practice&&!busy&&run.failed!=='expired'?button('ex-retry',t('ตรวจอีกครั้ง','Check again'),'','replay'):''}`
  return
 }
 const {seal,record,check,stamp}=ticket
 const rpc=check?.checkedByKUB??seal.checkedByKUB
 const onChain=record.id===eventScore.id&&seal.digest===eventScore.digest&&record.replay.result.score===eventScore.score
 const marks=record.marks||{}
 container.innerHTML=html`<div class="ex-cert ${marks.usdt?'ex-gilt':''} ${marks.sol?'ex-aurora':''}">
 <div class="ex-tally"><h2>${record.replay.result.score.toLocaleString('en-US')} <small>${t('คะแนน','pts')}</small></h2>
 <span>${record.replay.guided?t('มีคำแนะนำ','With tips'):t('เล่นอิสระ','Free play')}</span></div>
 <button class="ex-proof" data-do="ex-detail">${icon('stamp')} ${rpc?t('ตรวจลายเซ็นผ่าน KUB แล้ว','Signature verified via KUB'):t('ตรวจลายเซ็นในเครื่องแล้ว','Signature checked locally')} ${icon('next')}</button>
 <div class="ex-ink">${marks.sol?'Solana ':''}${marks.usdt?'USDT':''}</div>
 ${stamp?jump(stamp.url,stamp.confirmed?t('บันทึกแฮชแล้ว','Hash recorded'):t('รอยืนยันแฮช','Hash pending')):''}
 </div>
 <div class="ex-links">${button('ex-share',run.shared?t('แชร์ลิงก์','Share link'):t('ท้าเพื่อน','Challenge a friend'),'navy','send')}${button('ex-wallet',t('เพิ่มตราพิเศษ','Add a seal'),'','stamp')}</div>
 ${onChain?html`<a class="ex-record" href="https://kubscan.com/tx/${eventScore.txHash}" target="_blank" rel="noopener">${icon('kub')}${t('บันทึกแล้ว ดูใน KUB Scan','Score saved. View on KUB Scan')} ↗</a>`:
 html`<a class="ex-record" href="/kub.html?id=${record.id}">${icon('kub')}${t('บันทึกบน KUB (มีค่าธรรมเนียม)','Save score on KUB (gas fee)')}${icon('next')}</a>`}`
}
on('ex-next',()=>{const {leg,board,practice}=S.args[0];go('ex-board',board,1-leg,practice)})
on('ex-race',()=>{
 const {leg,board,practice,shared,ticket}=S.args[0]
 const pass=ticket?.pass||board.pass
 go('ex-board',{...board,pass},leg,!!practice||!!(shared&&!pass),shared?{leg,ticks:S.args[0].res.ticks}:S.args[0].rival)
})
on('ex-watch',()=>{
 const {config,inputs,res}=S.args[0]
 return handlers.get('watch')('signed',{config,inputs,result:res})
})
function keepTicket(ticket){
 remember(ticket)
 if(S.leaveShow)return
 const url=new URL(location.href)
 url.searchParams.set('express',ticket.record.id)
 history.replaceState(null,'',url)
}
on('ex-wallet',()=>{
 const run=S.args[0]
 if(!run.shared)keepTicket(run.ticket)
 walletDialog(run.ticket,ticket=>{
  run.ticket=ticket
  if(here(run)){keepTicket(ticket);close();renderStatus(run)}
  else remember(ticket)
 })
})
on('ex-detail',()=>{
 const {ticket}=S.args[0],{seal,record,stamp}=ticket
 const fields=[[t('จำนวนครั้งที่กด','Moves'),String(record.replay.inputs.length)+(record.replay.assisted?t(' ใช้ตัวช่วย',' with Assist'):'')],['EIP-712',seal.signer],['Digest',seal.digest],['Replay',record.replay.result.digest],['ID',record.id]]
 if(record.marks)for(const [k,v]of Object.entries(record.marks))fields.push([k.toUpperCase(),v.address])
 dialog(t('ใบรับรองคะแนน','Score details'),html`<p>${t('เกมจะเล่นซ้ำตามที่คุณกดเพื่อตรวจคะแนนและออกใบรับรอง ถ้าต้องการบันทึกคะแนนลง KUB ให้ยืนยันในกระเป๋าอีกครั้ง','The game replays your moves to verify the score and signs it. Saving it on KUB is a separate step that requires your wallet.')}</p>
 ${fields.map(([k,v])=>html`<div class="ex-fact"><b>${esc(k)}</b><span class="selectable">${esc(v)}</span></div>`).join('')}
 ${stamp?.confirmed?jump(stamp.url,'KUBSCAN '+short(stamp.txHash)):''}
 ${button('go:express:'+record.id,t('ตรวจซ้ำ','Check again'),'gold','replay')}${button('ex-file',t('ดาวน์โหลด JSON','Download JSON'),'','note')}`)
})
on('ex-file',()=>{
 const {record,seal,stamp}=S.args[0].ticket
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({record,seal,stamp},null,2)],{type:'application/json'}))
 a.download='postwing-'+record.id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
})
on('ex-share',()=>{
 const {record}=S.args[0].ticket,url=last(record.id)
 dialog(t('ท้าเพื่อน','Challenge a friend'),html`<p>${t('ให้เพื่อนสแกน QR เพื่อลองทำเวลาให้ดีกว่า ','Scan to beat ')}<b>${raceTime(record.replay.result.ticks)}</b></p><canvas width="328" height="328" class="ex-qr" id="ex-qr"></canvas>
 <p>${t('ทุกคนที่มีลิงก์ดูรีเพลย์และตราพิเศษได้ 31 วันนับจากวันที่เล่น','Anyone with the link can see the replay and seals for 31 days after the run.')}</p>
 <a class="ex-jump selectable" href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>
 ${button('ex-copy',t('คัดลอกลิงก์','Copy link'),'gold','send')}`)
 if(!drawQR($('ex-qr'),url))$('ex-qr').hidden=true
})
on('ex-copy',async()=>{
 const url=last(S.args[0].ticket.record.id)
 try{await navigator.clipboard.writeText(url);toast(t('คัดลอกลิงก์แล้ว','Link copied'))}
 catch{toast(t('กดค้างที่ลิงก์เพื่อคัดลอก','Hold the link to copy'))}
})
