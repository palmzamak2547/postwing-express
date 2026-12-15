import { stage, ISLANDS } from './stages.js'
import { HZ, createBattle, step, act } from './battle.js'
import { text } from './battle/catalog.js'

// The authoring grammar describes an encounter as a lead, a specialist threat,
// a foil, a visible counterplay window, and a tail. No untrusted code is evaluated.
const motifs=[
  ['scouts','หน่วยลาดตระเวน','Scouts','AB','Da','EC','ABC','B?','Ed'],
  ['convoy','ขบวนส่งของ','Convoy','CE','BaC','DA','B!','A?E','Ad'],
  ['split','ทางแยก','Split route','B','AAC','eB','D?','Ce','BA!'],
  ['pursuit','เร่งฝีเท้า','Hot pursuit','AA','Dc','BB','Aa','E?','DC'],
  ['crosswind','ลมขวาง','Crosswind','DD','EC','aA','BD','?C','BbE'],
  ['harbor','ท่าเรือพลุกพล่าน','Busy harbor','ED','Ba','BC','Ca','?D','EE'],
  ['stampede','ฝูงพุ่งชน','Stampede','AA','BB','CDa','D?','CC','AEB'],
  ['lantern','เงาโคม','Lantern shade','BA','ed','DC','BB','E?','DA!']
]
const cache=new Map()
function hash(seed) {
  let x=seed>>>0
  x=Math.imul(x^(x>>>16),0x7feb352d)
  x=Math.imul(x^(x>>>15),0x846ca68b)
  return (x^(x>>>16))>>>0
}
export const directorSeed=(mode,variant)=>hash(variant^({daily:917,weekly:1281,event:1981})[mode])
export function traceDay(anchor){
  if(!anchor||!/^0x[0-9a-f]{64}$/i.test(anchor.hash))return null
  const prefix=anchor.hash.slice(0,10),raw=Number.parseInt(prefix.slice(2),16)
  const variant=raw&0x7fffffff,seed=directorSeed('daily',variant)
  return {prefix,raw,variant,seed}
}
function compose(mode,variant,overrides) {
  const seed=directorSeed(mode,variant)
  const id=overrides?.id??(seed%(ISLANDS.length*15))
  const [motif,th,en,...groups]=motifs[(seed>>>9)%motifs.length]
  const shift=(seed>>>5)%5
  const pattern=groups.map((r,k)=>r.replace(/[A-Ea-e]/g,l=>{
    const base=l<='E'?65:97
    return String.fromCharCode(base+(l.charCodeAt(0)-base+shift+(k===4?2:0))%5)
  }))
  if(mode==='weekly')pattern[1]+='#'
  const pack={
    groups:pattern, name:text(th,en),
    boss:mode==='weekly'?seed%18:null,
    ...overrides
  }
  return {seed,id,motif,pack}
}
function fly(config,coach,assist=false) {
  const g=createBattle(config)
  g.silent=true
  act(g,11)
  if(assist)act(g,5)
  if(!coach)step(g,config.stage.limit*HZ)
  else while(g.outcome==='playing') {
    if(g.warning&&g.tick>=g.warning.perfectTick+5)act(g,7)
    if(g.enemyCount>=4||g.boss)act(g,10)
    if(g.enemyCount>=4)act(g,8)
    if(g.hp<g.maxHp*.79||g.allyCount>=4&&g.enemyCount>=3)act(g,9)
    step(g,9)
  }
  return g
}
export function flightPlan(config){
  const g=fly(config,true,!!config.helper)
  if(g.outcome==='win')return g.inputs
  return fly(config,true).inputs
}
function trial(route,seed,team,coach) {
  const g=fly({stage:route,seed,team},coach)
  return {win:g.outcome==='win',ticks:g.tick,delivered:g.delivered,perfect:g.stats.perfect}
}

// Use the same resolved reference team for every player in a global challenge.
// The live service can prewarm and cache one daily plan without a scheduled job.
export function direct(mode,variant,team,tier=0,overrides=null) {
  if(!['daily','weekly','event'].includes(mode))throw new RangeError('unknown challenge type')
  if(!Array.isArray(team)||team.length!==5)throw new TypeError('reference squad required')
  const key=JSON.stringify([mode,variant,tier,overrides,team.map(u=>[
    u.id,u.role,u.skill,u.level,u.gear,u.rank,u.evolved,u.hp,u.atk,u.speed,u.range,u.cd,u.period,u.cost
  ])])
  if(cache.has(key))return cache.get(key)
  const {seed,id,motif,pack}=compose(mode,variant,overrides)
  const authored=stage(id,tier,mode,variant,pack)
  const level=Math.max(1,Math.min(60,Math.round(team.reduce((sum,u)=>sum+(u.level||1),0)/5)))
  const power=Math.round(team.reduce((sum,u)=>sum+1+((u.level||1)-1)*.026+(u.evolved?.23:0)+(u.gear||0)*.016,0)*200)/1000
  const route={...authored,level,power,directorSeed:seed,motif,trials:[]}
  let pressure=authored.pressure
  let best=null,bestScore=-Infinity
  for(let round=0;round<5;round++) {
    route.pressure=pressure
    const timed=trial(route,seed,team,true)
    const idle=trial(route,seed,team,false)
    const seconds=Math.round(timed.ticks/HZ)
    const summary={pressure,timed,idle,seconds}
    route.trials.push(summary)
    const score=(timed.win?500:0)+(!idle.win?130:0)-Math.abs(seconds-route.par)+timed.delivered
    if(score>bestScore){bestScore=score;best=summary}
    if(timed.win&&!idle.win&&seconds>route.par*.58)break
    const change=timed.win?(idle.win?1.2:1.11):.8
    pressure=Math.max(.42,Math.min(1.8,Math.round(pressure*change*1000)/1000))
  }
  route.pressure=best.pressure
  route.certified=best.timed.win&&!best.idle.win
  route.reference=best
  if(cache.size>=24)cache.delete(cache.keys().next().value)
  cache.set(key,route)
  return route
}
