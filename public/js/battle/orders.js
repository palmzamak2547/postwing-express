import { HZ, text } from './catalog.js'
import { BOSSES } from './world.js'
import { alive, seconds, random, emit, recoverEnergy, ready, upgrade, MAX_LOG, cooldown } from './state.js'
import { heal, repair, knock, damage, baseHit, enemy, deploy, unseal } from './actors.js'

const habits={
  rush: {pool:[2,6,23,33,41,48],counter:'trick',label:text('เห็นแล้ว สายวิ่งต้องเจอกำแพง!','I see the rush. Bring up the wall!')},
  wall: {pool:[4,14,28,39,44,53],counter:'runner',label:text('ตั้งแถวแน่นแบบนี้ เล็งคนข้างหลัง!','A tight defense. Aim behind it!')},
  stack:{pool:[11,18,33,42,46,59],counter:'medic',label:text('มาเป็นกลุ่มเลยเหรอ ฝนหมึกจัดไป!','All together? Ink shower!')},
  air:  {pool:[3,9,10,17,26,36],counter:'ace',label:text('ไม่เงยหน้ามองฟ้าหน่อยเหรอ','Anyone watching the sky?')},
  wait: {pool:[1,8,15,22,32,40],counter:'guard',label:text('มัวรออะไรอยู่ ฉันไปก่อนนะ!','Still saving up? I’m coming through!')},
  sustain:{pool:[5,20,30,35,45,50],counter:'area',label:text('หมอคนเดียวจะไหวไหม','Can your medic keep up?')}
}
// Telegraphing a raid gives the player time to decide whether to shelter, counter,
// or save a lane-clearing skill for the reinforcements that a missed signal calls.
const WEATHER={tower:.43,front:12,portion:.86,reinforce:2,interval:9.4}
// Used by the departure card and the same wave that hits the player's base.
export const warningFraction=(s,phase=1,enraged=false)=>
  (s.active?WEATHER.tower:.1)+(phase-1)*.038+s.tier*.026+(enraged?.12:0)
// Guard always works. An in-window specialist response also applies its normal
// skill, trading a longer cooldown for board control, healing or a strong clear.
const weatherAction=[0,1,0,3,4,5,2,7,8,9,10,11]
export function readHabits(g) {
  const c=g.commander
  const r=c.roles
  const total=c.calls
  if(!total||g.tick-c.lastSpawn>seconds(5.25))return 'wait'
  if(c.streak>=3||r.runner>=total*.53)return 'rush'
  if(r.guard>=total*.36)return 'wall'
  if(r.medic>=total*.34)return 'sustain'
  if(r.ace===0&&total>3)return 'air'
  if(g.allyCount>=5||c.early>=4)return 'stack'
  return (r.area+r.ace)>total*.48?'wait':'sustain'
}

function reinforcement(g,elite=false) {
  const category=readHabits(g)
  const c=g.commander
  const h=habits[category]
  const n=Math.max(1,h.pool.filter(id=>id<5*(g.stage.island+1)).length)
  const id=h.pool[random(g)%n]
  c.category=category
  c.seen=true
  c.memory=id
  const u=enemy(g,id,elite,false,1000,.91)
  emit(g,'adapt',u,0,-1,{category,side:-1,label:h.label,counter:h.counter})
}
export function waves(g) {
  const s=g.stage
  while(g.wave<s.waves.length&&s.waves[g.wave].at<=g.tick){
    g.wave++
    emit(g,'wave',null,g.wave,-1,{side:-1})
  }
  while(g.cursor<g.plan.length&&g.plan[g.cursor].at<=g.tick){
    const item=g.plan[g.cursor++]
    if(item.adapt)reinforcement(g,item.elite)
    else enemy(g,item.id,item.elite,item.boss)
  }
  if(g.tick>=g.commander.next){
    reinforcement(g,g.enraged)
    g.commander.next=g.tick+seconds(g.enraged?10:19)
  }
  if(!g.enraged&&g.tick>=s.rage*HZ){
    g.enraged=true
    emit(g,'phase',g.boss,4,-1,{label:text('เร่งรอบสุดท้าย!','Final rush!'),side:-1})
  }
}

function stamp(g,w) {
  const role=g.stage.counters[g.stamps]
  w.stamped=true
  g.nextStamp=g.stage.postmark.order[++g.stamps]??0
  // The displayed role is optional. Having it on the field turns the same
  // timed response into a short convoy boost, regardless of unit rarity.
  if(g.units.some(u=>u.side===1&&alive(u)&&u.role===role)){
    for(const u of g.units)if(u.side===1&&alive(u))u.haste=Math.max(u.haste,seconds(3))
    w.convoy=role
  }
}

