// Play the campaign with a real, empty guest profile. Every fight is replayed through
// the settlement validator. Upgrades, claims, exchanges and unlocks use live rules.
import assert from 'node:assert/strict'
import os from 'node:os'
import { writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { newProfile, pending, change, configFor, recheck, settle, syncDay } from '../../public/js/progress.js'
import { STARTERS, cost, canPay, EXCHANGES } from '../../public/js/economy.js'
import { calendar, dayNumber } from '../../public/js/events.js'
import { createBattle, step, act, result, HZ } from '../../public/js/battle.js'
import { stage } from '../../public/js/stages.js'
import { builds, suggested, pilot, saving } from './players.mjs'

const args=Object.fromEntries(process.argv.slice(2).map(a=>{
  const [name,...v]=a.replace(/^--/,'').split('=')
  return [name,v.length?v.join('='):true]
}))
if(args.background)os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
const firstDay=dayNumber(Date.UTC(2026,11,15,6))
const tiers=Math.max(1,Math.min(3,Number(args.tiers)||3))
const routes=Math.max(1,Math.min(180,Number(args.routes)||180))
const perDay=Number(args.perDay)||0
const profile=newProfile(false,firstDay)
const plan='tempo'
const options=[
 ['break','bank'],['scout','flank'],['convoy','bank'],['escort','tempo','boots'],
 ['break','snipe','bell'],['scout','hold','boots'],['convoy','mend','bell'],['escort','bank']
]
let gameTicks=0,farm=0,fail=0,cleared=0,claims=0,spent=0,exchanges=0
let milestone=0
const start=performance.now(),battles=[],islands=[],goals=[]
const cash=()=>({coin:profile.coin,plume:profile.plume,stamp:profile.stamp,thread:profile.thread})
const ranks=()=>STARTERS.map(id=>profile.units[id])
const stats=()=>{
  const crew=ranks()
  const mean=k=>+(crew.reduce((n,u)=>n+u[k],0)/crew.length).toFixed(1)
  return {
    ...cash(),day:profile.day-firstDay+1,battles:profile.seq,cleared,farm,losses:fail,
    minutes:Math.round(gameTicks/HZ/60),stars:profile.totalStars,owned:Object.keys(profile.units).length,
    level:mean('level'),rank:mean('rank'),gear:mean('gear'),evolved:crew.filter(u=>u.evolved).length
  }
}
function claim() {
  while(pending(profile).length)claims+=change(profile,{type:'claim',id:'all'}).n
}
function spend(id,kind) {
  const u=profile.units[id],bill=cost(u,kind)
  if(!bill)return false
  if((bill.plume||0)>profile.plume||(bill.thread||0)>profile.thread)return false
  while(profile.coin<bill.coin){
    // Preserve a free ten-stamp reserve and the earned materials needed for growth.
    const sold=profile.stamp>=EXCHANGES.stamp[0]+10?'stamp':profile.plume>220?'plume':null
    if(!sold)break
    change(profile,{type:'exchange',id:sold})
    exchanges++
  }
  if(!canPay(profile,bill))return false
  change(profile,{type:'upgrade',kind,id})
  spent+=bill.coin
  return true
}
function train(s,extra=0){
  if(args.noTraining)return
  const goal=Math.min(60,s.level+extra)
  const order=[17,1,16,3,2,0]
  // Evolve the core before spreading scarce thread across optional higher gear.
  for(let round=0;round<64;round++){
    let changed=false
    for(const id of order) {
      const u=profile.units[id]
      if(u.level<goal&&spend(id,'level'))changed=true
      if(u.level>=20&&!u.evolved&&spend(id,'evolve'))changed=true
    }
    if(!changed)break
  }
  const wanted=Math.min(12,Math.floor(goal/5))
  const skill=Math.min(10,1+Math.floor((goal-1)/7))
  for(const id of order){
    const u=profile.units[id]
    while(u.rank<skill&&spend(id,'rank')){}
    while(u.gear<wanted) {
      const reserve=goal>=12?ranks().filter(x=>!x.evolved).length*10:0
      if(profile.thread-(cost(u,'gear')?.thread??0)<reserve||!spend(id,'gear'))break
    }
  }
}
// Optional first-try model. Keep the last successful lineup, use automatic
// dispatch and respond to each visible telegraph after 8–63 ticks, sampled
// every 9 ticks. A loss switches to the ordinary advised retry policies.
function respond(game){
  if(!game.tick)act(game,11)
  const w=game.warning
  if(w){
    const delay=8+((Math.imul(w.startTick^game.seed,2654435761)>>>0)%56)
    if(!w.perfect&&game.tick>=w.startTick+delay&&!act(game,w.ink||7))act(game,7)
  }
  if(!saving(game,9)&&game.hp<game.maxHp*.75)act(game,9)
  if(!saving(game,8)&&game.enemyCount>=4)act(game,8)
  if(!saving(game,10)&&(game.enemyCount>=4||game.boss))act(game,10)
}
function play(id,tier,choice,repeated=false){
  if(perDay)syncDay(profile,firstDay+Math.floor(profile.seq/perDay))
  const cal=calendar(profile.day)
  const [build,policy,gearType='bag']=choice
  if(profile.seq>0)change(profile,{type:'team',ids:builds[build]})
  for(const slot of profile.team)if(profile.units[slot].gearType!==gearType)
    change(profile,{type:'equip',id:slot,gearType})
  const req={id,tier,mode:'campaign',ids:profile.team.slice(),seq:profile.seq,practice:!!args.relaxed}
  assert.ok(req.ids.every(n=>STARTERS.includes(n)))
  const config=configFor(profile,req,cal)
  assert.equal(!!config.practice,!!args.relaxed)
  const game=createBattle(config)
  game.silent=true
  while(game.outcome==='playing'){
    if(req.seq===0){
      if(!game.tick)act(game,1)
      if(game.tick===18){act(game,0);act(game,11)}
      if(game.warning&&game.tick>game.warning.perfectTick)act(game,7)
    } else if(policy==='respond')respond(game)
    else pilot(game,policy)
    step(game,9)
  }
  const local=result(game)
  const {g,res}=recheck(profile,{req,inputs:game.inputs,digest:local.digest},cal)
  assert.deepEqual(res,local)
  const settled=settle(profile,g,res)
  if(repeated)farm++
  else if(res.stars){
    assert.equal(settled.first,true)
    cleared++
  }
  if(!res.stars)fail++
  gameTicks+=res.ticks
  const row=[id,tier,res.stars,Math.round(res.ticks/3)/10,req.seq?build:'starting',req.seq?policy:'tutorial',gearType,res.digest,repeated?1:0,
    res.stats.perfect,res.stats.blocked,res.stats.missed]
  battles.push(row)
  claim()
  for(const v of Object.values(cash()))assert.ok(Number.isInteger(v)&&v>=0)
  assert.equal(profile.seq,battles.length)
  assert.equal(profile.demo,false)
  if(!milestone&&gameTicks>=3600*HZ){milestone=1;goals.push({after:'first simulated hour',...stats()})}
  return res
}
console.log('POSTWING guest campaign',JSON.stringify({pid:process.pid,initial:cash(),tiers,routes,perDay,starters:STARTERS}))
let blocked=null,lastTeam='escort'
outer: for(let t=0;t<tiers;t++)for(let id=0;id<routes;id++){
  const s=stage(id,t)
  const counter=s.bossWard?[['break','counter'],['scout','intercept','bell'],['convoy','rescue','boots']]:[]
  const picks=[[suggested(s),plan],...counter,...options]
  if(args.react&&profile.seq)picks.unshift([lastTeam,'respond'])
  let win=false
  for(let attempt=0;attempt<picks.length*3;attempt++){
    const round=Math.floor(attempt/picks.length)
    if(attempt>0&&attempt%picks.length===0){
      if(args.noTraining)break
      // Three prior routes are available again immediately. No login reset,
      // summons, helper, practice, currency grant or developer switch is used.
      const previous=Math.max(0,id-4)
      for(let walk=previous;walk<Math.min(previous+3,id);walk++)
        play(walk,t,[suggested(stage(walk,t)),'bank'],true)
    }
    train(s,round*3)
    claim()
    const r=play(id,t,picks[attempt%picks.length])
    if(r.stars){win=true;lastTeam=picks[attempt%picks.length][0];break}
  }
  // When the standard retries run out at maximum level, a mixed equipment
  // response is still available. Use only the original six and earned gear.
  if(!win&&!args.noTraining){
    const rescue=[['break','hold','bell'],['break','snipe'],['escort','tempo','bell'],
      ['escort','hold','bell'],['escort','hold'],['escort','tempo'],['escort','snipe','boots']]
    for(const pick of rescue){
      const r=play(id,t,pick)
      if(r.stars){win=true;lastTeam=pick[0];break}
    }
  }
  if(!win) {
    blocked={id,tier:t,stats:stats()}
    break outer
  }
  if((id+1)%15===0||id+1===routes){
    const point={tier:t,island:Math.floor(id/15)+1,...stats()}
    islands.push(point)
    if([14,44,89,179].includes(id))console.log('milestone',JSON.stringify(point))
  }
}
const checksum=createHash('sha256').update(JSON.stringify(battles)).digest('hex')
const summary={...stats(),starterOnly:true,demo:false,perDay,react:!!args.react,relaxed:!!args.relaxed,pulls:profile.totals.summons,
  claims,spent,exchanges,blocked,checksum,seconds:Math.round((performance.now()-start)/10)/100}
if(args.out)await writeFile(String(args.out),JSON.stringify({summary,islands,goals,
  columns:['id','tier','stars','seconds','build','policy','gearType','digest','repeat','perfect','blocked','missed'],battles})+'\n')
console.log('settled',JSON.stringify(summary))
assert.equal(profile.totals.summons,0)
assert.equal(profile.totals.clear,cleared)
if(blocked)process.exitCode=1
