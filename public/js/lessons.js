import {S,$,dialog,button,icon,t,tr,esc,html,on,idOf,handlers,go,close,sound} from './ui.js'
import {fromBook} from './roster.js'
import {transact} from './net.js'
import {HZ} from './battle.js'
import {skillName,faceOf,remember} from './shell.js'
import {makeBeat} from './beat.js'

const title=()=>t('ห้องซ้อมแก้มือ','Flight practice')
const sec=n=>(n/HZ).toFixed(1)+t(' วิ','s')
const practicePage=data=>data?.onStage?'show-plan':'result'
const same=data=>S.view===practicePage(data)&&S.args[0]===data
const home=()=>button('close',t('กลับ','Back'),'trim','close')
const stats=(res,stamps,stage)=>[res.delivered+'/'+stage.target,...(stage.postmark?[stamps+'/'+stage.postmark.order.length]:[]),res.perfect,sec(res.held),sec(res.ticks)]
// Copy the commands that the verified local trial actually used. Auto's own
// decisions remain in the simulator and are not separate taps.
function stepGuide(best){
 if(!best?.inputs?.length)return ''
 const team=best.config.team
 let auto=false
 const rows=best.inputs.map(([tick,i],n)=>{
   if(i===11)auto=!auto
   const label=i<5?(i+1)+' · '+tr(team[i].name):i===5?t('เพื่อน','Assist'):i===6?t('เร่งพลัง','Boost'):i===11?(auto?t('เปิดออโต้','Auto on'):t('ปิดออโต้','Auto off')):skillName(i)
   return html`<li data-step="${i}"><span>${sec(tick)}</span><b>${esc(label)}</b></li>`
 }).join('')
 return html`<div class="step-plan">
   ${button('try-steps',t('ฝึกตามแผนทีละปุ่ม','Practice step by step'),'gold','play')}
   <p class="small">${t('เวลาจะหยุดรอให้แตะปุ่มที่มีลูกศร ไม่ต้องจำลำดับเอง','Time pauses at each arrow. Tap the highlighted button to continue.')}</p>
   <details><summary>${t('ดูลำดับทั้ง ','See all ')}${best.inputs.length}${t(' คำสั่ง',' commands')}</summary>
   <ol tabindex="0" aria-label="${t('คำสั่งในรอบจำลอง','Trial commands')}">${rows}</ol></details>
 </div>`
}
function conclusion(data){
 const {count,best}=data.review
 if(!best){
   dialog(title(),html`<h3>${t('ยังไม่เจอแผนที่ดีกว่า','No better run found')}</h3>
    <p>${t('เทียบวิธีที่ใช้ได้ ','Compared ')}${count}${t(' แผนแล้ว ลองเปลี่ยนจังหวะส่งคนหรือฝึกทีมอีกนิด',' valid plans. Try changing dispatch timing or training your crew.')}</p>
    <p class="sheet">${esc(tr(data.tip))}</p>
    ${button('try-free',t('ซ้อมเองเลขเดิม · ไม่มีรางวัล','Practice same seed · No rewards'),'sea','play')}
    <div class="row">${home()}${button('edit-team',t('จัดทีม','Crew'),'gold grow','team')}</div>`)
   return
 }
 const {g,res}=data,team=best.config.team,out=best.result,win=out.outcome==='win'
 const slot=best.swap?0:best.replace,roster=Number.isInteger(slot)
 const rows=[t('ส่งถึงมือ','Delivered'),...(g.stage.postmark?[t('ตรา','Stamps')]:[]),t('สะท้อน','Parries'),t('คุมสะพาน','Bridge held'),t('เวลา','Duration')]
 const a=stats(res,g.stamps,g.stage),b=stats(out,best.stamps,g.stage)
 const route=best.greens.slice(0,3)
 const cueRow=(rows,offset=0)=>html`<div class="test-beats">${rows.map(([tick,code],i)=>html`<button data-do="try-beat:${offset+i}" aria-label="${t('ซ้อม','Practice')} ${skillName(code)} ${sec(tick)}"><b>${icon(['shield','gust','heal','send'][code-7])}${skillName(code)}<small>${sec(tick)}</small></b></button>`).join('')}</div>`
 const usedAuto=g.inputs.some(row=>row[1]===11)
 const caption=(best.timeIt?
  t('คงคำสั่งอื่นที่คุณกดไว้ เปลี่ยนมาใช้สกิลตอนแถบเขียว','Your other taps stay the same. Skills follow green signals.'):
  t('ใช้คำสั่งเดิมที่คุณกด เปลี่ยนแค่ทีม','Your taps stay the same. Only the lineup changed.'))+
  (usedAuto?t(' ออโต้ปรับตามสนาม',' Auto adapts to the fight.'):'')
 const cue=best.swap?t('ให้','Move ')+esc(tr(team[0].name))+t(' นำทีมแทน',' to the lead'):
  roster?t('ช่อง ','Slot ')+(slot+1)+' · '+esc(tr(g.team[slot].name))+' → '+esc(tr(team[slot].name)):t('ใช้ทีมเดิม','Same five couriers')
 dialog(title(),html`<h3 class="row">${icon(win?'trophy':'sparkle')} ${win?t('รอบซ้อมนี้ชนะ','This trial won'):t('ไปได้ไกลขึ้น แต่ยังไม่ชนะ','More progress, still a loss')}</h3>
   <div class="sheet stack">
     <div class="row">${roster?faceOf(team[slot]):icon('team')}<b class="grow">${cue}</b></div>
     <p class="small">${caption}</p>
     ${stepGuide(best)}
     ${route.length?html`<p class="small beat-label">${t('แตะเพื่อซ้อมทีละจังหวะ','Tap a beat to practice it')}${best.greens.length>3?t(' · 3 จังหวะแรก',' · First 3'):''}</p>${cueRow(route)}
     ${best.greens.length>3?html`<details class="beat-more"><summary>${t('ดูอีก ','Show ')+(best.greens.length-3)+t(' จังหวะ',' more')}</summary>${cueRow(best.greens.slice(3),3)}</details>`:''}`:''}
     <table class="plan-table"><thead><tr><th>${t('บันทึก','Flight')}</th><th>${t('ของคุณ','Yours')}</th><th>${t('จำลอง','Trial')}</th></tr></thead>
     <tbody>${rows.map((k,i)=>html`<tr><th>${k}</th><td>${a[i]}</td><td>${b[i]}</td></tr>`).join('')}</tbody></table>
   </div>
   <p class="small muted">${t('ใช้ด่านและเลขตั้งต้นเดิม ลอง ','Same stage and seed. Tested ')}${count}${t(' แผน ไม่มีผลต่อดาวหรือรางวัล',' plans. No stars or rewards are granted.')}</p>
   <div class="row">${button('try-replay',t('ดูรอบจำลอง','Watch trial'),'frost grow trim','play')}${button('try-free',t('ซ้อมเองเลขเดิม','Same seed'),'sea grow trim','replay')}</div>
   <p class="small muted">${g.stage.mode==='daily'?t('วันและระดับเดิมใช้เลขตั้งต้นเดียวกัน ด่านใหม่เริ่มเที่ยงคืนไทย','Same day and tier, same seed. Resets at midnight in Thailand.'):t('รอบจริงอาจเปลี่ยนเลขตั้งต้น ดูแถบเขียวเป็นหลัก','A real retry may change the seed. Watch the green signals.')}</p>
   <div class="row">${home()}${roster?button('try-team',t('ใช้ทีมนี้','Set lineup'),'gold grow','team'):button('again',t('ลองใหม่','Retry'),'gold grow','replay')}</div>`)
}
export function practice(data){
 if(!same(data)||data.g.enemy||data.res.outcome!=='loss')return
 if(data.review)return conclusion(data)
 let worker,timer,closed=false
 const finish=()=>{closed=true;clearTimeout(timer);worker?.terminate()}
 dialog(title(),html`<p id="rethink-progress" role="status">${t('กำลังเล่นคำสั่งเดิมซ้ำ ลองสลับทีมและจังหวะ…','Replaying your commands and testing the timing and lineup…')}</p>${home()}`,'',finish)
 const show=result=>{
   if(closed)return
   const active=same(data)&&$('rethink-progress')?.isConnected
   finish()
   if(!active)return
   if(!result||result.error)return dialog(title(),html`<p>${esc(tr(data.tip))}</p><p>${t('คำนวณไม่สำเร็จ ลองดูรอบเดิมได้เลย','Could not compare runs. You can still watch your flight.')}</p>${button('watch:last',t('ดูซ้ำ','Replay'),'gold','play')}`)
   data.review=result
   conclusion(data)
 }
 const bench=Object.keys(S.p.units).slice(0,128).map(k=>fromBook(S.p,idOf(k)))
 const payload={config:data.args.config,inputs:data.g.inputs,digest:data.res.digest,bench}
 const fallback=()=>{
   if(closed)return
   worker?.terminate()
   import('./rethink.js').then(m=>{if(!closed)show(m.reviewFlight(payload))}).catch(()=>show(null))
 }
 timer=setTimeout(()=>show(null),14000)
 try{
   worker=new Worker(new URL('./rethink.js',import.meta.url),{type:'module'})
   worker.onmessage=e=>show(e.data)
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.postMessage(payload)
 }catch{fallback()}
}
// A free run reuses the trial's exact inputs to team selection and stage
// generation. The dedicated challenge path never calls settlement or edits a team.
on('try-steps',()=>practiceRun(true))
on('try-free',()=>practiceRun(false))
function practiceRun(guided){
 const data=S.args[0],best=data?.review?.best
 if(!same(data)||!data.review)return
 if(guided&&!best?.inputs?.length)return
 const config=best?.config||data.args.config
 config.team.forEach(remember)
 if(config.helper)remember(config.helper)
 const challenge={kind:'practice',plan:guided?best.inputs:null,label:guided?t('ฝึกตามแผน','Follow the plan'):t('ซ้อม · เลขเดิม','Practice · Same seed'),splits:[],back:[practicePage(data),data],
   report:({g,res,tip})=>{
     go(practicePage(data),data)
     const labels=[t('ส่งถึงมือ','Delivered'),...(g.stage.postmark?[t('ตรา','Stamps')]:[]),t('สะท้อน','Parries'),t('คุมสะพาน','Bridge held'),t('เวลา','Duration')]
     const before=stats(data.res,data.g.stamps,g.stage),after=stats(res,g.stamps,g.stage)
     dialog(res.outcome==='win'?t('ซ้อมผ่านแล้ว!','Practice won!'):t('จบรอบซ้อม','Practice complete'),html`
       ${guided?html`<p class="step-match">${res.digest===best.result.digest?t('ทำตามแผนครบ ผลตรงกับรอบจำลอง','Every command matched the trial.'):t('ผลต่างจากแผน ลองดูรอบจำลองอีกครั้ง','Different result. Check the trial replay.')}</p>`:''}
       <p class="small"><b>${t('เลขตั้งต้นเดิม','Same seed')} · ${g.seed}</b> · ${t('ไม่เปลี่ยนทีมหรือรางวัล','Team and rewards unchanged')}</p>
       <table class="plan-table"><thead><tr><th>${t('บันทึก','Flight')}</th><th>${t('ครั้งแรก','Original')}</th><th>${t('ซ้อมเอง','Practice')}</th></tr></thead>
       <tbody>${labels.map((k,i)=>html`<tr><th>${k}</th><td>${before[i]}</td><td>${after[i]}</td></tr>`).join('')}</tbody></table>
       <p class="small">${esc(tr(tip))}</p>
       ${button('try-free',t('ซ้อมเลขเดิมอีกครั้ง','Repeat same seed'),'gold','replay')}
       ${button(data.onStage?'close':'compare-run',t('กลับไปดูแผน','Review plan'),'frost','team')}
     `)
   }}
 go('flight',{config,challenge,spotlight:!!data.onStage&&!guided})
}

