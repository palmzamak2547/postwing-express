// Same fixed-step simulation and recommendation policy as the player's
// practice room. Neither flight passes through settlement.
import {S,html,t,on,view,go,button,sound,present,icon,handlers} from './ui.js'
import {skillName,faceOf} from './shell.js'
import {HZ} from './battle.js'
import {compareTiming} from './rethink.js'
import './lessons.js'

const seconds=tick=>(tick/HZ).toFixed(1)+t(' วิ','s')
const keys=['shield','gust','heal','send']
const pattern=[31,1,2,3,69]
let example=null
export const demoCrew=()=>pattern.slice()
export function resetExample(){example=null}
export function keepExample(args){
 // Keep only the opening commands, not the presenter's later inputs.
 example={config:args.config,inputs:[[0,6],[0,1],[0,11]]}
}
export function explainBoss(makeExample){
 const {config,inputs}=example||makeExample()
 const {g,res,best}=compareTiming(config,inputs)
 go('show-plan',{args:{config},g,res,review:{count:1,best},onStage:true})
}

view('show-plan',data=>{
 const {g,res,review:{best}}=data
 const panel=(r,stamps,timed)=>html`<section class="demo-side ${timed?'precise':'plain'}">
  <b>${icon(timed?'shield':'time')} ${timed?t('กดสกิลตอนแถบเขียว','Skills on green'):t('ออโต้อย่างเดียว','Auto only')}</b>
  <strong>${r.delivered}<small>/${g.target}</small></strong>
  <p>${t('ตรา','Stamps')} ${stamps}/${g.stage.postmark.order.length} ${seconds(r.ticks)}</p>
  ${button(timed?'try-replay':'show-auto',t('ดูซ้ำ','Replay'),'trim frost','play')}
 </section>`
 const mobile=best.greens.length>6
 present('show-compare',html`
 <img src="/art/isle11.webp" alt="" class="invite-art">
 <main class="demo-scroll scroll">
  <article class="demo-timing">
    <header><div class="demo-squad">${g.team.map(u=>faceOf(u)).join('')}</div>
      <div><h1>${t('ทีมเดิม เปลี่ยนแค่จังหวะ','Same team, better timing')}</h1>
      <p>${t('ฝึกสู้บอสด่าน','Boss stage')} 12–15 ${t('รหัสด่านฝึก','Practice ID')} ${g.seed}</p></div>
    </header>
    <div class="demo-split">${panel(res,g.stamps,false)}<i>${icon('next')}</i>${panel(best.result,best.stamps,true)}</div>
    <div class="demo-steps">
      <b>${t('เร่งพลัง → มอส → ออโต้ เลือกจังหวะที่อยากฝึก','Boost → Moss → Auto Tap a skill to practice')}${mobile?t(' (6 จังหวะแรก)',' (first 6)'):''}</b>
      <div class="demo-beats">${best.greens.slice(0,6).map(([tick,code],i)=>html`<button data-do="try-beat:${i}" title="${skillName(code)}" aria-label="${skillName(code)} ${seconds(tick)}" class="cue-${code}">${icon(keys[code-7])}<span>${seconds(tick)}</span></button>`).join('')}</div>
      ${button('try-free',t('ลองเล่นเอง','Try it yourself'),'gold','replay')}
    </div>
  </article>
 </main>`)
 sound.music('home')
})
on('show-auto',()=>{
 if(S.view!=='show-plan'||!S.leaveShow)return
 const {args,g,res}=S.args[0]
 return handlers.get('watch')('signed',{config:args.config,inputs:g.inputs,result:res,comparison:true})
})