function useSkill(g,code,s=g) {
  const side=s===g?1:-1
  const warning=side===1?g.warning:null
  const power=g.enemy?s.team.reduce((n,u)=>n+u.atk,0)/140:g.stage.power
  const inWindow=warning&&!warning.perfect&&g.tick>=warning.perfectTick&&g.tick<warning.endTick
  s.wait[code]=s.total[code]=cooldown(s,code)
  if(s===g)g.stats.active++
  emit(g,'skill',null,0,code,{side})
  if(inWindow&&(code===7||code===warning.counter)){
    warning.perfect=true
    warning.reply=code
    g.stats.perfect++
    g.stats.streak++
    g.stats.bestStreak=Math.max(g.stats.bestStreak,g.stats.streak)
    s.wait[code]=Math.round(s.wait[code]*.68)
    recoverEnergy(s,14)
    if(!warning.stamped&&warning.ink===code)stamp(g,warning)
    emit(g,'perfect',null,g.stats.streak,code,{stamped:!!warning.stamped,convoy:warning.convoy})
    if(code!==7&&g.boss&&warning.uid===g.boss.uid)unseal(g,g.boss)
  }else if(warning&&g.practice&&!warning.perfect&&!warning.stamped&&warning.ink===code&&g.tick<warning.perfectTick){
    stamp(g,warning)
    emit(g,'postmark',null,g.stamps,code,{convoy:warning.convoy})
  }
  if(code===7){
    s.shelterTick=g.tick+seconds(3.25)
  } else if(code===8){
    const n=g.units.length
    for(let i=0;i<n;i++) {
      const u=g.units[i]
      if(u.side===side||!alive(u))continue
      knock(u,100)
      u.root=Math.max(u.root,seconds(u.boss?.35:1.01))
      damage(g,u,Math.round(power*34),null,'gust')
    }
  } else if(code===9){
    for(const u of g.units)if(u.side===side&&alive(u)){
      heal(g,u,u.maxHp*.42,null)
      u.fire=u.slow=u.root=0
    }
    if(s===g)repair(g,g.maxHp*.255)
  } else if(code===10){
    if(g.enemy&&s===g){
      // Estimate the next delivery from the observed cast and an ordinary
      // cooldown. Waiting out the rival's shield is a valid way to bait it.
      g.enemy.expectedExpress=g.tick+seconds(19)
    }
    const n=g.units.length
    for(let i=0;i<n;i++) {
      const u=g.units[i]
      if(u.side===side||!alive(u))continue
      damage(g,u,power*(u.boss?174:u.fly?148:118),null,'express')
    }
  }
}
export function act(g,code) {
  if(!Number.isInteger(code)||code<0||code>11||g.inputs.length>=MAX_LOG||
    !ready(g,code))return false
  if(code<6)deploy(g,code)
  else if(code===6)upgrade(g)
  else if(code<11)useSkill(g,code)
  else {
    g.auto=!g.auto
    g.wait[11]=cooldown(g,11)
    g.nextThink=g.tick
  }
  g.inputs.push([g.tick,code])
  return true
}

