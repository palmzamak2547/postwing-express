import {S,$,go,view,on,handlers,html,esc,icon,t,tr,present,button,round,avatar,dialog,sound,toast,local,save,close,stars} from './ui.js'
import {request,sessionRequest} from './net.js'
import {HZ,replay,result} from './battle.js'
import {flightPlan} from './director.js'
import {relayConfig,passId} from './express-core.js'
import {rehearsal} from './express-archive.js'
import {drawQR} from './invite.js'
import {walletDialog} from './express-wallet.js'

const short=value=>value.slice(0,8)+'…'+value.slice(-6)
const jump=(url,label)=>html`<a class="ex-jump" href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(label)} ↗</a>`
const seconds=ticks=>(ticks/HZ).toFixed(1)+t(' วิ','s')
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
const loading=label=>frame(html`<div class="ex-loading" role="status">${avatar(0,'dispatch')}<h2>${label}</h2>${button('ex-archive',t('ซ้อมแบบออฟไลน์','Practice offline'),'frost','play')}</div>`)
view('express',(id=null,leg=0)=>{
 const proof=passId(id)
 loading(proof?t('กำลังเล่นซ้ำเพื่อตรวจใบส่ง','Checking delivery replay'):t('กำลังจับคู่บล็อกสองฟ้า','Pairing sky routes'))
 const el=document.querySelector('.ex-loading')
 if(proof){
  request({op:'express-check',id},16000).then(ticket=>{
   if(!el.isConnected)return
   const {record}=ticket,config=relayConfig(record,record.replay.leg)
   const r=result(replay(config,record.replay.inputs))
   if(r.digest!==record.replay.result.digest)throw Error('proof')
   go('ex-result',{board:{...record,pass:ticket.pass},config,leg:record.replay.leg,res:r,ticket,shared:true,inputs:record.replay.inputs})
  }).catch(()=>{if(el.isConnected)frame(html`<div class="ex-loading"><h2>${t('ยังตรวจใบนี้ไม่ได้','Cannot verify this ticket')}</h2><p>${t('เช็กการเชื่อมต่อและรหัส ลิงก์มีอายุ 31 วัน','Check your connection and code. Links last 31 days.')}</p>${button('go:express:'+id,t('ลองอีกครั้ง','Try again'),'gold','replay')}${button('go:express',t('ไปสนาม','New flight'),'frost','play')}</div>`)})
  return
 }
 getBoard().then(board=>{if(el.isConnected)go('ex-board',board,+leg===1?1:0,false)})
 .catch(()=>{if(el.isConnected)go('ex-board',rehearsal,0,true)})
})
on('ex-archive',()=>go('ex-board',rehearsal,0,true))
on('ex-refresh',()=>{validUntil=0;go('express')})
const pair=(n,what,id,source,helper)=>html`<button class="ex-stop ex-s${n}" data-do="ex-info:${n}"><i>${helper?avatar(helper,'dispatch',false):n===1?icon('kub'):n===2?'<svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true"><path fill="currentColor" d="M6 5H29L25 10H2ZM2 13H25L29 18H6ZM6 21H29L25 26H2Z"/></svg>':icon('helper')}</i>
 <strong>${what}</strong><small>${esc(id)}</small>${source==='archive'?'<em>'+t('สำเนา','Archive')+'</em>':''}</button>`
