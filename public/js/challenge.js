import {S,avatar,button,dialog,esc,go,handlers,html,icon,on,popup,present,sound,t,tr,view,toast} from './ui.js'
import {unitCanvas,motion,remember} from './shell.js'
import {verifyPayload} from './wallet.js'
import {HZ} from './battle.js'
import {trial,compare,seconds} from './race.js'

const sec=ticks=>seconds(ticks)+t(' วิ','s')
const practice=()=>t('รอบซ้อม ไม่มีรางวัลหรือเครดิตเพิ่ม ไม่คิดอันดับ','Practice only. No rewards, rank changes or assist credit.')
const courier=c=>c.config.helper||c.config.team[0]
const names=c=>esc(tr(courier(c).name))
let pending
export async function invite(data,current) {
 const c=trial(data)
 if(c.original&&!await verifyPayload(data.v,{...data.payload,result:c.original}))throw Error('proof')
 if(current()!==data||popup.open)return
 const o=c.original,u=courier(c),arena=c.kind==='result'
 const goal=!o?t('ส่ง','Deploy')+' '+names(c)+t(' ลงสนามแล้วชนะด่านแรก',' and beat the first stage'):
    (arena?'':t('เรียก','Call')+' '+names(c)+t(' มาช่วย แล้ว',' and '))+
    (o.outcome==='win'?t('ชนะให้เร็วกว่า ','beat ')+sec(o.ticks):t('ลองเอาชนะด่านนี้','win this time'))
 c.card=data.card
 c.payload=o?data.payload:null
 c.back=['proof',data.pid,data.source]
 c.label=!o?t('ส่งหัวหน้าทีมลงสนาม','Deploy your Captain'):o.outcome==='win'?t('ชนะให้เร็วกว่า ','Beat ')+sec(o.ticks):t('ลองเล่นให้ชนะ','Win this time')
 pending=c
 remember(u)
 if(arena)remember(c.config.defense[0])
 dialog(t('ลองเล่นด้วยทีมในใบรับรอง','Try this challenge'),html`
 <div class="race-call">${avatar(u)}${arena?html`<strong>VS</strong>${avatar(c.config.defense[0])}`:''}<b>${goal}</b></div>
 <p>${!o?t('ลองใช้หัวหน้าทีมในใบรับรองนี้กับทีมเริ่มต้นได้เฉพาะรอบซ้อม เล่นซ้ำได้ทุกเมื่อ','Try this Captain with a starter team. Practice as often as you like.'):
 t('ตรวจผลเดิมแล้ว คุณจะได้เล่นด่านเดิมด้วยทีมและเงื่อนไขเดียวกัน','Replay verified. You’ll face the same stage with the same teams and starting conditions.')}</p>
 ${arena?html`<p>${t('ผลเดิม','Original')} ${o.delivered}–${o.rivalDelivered} ${t('คุมสะพาน','Bridge')} ${sec(o.held)} / ${sec(o.rivalHeld)}</p>`:''}
 <p class="small muted">${practice()}</p>
 ${button('race-start',t('เริ่มจับเวลาเมื่อแตะครั้งแรก','Start on first tap'),'gold full','play')}`,'race-modal',()=>{pending=null})
}
function launch(c) {
 c.config.team.forEach(remember);c.config.defense?.forEach(remember);if(c.config.helper)remember(c.config.helper)
 go('flight',{config:c.config,challenge:c})
}
on('race-start',()=>{if(!pending||S.view!=='proof')return;const c=pending;pending=null;launch(c)})
const summary=()=>S.view==='race-end'?S.args[0]:null
on('race-again',()=>{const d=summary();if(d)launch(d.args.challenge)})
on('race-back',()=>{const d=summary();if(d)go(...d.args.challenge.back)})
on('race-pass',async mode=>{
 const d=summary()
 if(!d?.args.challenge.card||popup.open)return
 try{
   const {preview}=await import('./souvenir.js')
   if(summary()!==d||popup.open)return
   const c=d.args.challenge,{used,success}=compare(c,d.g)
   const local=mode==='local'&&used&&success?{ticks:d.res.ticks,delivered:d.res.delivered,target:d.g.target,perfect:d.res.perfect}:null
   await preview(c.card,local)
 }catch{
   if(summary()===d)toast(t('ลองเปิดการ์ดอีกครั้งเมื่อออนไลน์','Try the card again when online.'))
 }
})
on('race-watch',which=>{
 const d=summary()
 if(!d)return
 const target=which==='signed'?d.args.challenge.payload:{config:d.args.config,inputs:d.g.inputs,result:d.res}
 if(target)return handlers.get('watch')('signed',target)
})
view('race-end',data=>{
 const {args,g,res:r,tip}=data,c=args.challenge,o=c.original
 const {goal,success,lead,used}=compare(c,g)
 const title=!used?t('ยังไม่ได้เรียก','Deploy')+' '+names(c):!success?t('ลองอีกแผนดูไหม','Try another plan'):
 !o?t('ผ่านด่านด้วยกันแล้ว!','Stage cleared!'):lead===null?t('พลิกกลับมาชนะ!','Comeback win!'):
 lead===0?t('เวลาเท่ากันพอดี!','Exact tie!'):(lead>0?t('เร็วกว่า ','Faster by '):t('ช้ากว่า ','Behind by '))+sec(Math.abs(lead))
 const line=(label,s)=>html`<div class="race-row"><b>${label}</b><span>${icon('post')} ${s.delivered}${g.enemy?'–'+s.rivalDelivered:'/'+g.target}</span><span>${sec(s.ticks)}</span>
 ${g.enemy?html`<small class="race-hold"><b>${t('คุมสะพาน','Bridge')}</b><span>${t('เรา ','Us ')}${sec(s.held)}</span><span>${t('คู่แข่ง ','Rival ')}${sec(s.rivalHeld)}</span></small>`:''}</div>`
 present('result-view race-end '+(goal?'win':'loss'),html`
   <img src="/art/isle${g.stage.island}.webp" class="end-plate" alt="">
   <div class="end-wrap scroll"><div class="end-content">
    <div class="podium"><small>${t('ท้าสถิติจากใบรับรอง','Replay challenge')}</small>
     <h1 class="win-title">${title}</h1>
     <div class="winner-group">${[g.team[1],courier(c),g.team[2]].map(u=>unitCanvas(u,'champion',goal?'victory':'idle')).join('')}</div>
    </div>
    <article class="panel award-sheet stack">
     ${o?line(t('ต้นฉบับ','Original'),o):''}${line(t('รอบนี้','This run'),r)}
     ${lead!==null&&success&&used?html`<small class="muted">${t('เวลาต่างกัน ','Gap of ')}${Math.abs(lead)}${t(' จังหวะ โดย 1 วินาทีมี ',' ticks at ')}${HZ}${t(' จังหวะ',' ticks/s')}</small>`:''}
     <p class="post-coach">${icon('sparkle')} ${!used?(c.kind==='usage'?t('กด “ตัวช่วย” ก่อนส่งจดหมายครบ','Tap Assist before your final delivery.'):t('แตะตัวละครช่องแรกเพื่อส่งหัวหน้าทีมลงสนาม','Tap the first slot to deploy your Captain.')):esc(tr(tip))}</p>
     <div class="row">${button('race-back',t('ใบรับรอง','View record'),'grow','stamp','data-back')}${button('race-again',t('แข่งอีกครั้ง','Try again'),'gold grow','replay')}</div>
     <div class="row race-controls">${o?button('race-watch:signed',t('ต้นฉบับ','Original'),'grow trim','play'):''}${button('race-watch:self',t('รอบนี้','Your run'),'grow trim','play')}${button('go:home',t('ฐาน','Home'),'trim','home')}</div>
     ${used&&success?button('race-pass:local',t('บันทึกเวลาเป็นโปสการ์ด','Save my time as a postcard'),'gold full trim','post'):''}
     <div class="race-follow">${button('go:forge',t('สร้างตัวละครด้วย AI','Create a courier'),'sea trim','forge')}${button('race-pass',t('QR ต้นฉบับ','Original QR'),'trim frost','share')}</div>
     <small class="muted">${practice()}</small>
    </article>
   </div></div>`)
 motion();sound.music('home')
})

