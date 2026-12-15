import { HZ, TALENTS, ROLES, links, ARENA_ENGINE_VERSION } from './catalog.js'
export const MAX_LOG=900
export const FIELD=1000
export const CAP=24
export const MAX_INCOME=6
export const FEES=[0,32,43,55,69,85,0]
export const CD=[0,0,0,0,0,0,1.1,10.8,14,18,21,.36]
export const clamp=(v,a,b)=>v<a?a:v>b?b:v
export const seconds=n=>Math.round(n*HZ)
export const alive=u=>u && u.hp>0 && !u.sent
export function validUnit(u) {
  return u && typeof u==='object' && (Number.isSafeInteger(u.id)&&u.id>=0||typeof u.id==='string'&&u.id.length>0&&u.id.length<=128) &&
    typeof u.role==='string' && typeof u.skill==='string' && Object.hasOwn(ROLES,u.role) && Object.hasOwn(TALENTS,u.skill) &&
    (u.level===undefined||Number.isInteger(u.level)&&u.level>=1&&u.level<=60) &&
    (u.rank===undefined||Number.isInteger(u.rank)&&u.rank>=1&&u.rank<=10) &&
    (u.evolved===undefined||typeof u.evolved==='boolean') &&
    ['hp','atk','speed','range','period','cost','cd'].every(k=>Number.isFinite(u[k])&&u[k]>0) &&
    u.speed<=400 && u.range<=500 && u.period>=.2 && u.period<=16 && u.cd>=.5 && u.cd<=60 &&
    u.hp<=5000 && u.atk<=1200 && u.cost<=110
}
function checkTeam(team) {
  if (!Array.isArray(team)||team.length!==5||new Set(team.map(u=>u?.id)).size!==5||!team.every(validUnit))
    throw new TypeError('five unique, resolved couriers required')
}
export const quantize=x=>Math.round(x*1024)/1024
export function random(g) {
  let x=g.rng
  x^=x<<13
  x^=x>>>17
  x^=x<<5
  return g.rng=x>>>0
}