on('try-replay',()=>{
 const data=S.args[0],best=data?.review?.best
 if(!same(data)||!best)return
 return handlers.get('watch')('signed',{...best,comparison:true})
})
on('try-team',async()=>{
 const data=S.args[0],best=data?.review?.best
 if(!same(data)||!best||!(best.swap||Number.isInteger(best.replace)))return
 const ids=best.config.team.map(u=>u.id)
 await transact({type:'team',ids})
 if(!same(data))return
 close()
 sound.fx('switch')
 const {mode,id,tier}=data.args.req
 go('brief',mode,id,tier)
})

function workshop(data,index){
 const best=data.review.best
 const back=()=>{
   go(practicePage(data),data)
   if(!data.onStage)conclusion(data)
 }
 const start=i=>workshop(data,i)
 const finish=beat=>{
   const {code,green,until,outcome}=beat
   const total=best.greens.length,n=index+1
   const seen=data.review.tried??=new Set()
   const hit=outcome.kind==='hit',early=outcome.kind==='early'
   if(hit)seen.add(index)
   const millis=Math.abs(Math.round((outcome.delta||0)*1000/HZ))
   const head=hit?t('สะท้อนได้แล้ว!','Perfect parry!'):early?t('เร็วไปนิด','A little early'):t('พลาดจังหวะ','Missed the signal')
   const tip=hit?t('แตะหลังเริ่มแถบเขียว ','Tapped ')+millis+t(' มิลลิวินาที',' ms after green began'):
    early?t('แตะก่อนแถบเขียว ','Tapped ')+millis+t(' มิลลิวินาที รอให้ปุ่มสว่างก่อน',' ms early. Wait for the skill to light up.'):
    t('รอแถบเปลี่ยนเป็นสีเขียว แล้วแตะ','Tap on green · ')+skillName(code)
   const next=(index+1)%total
   dialog(head,html`
    <div class="sheet stack"><div class="row"><b>${skillName(code)} · ${n}/${total}</b>${icon(hit?'check':'time')}</div>
    <p>${tip}</p>
    <div class="beat-gauge" aria-hidden="true"><i style="left:${Math.min(99,Math.max(1,100*(45+(outcome.delta??24))/(until-green+45)))}%"></i></div>
    <small>${t('ช่วงสะท้อน','Green window')} · ${sec(green)} – ${sec(until)}</small></div>
    <p class="small muted">${t('ซ้อมผ่านแล้ว ','Beats mastered ')}${seen.size}/${total} · ${t('ไม่นับรางวัล','No rewards')}</p>
    <div class="row">${button('beat-retry',t('ซ้อมอีกครั้ง','Again'),hit&&total>1?'grow':'grow gold','replay')}${total>1?button('beat-next',next?t('จังหวะต่อไป','Next beat'):t('จังหวะแรก','First beat'),hit?'grow gold':'grow','next'):''}</div>
    ${button('beat-back',t('กลับห้องซ้อม','Back to flight practice'),'frost','team')}`,'beat-grade',back)
 }
 best.config.team.forEach(remember)
 if(best.config.helper)remember(best.config.helper)
 go('flight',{config:best.config,exercise:{create:()=>makeBeat(best,index),back,finish,again:()=>start(index),next:()=>start((index+1)%best.greens.length)}})
}
on('try-beat',raw=>{
 const data=S.args[0],i=Number(raw)
 if(!same(data)||!Number.isInteger(i)||!data?.review?.best?.greens?.[i])return
 workshop(data,i)
})
on('beat-back',()=>S.flying?.args.exercise?.back())
on('beat-next',()=>S.flying?.args.exercise?.next())
on('beat-retry',()=>S.flying?.args.exercise?.again())

