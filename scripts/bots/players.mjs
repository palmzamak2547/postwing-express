// These policies only issue public player commands. They get no state edits or stat bonuses.
import { createBattle, step, act, replay, result, HZ } from '../../public/js/battle.js'
import { resolveUnit } from '../../public/js/roster.js'
import { BOSSES } from '../../public/js/stages.js'

export const STARTER=[0,1,2,3,16]
export const CHAMPION=[1,45,16,2,12]
export const BLIND=['cheap','strong','auto','fixed','mash']
export function progress(s,level=s.level) {
  return {
    level, rank:Math.max(1,Math.min(10,1+Math.floor((level-1)/6))), evolved:level>=20,
    gear:Math.min(12,Math.floor(level/4)), gearType:'bag'
  }
}
export function teamAt(s,ids=STARTER,level=s.level,gearType='bag') {
  const state=progress(s,level)
  return ids.map(id=>resolveUnit(id,{...state,gearType:Array.isArray(gearType)?gearType[ids.indexOf(id)]:gearType}))
}
export function blindTeam(policy) {
  if(policy==='cheap')return [12,58,0,4,8]
  if(policy==='strong')return [45,51,16,29,23]
  if(policy==='fixed'||policy==='mash')return CHAMPION
  return STARTER
}
export function blind(g,policy) {
  if(policy==='auto') {
    if(g.tick===0)act(g,11)
    return
  }
  if(policy==='cheap'||policy==='strong'){
    act(g,0)
    return
  }
  // A fixed, deliberately synergistic front-to-back lineup. Mash also fires every
  // skill as soon as it lights up, even if there's nothing in range yet.
  for(const slot of [0,1,2,3,4])act(g,slot)
  if(policy==='mash')for(const k of [7,8,9,10])act(g,k)
}

export function saving(g,code){
  // Same order visible on the flight card. Save a skill if the next stroke
  // would fall inside its cooldown. The last slot is always safe to spend.
  if(!g.nextStamp)return false
  const n=g.stage.postmark.order.indexOf(code,g.stamps)
  return n>=g.stamps && n-g.stamps<=1
}
export function assist(g) {
  if(g.tick===0)act(g,11)
  if(g.warning&&!g.warning.perfect&&g.tick>=g.warning.perfectTick+5&&!act(g,g.warning.ink||7))act(g,7)
  if(!saving(g,9)&&g.hp<g.maxHp*.75)act(g,9)
  if(!saving(g,8)&&g.enemyCount>=4)act(g,8)
  if(!saving(g,10)&&(g.enemyCount>=4||g.boss))act(g,10)
}

export const builds = {
  // The first four are available from account creation. No pull is required.
  escort: [1,0,16,2,3],
  scout: [17,1,16,3,0],
  break: [17,1,16,3,2],
  convoy: [1,17,16,0,2],
  line: [17,1,16,2,7],
  snow: [17,1,16,2,9],
  dusk: [17,1,16,2,29],
  flare: [17,1,16,2,45],
  reach: [17,35,45,34,2],
  flight: [17,1,45,34,16],
  party: [17,1,45,3,2],
  scrappy: [17,4,13,2,16],
  press: [17,45,2,20,1],
  iron: [17,53,34,29,2],
  chorus: [17,45,51,3,2],
  jet: [17,1,2,16,51],
  thermal: [17,13,45,27,2],
  shock: [17,1,29,45,7],
  rapid: [12,4,8,17,45],
  dash: [17,1,45,16,58],
  burn: [17,1,29,51,27],
  tandem: [31,24,51,58,2],
  sprinter: [31,1,51,58,2]
}