export function emit(g,type,u,amount=0,code=-1,detail) {
  if(g.silent)return
  if(g.events.length>=600)g.events.splice(0,300)
  g.events.push({
    type,tick:g.tick,uid:u?.uid??0,id:u?.id??null,boss:u?.boss??false,
    x:u?.x??(detail?.side===-1?FIELD:0),side:u?.side??1,amount,code,...detail
  })
}
export function drain(g) {
  const e=g.events
  if(e.length)g.events=[]
  return e
}
export function pose(g,u,state) {
  if(u.state!==state){u.state=state;u.sinceTick=g.tick}
}
export function economy(side) {
  side.capacity=100+(side.income-1)*24
  side.rate=Math.round((6.6+1.47*(side.income-1))*(side.lead==='trick'?1.12:1)*(1+.06*(side.relief??0))*100)/100
}
function relaxedAssistance(stage,team,practice) {
  if(!practice)return 0
  if(stage.mode!=='campaign'||stage.island===0)return 1
  // A return visit with a far more experienced crew retains all earned stats.
  // Only passive assistance tapers from +34 to +46 average levels. The easier
  // early guard is always available, even after this bonus reaches zero.
  const suggested=stage.level??1
  const average=team.reduce((sum,u)=>sum+(u.level??suggested),0)/team.length
  return 1-clamp((average-suggested-34)/12,0,1)
}
function sideState(team, energy, lead=team[0].role) {
  const s={team,lead,bonds:links(team),income:1,energy,capacity:0,rate:0,
    wait:new Int32Array(12),total:new Int32Array(12),shelterTick:0,
    nextThink:0,bridge:false,held:0,activeCount:0,delivered:0}
  economy(s)
  return s
}
export function createBattle(config) {
  const {stage:s,team,helper,defense,style,practice=false}=config
  const seed=config.seed??1
  checkTeam(team)
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff || !s || !Number.isInteger(s.limit) ||
     s.limit<1 || s.limit>180 || !Array.isArray(s.waves))throw new TypeError('bad battle configuration')
  if(helper!=null&&!validUnit(helper))throw new TypeError('bad helper')
  if(s.mode==='arena'){
    // Preserve the original unversioned production records as version 2.
    if((s.engineVersion??2)!==ARENA_ENGINE_VERSION)throw new Error('unsupported arena engine')
    checkTeam(defense)
    if(helper||practice)throw new Error('ranked battles do not allow assists')
    if(style!==undefined&&!['rush','hold','counter'].includes(style))throw new Error('unknown defense')
  }
  const initial=s.intro?64:58
  const g=Object.assign(sideState(team,initial),{
    stage:s,helper:helper??null,usedHelper:false,practice:!!practice,
    relief:relaxedAssistance(s,team,practice),
    enemy:s.mode==='arena'?sideState(defense,initial):null,style:style??'counter',
    seed,rng:seed||0x6d2b79f5,tick:0,uid:0,auto:false,inputs:[],events:[],silent:false,
    units:[],outcome:'playing',reason:'',target:s.target,seal:s.target,maxSeal:s.target,
    hp:s.mode==='arena'?s.target:Math.round(720*s.power),maxHp:0,
    // Spawn times remain immutable; resimulation can reuse the very same stage object.
    plan:s.waves.flatMap(w=>w.spawns),cursor:0,wave:0,
    boss:null,bossDead:s.boss==null,warning:null,nextWarnTick:s.active||s.postmark?.lesson?seconds(5.6)+seed%29:Infinity,
    stamps:0,nextStamp:s.postmark?.order[0]??0,lastCarrier:null,mailLog:[],
    pulse:0,enraged:false,echoTick:0,lastWarnTick:-999,
    commander:{roles:{runner:0,guard:0,medic:0,area:0,ace:0,trick:0},calls:0,last:-1,streak:0,seen:false,
      early:0,lastSpawn:-999,next:s.active?seconds(11):Infinity,memory:null,category:null},
    stats:{kills:0,lost:0,perfect:0,blocked:0,missed:0,warningHits:0,breaches:0,
      deploys:0,air:0,armor:0,baseDamage:0,peak:0,capped:0,firstHit:-1,lastHit:-1,damage:0,
      firstDelivery:-1,firstDeploy:-1,healing:0,energySpent:0,active:0,wasted:0,streak:0,bestStreak:0},
    allyCount:0,enemyCount:0,free:[]
  })
  if(s.postmark){
    // Bind the offset to the stage and replay seed, never to player inputs.
    const offset=s.postmark.beats[0]+(Math.imul(seed^s.id,2654435761)>>>24)%13-6
    g.nextWarnTick+=s.postmark.order[0]===7&&s.index===14?Math.min(0,offset):offset
  }
  g.maxHp=g.hp
  if(g.practice)economy(g)
  for(let c=6;c<12;c++)g.total[c]=cooldown(g,c)
  g.wait[10]=seconds(s.intro?7:9)
  if (g.enemy)g.enemy.wait[10]=g.wait[10]
  return g
}
export function cooldown(side,k) {
  if(k<5)return seconds(side.team[k].cd)
  if(k===5)return 0
  return seconds(CD[k]*(k>=7&&k<=10&&side.bonds[3]?.9:1))
}
export function accelerate(side,fraction) {
  for(let k=7;k<=10;k++)side.wait[k]=Math.max(0,side.wait[k]-Math.round(fraction*side.total[k]))
}
export function recoverEnergy(side,amount) {
  side.energy=clamp(side.energy+amount,0,side.capacity)
}
export function unitsOnSide(g,side) {
  let n=0
  for(const u of g.units)if(u.side===side&&alive(u))n++
  return n
}
export function ready(g,k,side=g) {
  if(g.outcome!=='playing'||side.wait[k]>0)return false
  if(k<5)return side.energy>=side.team[k].cost&&unitsOnSide(g,side===g?1:-1)<CAP
  if(k===5)return !!g.helper&&!g.usedHelper&&unitsOnSide(g,1)<CAP
  if(k===6)return side.income<MAX_INCOME&&side.energy>=FEES[side.income]
  return true
}
export function controls(g) {
  const items=[]
  for(let k=0;k<=11;k++)items.push({
    ready:ready(g,k),cost:k<5?g.team[k].cost:k===6?FEES[g.income]:0,
    wait:g.wait[k],total:g.total[k]||cooldown(g,k)
  })
  return items
}
export function complete(g,win,reason) {
  if(g.outcome!=='playing')return
  g.outcome=win?'win':'loss'
  g.reason=reason
  g.warning=null
  for(const u of g.units)if(alive(u)) {
    pose(g,u,u.side===(win?1:-1)?'victory':'idle')
    u.cast=0
    u.prevX=u.x
  }
  emit(g,'end',null,win?1:0,-1,{reason,outcome:g.outcome})
}
export function checkOutcome(g) {
  if(g.hp<=0) {
    g.hp=0
    complete(g,false,'base')
  }
  else if(g.delivered>=g.target&&g.bossDead&&(!g.nextStamp||g.stage.postmark?.bonus))complete(g,true,'mail')
  else if(g.tick>=g.stage.limit*HZ) {
    if(g.enemy&&g.delivered===g.enemy.delivered)complete(g,g.held>g.enemy.held,'bridge')
    else if(g.enemy)complete(g,g.delivered>g.enemy.delivered,'clock')
    else complete(g,false,'clock')
  }
}
export function tickSide(g,s) {
  const jump=s.bridge&&g.stage.rule==='tide'?1.52:1
  recoverEnergy(s,(s.rate*jump)/HZ)
  for(let k=0;k<12;k++)if(s.wait[k]>0)s.wait[k]--
  if(s===g&&s.energy>=s.capacity-.001)g.stats.capped++
}
export function upgrade(g,s=g) {
  if(!ready(g,6,s))return false
  const cost=FEES[s.income]
  s.energy-=cost
  s.income++
  economy(s)
  s.wait[6]=cooldown(s,6)
  const side=s===g?1:-1
  if(side===1)g.stats.energySpent+=cost
  if(g.stage.rule==='clock')for(const u of g.units)if(u.side===side)u.haste=seconds(4)
  emit(g,'upgrade',null,s.income,6,{side})
  return true
}