// Auto is a dispatch aide. It leaves the four manual timing choices to the player.
// A saved arena defense has a coached policy, its own economy and active cooldowns.
export function think(g,s=g) {
  if(g.tick<s.nextThink)return
  const player=s===g
  const side=player?1:-1
  const style=player?'auto':g.style
  s.nextThink=g.tick+(player?8:10)
  let enemies=0,guards=0,healers=0,ranged=0,flyers=0,friends=0,hurt=0,armor=0,closest=1000
  let incoming=0
  for(const u of g.units) {
    if(!alive(u))continue
    if(u.side===side) {
      friends++
      if(u.role==='guard')guards++
      if(u.role==='medic')healers++
      if(u.role==='ace'||u.role==='area')ranged++
      if(u.hp*2<u.maxHp)hurt++
      continue
    }
    enemies++
    if(u.fly)flyers++
    if(u.armor || u.shield>0)armor++
    if(u.cast>0)incoming++
    closest=Math.min(closest,player?u.x:1000-u.x)
  }
  if(!player) {
    // The commander knows the public opening time. Later guesses use only
    // observed Express casts, never the player's remaining cooldown or inputs.
    const eta=style==='counter'?(s.expectedExpress??seconds(9))-g.tick:Infinity
    const predict=eta>=-15&&eta<=21
    const save=eta>=-15&&eta<seconds(9.5)&&closest>155
    const gustAt=style==='rush'&&friends>=2?460:style==='hold'&&enemies>=3?360:
      style==='counter'&&readHabits(g)==='rush'?420:260
    if(ready(g,7,s)&&friends>0&&(predict||!save&&incoming>=2)){
      useSkill(g,7,s)
      if(predict&&s.expectedExpress)emit(g,'adapt',null,0,-1,{side:-1,category:'wall',
        label:text('จำจังหวะส่งด่วนได้แล้ว ยกโล่!','I know that Express timing. Shields up!')})
    }
    else if(ready(g,9,s)&&hurt>=1)useSkill(g,9,s)
    else if(ready(g,8,s)&&closest<gustAt)useSkill(g,8,s)
    else if(!g.warning&&ready(g,10,s)&&enemies>=3)warn(g)
    if(g.tick>0&&g.tick%300===0){
      const category=readHabits(g)
      g.commander.category=category
      emit(g,'adapt',null,0,-1,{side:-1,label:habits[category].label,category})
    }
  }
  const invest=style==='rush'?2:style==='hold'?5:4
  if(s.income<invest && ready(g,6,s)&&friends>=2&&closest>280 &&
      (s.energy>=s.capacity*.63 || (friends>=3&&s.income<3))) {
    upgrade(g,s)
    return
  }
  const weights={
    runner: enemies===0?10:5,
    guard: guards?3:9,
    medic: healers?1:hurt?12:friends>1?6:1,
    area: enemies>=3?10:5,
    ace: flyers?13:ranged?4:7,
    trick: armor?9:5
  }
  if(style==='rush')weights.runner+=6
  if(style==='hold'){weights.guard+=2;weights.medic+=1.5;weights.area+=2}
  if(style==='counter'){
    const behavior=readHabits(g)
    const preferred={rush:'guard',wall:'trick',stack:'area',wait:'runner',sustain:'ace',air:'runner'}[behavior]
    weights[preferred]+=3
  }
  let best=-1,score=-Infinity
  for(let k=0;k<5;k++){
    if(s.wait[k]>0)continue
    const unit=s.team[k]
    const rank=weights[unit.role]+(k===0?.18:0)+((g.tick+k*17)%7)*.034
    if(rank>score){score=rank;best=k}
  }
  if(best>=0&&ready(g,best,s))deploy(g,best,s)
  else if(closest<245){
    for(let k=0;k<5;k++)if(ready(g,k,s)){deploy(g,k,s);break}
  }
}

function warn(g) {
  const u=g.boss
  const startTick=g.tick
  const endTick=startTick+69
  const perfectTick=endTick-24
  const name=g.enemy?text('ส่งด่วนจากคู่แข่ง','Incoming Express'):u?u.source.warning:g.stage.warning
  const specialist=g.enemy||g.stage.intro?7:BOSSES[u?.id??weatherAction[g.stage.weatherId]]?.reply??7
  // Express charges for nine seconds. An earlier opening impact must teach
  // Guard first, without changing the cooldown or shortening a usable window.
  const opening=g.pulse===0&&specialist===10&&g.wait[10]>=endTick-startTick
  // Set the ink as soon as the warning appears. An exhausted skill cannot
  // print on this envelope, even if it recharges just as the storm lands.
  // Guard remains available as a defensive fallback.
  const ink=g.nextStamp&&g.wait[g.nextStamp]===0?g.nextStamp:0
  const counter=g.nextStamp?(ink||7):(opening?7:specialist)
  const nextCounter=g.nextStamp?
    counter===7&&g.stage.postmark.order[g.stamps+1]===10&&g.wait[10]>=69?10:null:
    opening?10:null
  g.warning={startTick,endTick,perfectTick,ink,name,boss:u?.id??null,uid:u?.uid??0,perfect:false,counter,nextCounter}
  emit(g,'warn',u,69,-1,{label:name,side:-1,endTick,perfectTick,bossId:u?.id??null,counter,nextCounter})
}
function signature(g,boss,phase) {
  const u=g.boss
  const island=g.stage.island
  const team=g.units.filter(a=>a.side===1&&alive(a))
  switch(boss) {
    case 0:for(const a of team)knock(a,65+26*phase);break
    case 1:for(let n=0;n<1+phase;n++)enemy(g,5,false,false,Math.min(1000,(u?.x??850)+45*n),.86);break
    case 2:for(const a of team)a.slow=seconds(2+phase);break
    case 3:baseHit(g,u,g.maxHp*.09,'shadow');break
    case 4:for(const a of team)if(a.role!=='guard')a.root=seconds(.65+.25*phase);break
    case 5:for(const a of g.units)if(a.side===-1)heal(g,a,a.maxHp*(a.boss?.075:.35),u);break
    case 6:if(u)u.jump=seconds(.44+.19*phase);else for(const a of team)knock(a,91);break
    case 7:for(let k=0;k<5;k++)g.wait[k]=Math.min(g.wait[k]+seconds(.61*phase),cooldown(g,k));break
    case 8:for(let n=0;n<phase;n++)enemy(g,41,false,false,1000,.77);break
    case 9:
      for(const a of team) {
        const count=team.filter(v=>v!==a&&Math.abs(v.x-a.x)<135).length
        if(count)damage(g,a,Math.min(count,3)*g.stage.power*24,null,'chain')
      }
      break
    case 10:for(const a of team)a.jump=seconds(.53);break
    case 11:
      recoverEnergy(g,-Math.min(g.energy,12*phase))
      for(const a of team){a.shield=0;a.haste=0}
      break
    case 12: {
      const stolen=Math.min(g.energy,14*phase)
      if(u)u.shield+=Math.round(stolen*2.5*g.stage.power)
      recoverEnergy(g,-stolen)
      break
    }
    case 13:for(const a of team){a.fire=seconds(3);a.burn=Math.round(17*g.stage.power)}break
    case 14:g.echoTick=g.tick+seconds(1.2);break
    case 15:if(u){u.shield+=Math.round(u.maxHp*.12);u.haste=seconds(3)}break
    case 16:if(u){u.fly=true;u.airTimer=seconds(3.2)}break
    case 17:reinforcement(g,g.commander.streak>=2);break
    default:if(island>0)reinforcement(g)
  }
}