function line(board,helper){
 const {kub,sol,usdt}=board
 return html`<div class="ex-line">${pair(1,'KUB Mainnet','#'+kub.number,kub.source)}${pair(2,'Solana','#'+sol.slot,sol.source)}${pair(3,'USDT',helper?tr(helper.name)+t(' ช่วยฟรี',' assist'):t('รอรายการ','No event'),usdt.source,helper)}</div>`
}
function flightCard(board,config,leg,practice,summary){
 const s=config.stage,helper=config.helper,win=summary?.res.outcome==='win'
 const b=board.kub
 return html`<div class="ex-postcard">
 <img class="ex-sky" alt="" fetchpriority="high" src="/art/${s.island===0?'postcard':'isle'+s.island}.webp">
 <div class="ex-ribbon">${icon('send')} ${practice?t('รอบซ้อม','Practice'):new Intl.DateTimeFormat(t('th-TH','en-GB'),{timeZone:'UTC',day:'numeric',month:'short'}).format(new Date(b.day+'T00:00:00Z'))}</div>
 <div class="ex-stamp">${avatar(helper||0,'dispatch')}<span>${leg?'02':'01'}</span></div>
 <div class="ex-land"><div>${leg?'SOLANA → KUB':'KUB → SOLANA'}</div>
 <h1>${summary?(win?t('ส่งสำเร็จ!','Delivered!'):t('อีกนิดเดียว','Try again')):t('ไปรษณีย์สองฟ้า','Twin Sky Express')}</h1>

 </div></div>`
}
function hero(board,config,leg,practice,summary){
 return html`<div class="ex-atlas">${flightCard(board,config,leg,practice,summary)}
 ${line(board,config.helper)}</div>`
}
view('ex-board',(board,leg,practice)=>{
 let config
 try{config=relayConfig(board,leg)}catch{
  frame(html`<div class="ex-loading"><h2>${t('เส้นทางนี้ยังไม่ผ่านการทดสอบ','Course not certified')}</h2>${button('ex-archive',t('ซ้อมด่านวันงาน','Event practice'),'gold','play')}</div>`);return
 }
 const s=config.stage,saved=book()
 frame(html`<article class="ex-card">
 ${hero(board,config,leg,practice)}
 <div class="ex-pad">
 <div class="ex-legs">${[t('ขาไป','Outbound'),t('ขากลับ','Return')].map((name,i)=>html`<button data-do="ex-leg:${i}" aria-pressed="${leg===i}">${saved[i]?.day===board.kub.day?'✓ ':''}${name}</button>`).join('')}</div>
 <div class="ex-goal"><h2>${t('ส่งจดหมาย ','Deliver ')}${s.target}${t(' ฉบับ',' letters')}</h2>
 <span>${tr(s.name)}</span></div>
 <p class="ex-coach">${t('กดตามแสง แล้วกางโล่ตอนแถบเขียว','Follow the glow. Guard on green.')}</p>
 <div class="ex-buttons">
 ${button('ex-fly:guide',t('เริ่มบิน','Guided flight'),'gold punch','play')}
 ${button('ex-fly:free',t('เล่นอิสระ','Free flight'),'frost','compass')}</div>
 <div class="ex-fine">${practice?t('รอบซ้อมไม่มีใบเซ็น','Practice flights are unsigned'):t('เล่นฟรี ไม่ต้องต่อกระเป๋า','Free to play without a wallet')}</div>
 ${practice?button('ex-refresh',t('เชื่อมต่อใหม่','Reconnect'),'','replay'):''}
 <div class="ex-links ex-quiet">${button('ex-info:0',t('เบื้องหลังด่าน','Route design'),'','sparkle')}
 ${button('ex-history',t('สมุดตรา','Stamp book'),'','stamp')}</div>
 </div></article>
 <div class="ex-rail">${button('go:forge',t('สร้างเพื่อน','AI forge'),'navy','forge')}${button('go:merge',t('ผสมเพื่อน','Merge'),'navy','sparkle')}${button('go:home',t('หน้าหลัก','Home'),'navy','home')}</div>`)
 sound.music('home')
})
on('ex-history',()=>{
 const saved=book()
 dialog(t('สมุดตราในเครื่องนี้','Stamps on this device'),html`<p>${t('เก็บใบล่าสุดของแต่ละเที่ยว เปิดตรวจซ้ำและส่งลิงก์ให้เพื่อนได้ 31 วัน','Latest ticket per route. Recheck and share it for 31 days.')}</p>
 ${saved.map((row,i)=>row?button('go:express:'+row.id,(i?'SOL → KUB':'KUB → SOL')+' '+esc(row.day),'gold','stamp'):html`<p class="muted">0${i+1} ${t('ยังไม่มีใบส่ง','No ticket yet')}</p>`).join('')}`)
})
on('ex-leg',n=>go('ex-board',S.args[0],+n,S.args[2]))
on('ex-fly',mode=>{
 const [board,leg,practice]=S.args,config=relayConfig(board,leg),guided=mode==='guide'
 const plan=guided?flightPlan(config):null
 handlers.get('warmPack')?.()
 sound.unlock()
 go('flight',{config,challenge:{kind:guided?'practice':'express',plan,label:leg?'SOL → KUB':'KUB → SOL',splits:[],
  back:['ex-board',board,leg,practice],express:true,
  report({g,res,tip}){
   const run={board,leg,config,inputs:g.inputs,res,tip,practice,guided}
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
 const source=x=>x.source==='archive'?t('สำเนาตรวจไว้','Archived evidence'):x.source==='cache'?t('แคช RPC','Cached RPC'):x.source==='offline'?t('ยังตรวจไม่ได้','Unavailable'):'RPC'
 const evidence=(label,v)=>html`<div class="ex-fact"><b>${label}</b><span class="selectable">${esc(v)}</span></div>`
 if(n==='1')return dialog('KUB Mainnet (96)',html`<p>${t('บล็อกแรกของวันตามเวลาไทยใช้เลือกเกาะ ทุกคนเริ่มด้วยสนามเดียวกัน','The first block after Bangkok midnight selects the same island for everyone.')}</p>
 ${jump(kub.url,'#'+kub.number+' '+source(kub))}${evidence('Block hash',kub.hash)}
 ${evidence(t('8 หลักแรก → ค่าเริ่มต้น → เกาะ','First 8 digits → seed → island'),kub.hash.slice(0,10)+' → '+kub.seed+' → '+(s.island+1))}
 ${button('ex-info:2',t('ดูผลจาก Solana','See Solana input'),'gold','next')}`)
 if(n==='2')return dialog('Solana Mainnet',html`<p>${t('จับคู่บล็อก KUB กับบล็อก Solana ที่ยืนยันแล้ว นำทั้งสองแฮชมาสร้างลำดับศัตรู ฝั่งเซิร์ฟเวอร์ใช้ข้อมูลชุดเดียวกันตรวจการเล่น','Pair the KUB block with a finalized Solana block. Their hashes set the waves and the server reproduces them.')}</p>
 ${jump(sol.url,'Slot '+sol.slot+' '+source(sol))}${evidence('Solana blockhash',sol.blockhash)}
 ${evidence('KUB + Solana',sol.digest)}${evidence(t('ค่าเริ่มต้นร่วม → ระลอก','Combined seed → waves'),sol.seed+' → '+tr(s.name))}
 ${button('ex-info:3',t('ดูผู้ช่วยจาก USDT','See USDT assist'),'gold','helper')}`)
 if(n==='3')return dialog('Bridged USDT on KUB',html`<p>${t('เมื่อพบรายการโอนจริงในสัญญาที่กำหนด ทุกคนเรียกผู้ช่วยได้หนึ่งครั้ง เลือกจากเลขท้ายแฮช ไม่มีการหักเงินในเกม','A verified transfer unlocks one free assist for every player. The last hash byte picks the courier. The game charges nothing.')}</p>
 ${tx?html`${jump(tx.url,tx.amount+' USDT #'+tx.block+' '+source(usdt))}${evidence('Transfer',tx.tx)}
 <div class="ex-helper">${avatar(config.helper,'dispatch')}<b>0x${tx.tx.slice(-2)} → ${tr(config.helper.name)}</b></div>
 <p>${t('รายการสาธารณะนี้ไม่ได้โอนให้เกม ผู้ถือ USDT เซ็นชื่อหลังชนะเพื่อรับลายซองพิเศษได้','This public transfer was not a payment to POSTWING. Holders can sign after winning to collect a special finish.')}</p>`:t('ยังไม่พบรายการที่ยืนยันได้','No verified event available.')}
 ${jump(usdt.token.explorer,'KUB '+short(usdt.token.address))}`)
 dialog(t('เบื้องหลังด่านวันนี้','Inside the route'),html`<p>${t('บอตลองเล่นสองแบบ ด่านจะผ่านเมื่อกดสกิลทันแล้วชนะ และออโต้ล้วนแพ้','The route director composes waves and tests two bots. A course qualifies when timed skills win and idle Auto loses.')}</p>
 ${evidence(tr(s.name)+' '+s.trials.length+t(' รอบ',' trials'),t('กดสกิล ','Timed ')+s.reference.timed.delivered+'/'+s.target+' Auto '+s.reference.idle.delivered+'/'+s.target)}
 ${evidence(t('เวลาบอตก่อนเรียกผู้ช่วย','Bot without assist'),seconds(s.reference.timed.ticks))}
 <p>${t('ทีมใช้ Codex เขียนตัวอ่านบล็อกและทดสอบการแก้ลายเซ็น','We used Codex to build three readers, test altered hashes and invalid signatures, and replay every input before signing.')}</p>
 ${button('ex-info:1',t('ตรวจบล็อกแรก','Inspect the first block'),'gold','kub')}`)
})
view('ex-result',run=>{
 const {board,config,leg,res,practice,tip,shared}=run
 const win=res.outcome==='win'
 frame(html`<article class="ex-card">
 ${hero(board,config,leg,practice,run)}
 <div class="ex-pad">
 <div class="ex-stat">${stars(res.stars)}<b>${icon('send')} ${res.delivered}/${config.stage.target}</b><b>${icon('time')} ${seconds(res.ticks)}</b></div>
 ${win?'':html`<p>${esc(tr(tip))}</p>`}
 <div id="ex-status" aria-live="polite"></div>
 <div class="ex-buttons">
 ${button(shared?'ex-race':win?'ex-next':'ex-race',shared?t('ลองสนามนี้','Try this route'):win?(leg?t('บินขาไป','Outbound'):t('บินขากลับ','Return flight')):t('ลองอีกครั้ง','Try again'),'gold','play')}
 ${button('ex-watch',t('ดูรีเพลย์','Replay'),'frost','replay')}</div>
 ${!win||!tip?'':html`<p class="ex-fine ex-tip">${icon('sparkle')} ${esc(tr(tip))}</p>`}
 </div></article>
 <div class="ex-rail">${button('go:express',t('สนามวันนี้','Today’s route'),'navy','compass')}${button('go:merge',t('ผสมเพื่อน','Merge'),'navy','sparkle')}${button('go:home',t('หน้าหลัก','Home'),'navy','home')}</div>`,'go:express')
 renderStatus(run)
})
function renderStatus(run){
 const container=$('ex-status')
 if(!container)return
 const {ticket,practice,busy,res}=run
 if(res.outcome!=='win'){container.innerHTML=button('ex-info:0',t('กลยุทธ์ผ่านด่าน','See strategy'),'navy','sparkle');return}
 if(!ticket?.seal){
  const message=practice?t('รอบซ้อมไม่มีใบเซ็น','Practice flights are unsigned'):busy?t('กำลังตรวจผล…','Checking your flight…'):ticket?t('ตรวจผลแล้ว ยังไม่มีใบเซ็น','Replay matched, signature unavailable'):run.failed==='guest'?t('เปิดคุกกี้ของเกม แล้วแตะลองตรวจอีกครั้ง','Enable cookies for the game and check again.'):run.failed==='expired'?t('ใบขึ้นบินหมดอายุแล้ว ลองสนามวันนี้เพื่อรับตรา','Boarding pass expired. Try today’s course again.'):t('เก็บผลในเครื่องแล้ว รอใบเซ็น','Saved locally, awaiting signature')
  container.innerHTML=html`<p class="ex-fact">${message}</p>${!practice&&!busy&&run.failed!=='expired'?button('ex-retry',t('ลองตรวจอีกครั้ง','Check again'),'','replay'):''}`
  return
 }
 const {seal,record,check,stamp}=ticket
 const rpc=check?.checkedByKUB??seal.checkedByKUB
 const marks=record.marks||{}
 container.innerHTML=html`<div class="ex-cert ${marks.usdt?'ex-gilt':''} ${marks.sol?'ex-aurora':''}">
 <div class="ex-tally"><h2>${record.replay.result.score.toLocaleString('en-US')} <small>${t('คะแนน','pts')}</small></h2>
 <span>${record.replay.guided?t('บินตามแสง','Guided'):t('เล่นอิสระ','Free flight')}</span></div>
 <button class="ex-proof" data-do="ex-detail">${icon('stamp')} ${rpc?t('ใบเซ็นนอกเชน ตรวจผ่าน KUB','Off-chain ticket checked via KUB'):t('ตรวจใบเซ็นในเครื่องแล้ว','Ticket verified locally')} ${icon('next')}</button>
 <div class="ex-ink">${marks.sol?'Solana ':''}${marks.usdt?'USDT':''}</div>
 ${stamp?jump(stamp.url,stamp.confirmed?t('บันทึกแฮชแล้ว','Hash recorded'):t('รอยืนยันแฮช','Hash pending')):''}
 </div>
 <div class="ex-links">${button('ex-share',t('ท้าเพื่อน','Challenge a friend'),'navy','send')}${button('ex-wallet',t('เพิ่มตรา','Add seal'),'','stamp')}</div>
 <a class="ex-record" href="/kub.html?id=${record.id}">${icon('kub')}${t('บันทึกบน KUB (เสียค่าแก๊ส)','Record on KUB (gas fee)')}${icon('next')}</a>`
}
on('ex-next',()=>{const {leg,board,practice}=S.args[0];go('ex-board',board,1-leg,practice)})
on('ex-race',()=>{
 const {leg,board,practice,shared,ticket}=S.args[0]
 const pass=ticket?.pass||board.pass
 go('ex-board',{...board,pass},leg,!!practice||!!(shared&&!pass))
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
 const fields=[[t('คำสั่ง','Commands'),String(record.replay.inputs.length)+(record.replay.assisted?' + USDT':'')],['EIP-712',seal.signer],['Digest',seal.digest],['Replay',record.replay.result.digest],['ID',record.id]]
 if(record.marks)for(const [k,v]of Object.entries(record.marks))fields.push([k.toUpperCase(),v.address])
 dialog(t('ตรวจใบส่ง','Inspect ticket'),html`<p>${t('เซิร์ฟเวอร์คำนวณผลใหม่จากคำสั่ง ลงนาม EIP-712 และใช้ eth_call ตรวจผู้ลงนามบน KUB เมื่อเชื่อมต่อได้','The server replays the inputs, signs EIP-712 data and checks the signer with KUB eth_call when available.')}</p>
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
 dialog(t('ส่งให้เพื่อนลอง','Challenge a friend'),html`<canvas width="328" height="328" class="ex-qr" id="ex-qr"></canvas>
 <p>${t('ทุกคนที่มีลิงก์ดูรีเพลย์และตราได้ 31 วัน','Anyone with this link can view the replay and public seals for 31 days from issue.')}</p>
 <a class="ex-jump selectable" href="${esc(url)}" target="_blank" rel="noopener">${esc(url)}</a>
 ${button('ex-copy',t('คัดลอกลิงก์','Copy link'),'gold','send')}${button('ex-file',t('ดาวน์โหลด JSON','Download JSON'),'','note')}`)
 if(!drawQR($('ex-qr'),url))$('ex-qr').hidden=true
})
on('ex-copy',async()=>{
 const url=last(S.args[0].ticket.record.id)
 try{await navigator.clipboard.writeText(url);toast(t('คัดลอกแล้ว','Copied'))}
 catch{toast(t('กดค้างที่ลิงก์เพื่อคัดลอก','Hold the link to copy'))}
})