// Turn the published role advice into several legal replies. The policy reads
// field positions, health, telegraphs and available resource, never future RNG.
export function suggested(s) {
  if(s.intro||s.id<5&&s.tier===0)return 'escort'
  const pick=s.counters[0]
  if(pick==='ace'||pick==='trick')return 'scout'
  if(pick==='runner')return 'convoy'
  return 'break'
}
export function pilot(g,plan='tempo'){
  const s=g.stage
  const incoming=g.warning
  const specialist=plan==='counter'||plan==='rescue'||plan==='intercept'
  const reserve=specialist&&s.bossWard&&!g.bossDead?BOSSES[s.boss].reply:0
  if(incoming && g.tick>=incoming.perfectTick+6 && !incoming.perfect){
    const answer=incoming.ink||(specialist&&(!reserve||g.boss?.escortUid)?incoming.counter:7)
    if(!act(g,answer))act(g,7)
  }
  const count={guard:0,medic:0,runner:0,ace:0,area:0,trick:0}
  let flyers=0,hurt=0,armored=0,front=0,foe=1000,injured=0,allies=0,enemies=0,packed=0
  for(const u of g.units) {
    if(u.hp<=0||u.sent)continue
    if(u.side===1){
      count[u.role]++
      allies++
      if(u.hp*2<u.maxHp)hurt++
      if(u.hp/u.maxHp<.8)injured++
      front=Math.max(front,u.x)
    }else {
      enemies++
      if(u.fly)flyers++
      if(u.armor||u.shield>0)armored++
      foe=Math.min(foe,u.x)
    }
  }
  for(const u of g.units)if(u.hp>0&&u.side===-1&&u.x-foe<165)packed++
  const panic=foe<235
  const planned=plan==='bank'||plan==='counter'?5:plan==='flank'?2:plan==='rush'?1:3
  const bossReady=s.boss===null||g.boss||g.bossDead
  if(!saving(g,9)&&reserve!==9&&(g.hp<g.maxHp*.78||hurt>=2||hurt>0&&injured>=2))act(g,9)
  if(!saving(g,10)&&reserve!==10&&((bossReady&&(enemies>=4||g.boss&&enemies>=2))||panic&&enemies>=2||flyers>=2))act(g,10)
  if(!saving(g,8)&&reserve!==8&&(panic||packed>=4||g.boss&&g.boss.hp<g.boss.maxHp*.26))act(g,8)
  if(g.income<planned && (g.tick===0&&s.target>=4 || g.tick<26*HZ&&
      (g.income<3&&allies>=2&&foe>380||allies>=4&&foe>320||allies>=3&&enemies<=1))) {
    if(act(g,6)&&g.tick>0)return
  }
  const scores={
    guard:count.guard?2:!allies||foe<400?21:13,
    medic:count.medic||!count.guard?1: hurt?17:injured||allies>=2?12:8,
    runner:enemies===0?15:foe>674&&allies>2?10:6,
    ace:flyers?19:count.ace?7:10,
    trick:armored?count.trick?9:16:count.trick?5:9,
    area:packed>=3?14:enemies>=3?11:6
  }
  if(plan==='flank'||plan==='bank'||plan==='counter'){scores.ace+=3;scores.trick+=1}
  if(plan==='hold'){scores.area+=4;scores.medic+=3;scores.guard+=2}
  if(plan==='rush')scores.runner+=8
  if(plan==='snipe'||plan==='intercept'){scores.ace+=6;scores.medic-=3}
  if(plan==='mend'||plan==='rescue'){scores.guard+=1;scores.medic+=4;scores.trick+=1}
  if(g.boss)scores.ace+=2
  if(front>=920)scores.runner+=6
  let best=-1,bestScore=-1
  for(let k=0;k<5;k++){
    if(g.wait[k]>0)continue
    const unit=g.team[k]
    if(panic&&unit.cost>g.energy)continue
    const weight=scores[unit.role]-count[unit.role]*.6+(unit.skill==='nimbus'&&g.boss?8:0)
    if(weight>bestScore){bestScore=weight;best=k}
  }
  if(best>=0)act(g,best)
}

export function adaptive(s,build=suggested(s),plan='tempo',options={}) {
  return run(s,plan==='assist'?assist:g=>pilot(g,plan),{ids:builds[build],...options})
}

export function run(s,policy='auto',options={}) {
  const ids=options.ids??blindTeam(policy)
  const team=options.team??teamAt(s,ids,options.level,options.gearType)
  const config={stage:s,team,seed:options.seed??1,practice:!!options.practice}
  const g=createBattle(config)
  g.silent=!options.trace
  const interval=options.cadence??(policy==='auto'?s.limit*HZ:9)
  if(!Number.isSafeInteger(interval)||interval<1)throw new RangeError('cadence must be at least one simulation tick')
  while(g.outcome==='playing'){
    if(typeof policy==='function')policy(g)
    else blind(g,policy)
    step(g,interval)
  }
  const r=result(g)
  if(options.verify){
    const verified=result(replay(config,g.inputs))
    if(JSON.stringify(r)!==JSON.stringify(verified))throw Error('replay diverged '+[s.id,s.tier,policy])
  }
  return {...r,log:g.inputs,ms:Math.round(r.ticks*1000/HZ),ids:team.map(u=>u.id),peak:g.stats.peak,
    ...(options.trace?{events:g.events}:{})}
}