function resolveWarning(g) {
  const w=g.warning
  const u=g.boss
  const s=g.stage
  g.warning=null
  g.lastWarnTick=g.tick
  const phase=u?.phase??1
  g.pulse++
  if(g.enemy){
    if(w.perfect)g.enemy.wait[10]=cooldown(g.enemy,10)
    else {
      if(g.shelterTick>g.tick)g.stats.blocked++
      else g.stats.missed++
      g.stats.streak=0
      useSkill(g,10,g.enemy)
      return
    }
  }
  if(w.perfect) {
    g.stats.blocked++
    const length=g.units.length
    for(let i=0;i<length;i++) {
      const a=g.units[i]
      if(a.side===1||!alive(a))continue
      const strength=g.enemy?g.team.reduce((n,u)=>n+u.atk,0)/140:s.power
      damage(g,a,strength*(g.enemy?47:a.boss?115:49),null,'reflect')
      knock(a,60)
    }
  } else {
    const guarded=g.shelterTick>g.tick||!!w.stamped
    g.stats.streak=0
    if(guarded)g.stats.blocked++
    else g.stats.missed++
    const raw=warningFraction(s,phase,g.enraged)
    // Relaxed play makes an early guard much safer. An unattended signal
    // still lands, so the same visible warning matters at either setting.
    // An overlevelled crew keeps the full post-office protection. Any extra
    // shielding of couriers tapers with the rest of their combat assistance.
    const homePower=g.practice&&guarded?.54:1
    const frontPower=guarded?1-.46*g.relief:1
    baseHit(g,u,g.maxHp*raw*homePower,'warning')
    for(const a of g.units)if(a.side===1&&alive(a)){
      const amount=s.active?WEATHER.front*s.power+WEATHER.portion*a.maxHp:18*s.power
      damage(g,a,Math.round(amount*frontPower*(1+phase*.13)),null,'pulse')
    }
    if(!guarded) {
      signature(g,w.boss??weatherAction[s.weatherId],phase)
      if(s.active) {
        for(let k=0;k<WEATHER.reinforce;k++){
          const index=(s.index+g.pulse+k*2)%5
          enemy(g,s.island*5+index,k===0,false,945-k*45)
        }
      }
    }
  }
  const beat=s.postmark&&!g.enraged?s.postmark.beats[g.pulse%4]:0
  g.nextWarnTick=(g.boss||s.active||g.nextStamp)?g.tick+seconds((g.enraged?6.4:WEATHER.interval)-(phase-1)*.85-.43*s.tier)+beat:Infinity
}
export function threats(g) {
  if(g.enemy&&!g.enraged&&g.tick>=g.stage.rage*HZ){
    g.enraged=true
    emit(g,'phase',null,4,-1,{label:text('เร่งผลัดสุดท้าย!','Final sprint!')})
  }
  if(g.echoTick>0&&g.tick>=g.echoTick){
    g.echoTick=0
    baseHit(g,g.boss,g.maxHp*.08,'echo')
  }
  if(g.warning&&g.tick>=g.warning.endTick)resolveWarning(g)
  else if(!g.enemy&&!g.warning){
    // A first-time player who already finished the delivery should never
    // have to wait through a blank interval or an unprintable practice cue.
    if(g.stage.postmark?.lesson&&!g.stage.tier&&g.bossDead&&g.delivered===g.target&&g.nextStamp){
      const retry=Math.max(g.lastWarnTick+seconds(3.6),g.mailLog.at(-1).tick+seconds(1.5))
      g.nextWarnTick=Math.max(g.tick+g.wait[g.nextStamp],Math.min(retry,g.nextWarnTick))
    }
    if(g.tick>=g.nextWarnTick)warn(g)
  }
}
