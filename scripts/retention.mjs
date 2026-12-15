// Offline economy QA, Node 24. Single worker, no network, no profile files.
// node scripts/retention.mjs --save    |    node scripts/retention.mjs --quick
import assert from 'node:assert/strict'
import os from 'node:os'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {START,STARTERS,MAX_LEVEL,MAX_RANK,MAX_GEAR,EVOLVE_LEVEL,HIRE,EXCHANGES,SUMMON_COST,PITY,
  cost,canPay,emptyUnit,improve,recruitment,duplicate,reward} from '../public/js/economy.js'
import {ROSTER,CLASSES,resolveUnit} from '../public/js/roster.js'
import {stage,ROUTES} from '../public/js/stages.js'
import {calendar,dayNumber} from '../public/js/events.js'
import {change,configFor,missions,newProfile,pending,recheck,settle,syncDay} from '../public/js/progress.js'
import {createBattle,act,step,result,HZ} from '../public/js/battle.js'
import {assist,builds,pilot,run,suggested,saving} from './bots/players.mjs'

os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
const quick=process.argv.includes('--quick')
assert(!(quick&&process.argv.includes('--save')),'Do not overwrite the full report with a smoke test')
const first=dayNumber(Date.UTC(2026,11,15,6)), seed=20261215
const days=[1,7,30,90,180,365,730]
const plans=[
  {id:'skilled',perDay:50},
  {id:'casual',perDay:20},
  {id:'direct',perDay:20,noPull:true},
  {id:'returning',perDay:8,breaks:true}
]
const files=['economy','progress','flightbook','events','roster','crew','stages','battle','battle/actors','battle/state',
  'battle/catalog','battle/orders','battle/letters','battle/world','battle/combat'].map(id=>'../public/js/'+id+'.js')
const source=()=>createHash('sha256').update([...files,'./bots/players.mjs','./retention.mjs'].map(
  path=>readFileSync(new URL(path,import.meta.url),'utf8').replaceAll('\r\n','\n')).join('\n')).digest('hex')
const revision=source()
const keys=Object.keys(START)
const money=p=>Object.fromEntries(keys.map(k=>[k,p[k]]))
const zeros=()=>Object.fromEntries(keys.map(k=>[k,0]))
const nOwned=p=>Object.keys(p.units).length  // These profiles never use forge.
const maxed=u=>u.level===MAX_LEVEL&&u.gear===MAX_GEAR&&u.rank===MAX_RANK&&u.evolved
const normal=Array.from({length:ROUTES},(_,n)=>recruitment(n)).filter(n=>n!==null)
const book=ROSTER.filter(u=>![...STARTERS,...normal].includes(u.id)).sort((a,b)=>a.rarity-b.rarity||a.id-b.id)
const cents=unit=>HIRE[unit.rarity-1]
function rng(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function prices(){
  const p={coin:1e7,thread:1e7,plume:1e7},u=emptyUnit(),parts={}
  for(const k of ['level','rank','gear','evolve']){
    const before={...p}
    while(cost(u,k))improve(p,u,k)
    parts[k]=Object.fromEntries(Object.keys(p).map(key=>[key,before[key]-p[key]]))
  }
  assert(maxed(u))
  const unit=Object.fromEntries(Object.keys(p).map(k=>[k,1e7-p[k]]))
  const all=Object.fromEntries(Object.keys(unit).map(k=>[k,unit[k]*ROSTER.length]))
  assert.equal(new Set([...STARTERS,...normal]).size,STARTERS.length+normal.length)
  assert.equal(new Set(STARTERS.map(id=>ROSTER[id].role)).size,CLASSES.length)
  return {parts,unit,all,free:STARTERS.length+normal.length,directStamps:book.reduce((s,u)=>s+cents(u),0)}
}
const price=prices()
function checks(){
  const p=newProfile(false,first),start=money(p)
  assert.throws(()=>change(p,{type:'upgrade',kind:'evolve',id:0}),/limit/)
  assert.throws(()=>change(p,{type:'pull',n:5},rng(seed)),/funds/)
  assert.throws(()=>change(p,{type:'hire',id:0}),/used/)
  assert.throws(()=>change(p,{type:'claim',id:'all'}),/used/)
  assert.deepEqual(money(p),start)
  const firstPick=change(p,{type:'pull',n:1},()=>0).rolls[0]
  assert(firstPick.owned)
  const bonus=duplicate(ROSTER[firstPick.id].rarity)
  for(const k of keys)assert.equal(p[k],start[k]+bonus[k]-(k==='stamp'?SUMMON_COST:0))
  const saved={...money(p),pity:p.pity,units:structuredClone(p.units)}
  syncDay(p,first+59)
  assert.deepEqual({...money(p),pity:p.pity,units:p.units},saved)
  assert.deepEqual(p.daily,{})
  // Controlled fixture exercises the exact 15-letter boundary across batches.
  const h=newProfile(false,first)
  h.stamp=PITY*SUMMON_COST
  const letters=[10,5].flatMap(n=>change(h,{type:'pull',n},()=>0).rolls.map(r=>ROSTER[r.id].rarity))
  assert.equal(letters.indexOf(4)+1,PITY)
  assert.equal(h.pity,0)
  const direct=newProfile(false,first)
  direct.stamp=price.directStamps
  for(const u of book)change(direct,{type:'hire',id:u.id})
  assert.equal(direct.stamp,0)
  assert.equal(direct.totals.summons,0)
  assert.equal(nOwned(direct)+normal.length,ROSTER.length)
  const repeat=reward({mode:'campaign',id:0,tier:0,stars:3,best:3})
  assert(keys.every(k=>repeat[k]>0))
  const exhausted=newProfile(true,first),impossible=[]
  for(let i=0;i<6;i++)for(const m of missions(syncDay(exhausted,first+i))){
    if(['gear','levels','ranks'].includes(m.key))impossible.push(m.key)
  }
  assert.deepEqual(impossible,[])
  // A deliberately funded fixture is confined to this claim-boundary test.
  const levels=newProfile(false,first)
  levels.coin=3000
  change(levels,{type:'upgrade',id:0,kind:'level',amount:10})
  change(levels,{type:'upgrade',id:1,kind:'level',amount:5})
  change(levels,{type:'claim',id:'all'})
  assert(levels.claim.includes('levels0')&&levels.claim.includes('levels1'))
  assert.equal(pending(levels).length,0)
  return {guaranteeAt:letters.indexOf(4)+1,duplicate:bonus,gapDays:59,repeat,fullBookTrainingTasks:impossible}
}

// A validation replay is always made before paying out an actual profile flight.
function fly(p,mode,id,tier,policy,practice=false){
  const req={mode,id,tier,practice,ids:[...p.team],seq:p.seq}
  const cal=calendar(p.day),config=configFor(p,req,cal),g=createBattle(config)
  g.silent=true
  while(g.outcome==='playing'){policy(g);step(g,9)}
  const local=result(g)
  const checked=recheck(p,{req,inputs:g.inputs,digest:local.digest},cal)
  assert.deepEqual(checked.res,local)
  return checked
}
function quickEvolution(){
  const p=newProfile(false,first),battles=[]
  const claim=()=>{while(pending(p).length)change(p,{type:'claim',id:'all'})}
  const train=amount=>change(p,{type:'upgrade',kind:'level',id:1,amount})
  for(const mode of ['tower','raid']){
    const {g,res}=fly(p,mode,0,0,assist)
    assert.equal(res.outcome,'win')
    const {record,grants}=settle(p,g,res)
    battles.push({...record,grants,inputs:g.inputs})
    claim()
    if(mode==='tower'){train(10);claim()}
  }
  for(let i=0;i<2;i++)change(p,{type:'exchange',id:'stamp'})
  for(const n of [5,1,1,1,1])train(n)
  claim()
  assert.equal(p.units[1].level,EVOLVE_LEVEL)
  const before=money(p)
  change(p,{type:'upgrade',kind:'evolve',id:1})
  assert(p.units[1].evolved)
  return {battles,before,after:money(p)}
}

function createRun(plan){
  return {plan,p:newProfile(false,first),active:0,ticks:0,cmds:0,first:{},days:{},lost:0,peakLoss:0,
    streak:0,dry:0,peakDry:0,duplicates:0,hires:0,claimCount:0,training:0,max:0,routeFails:0,recorded:0,
    funds:{battle:zeros(),claim:zeros(),pull:zeros(),hire:zeros(),exchange:zeros(),upgrade:zeros()},
    limits:{coin:0,thread:0,plume:0},exchange:{stamp:0,thread:0,plume:0},longestGap:0}
}
function track(a,before,kind){
  for(const k of keys){
    assert(Number.isSafeInteger(a.p[k])&&a.p[k]>=0)
    a.funds[kind][k]+=a.p[k]-before[k]
  }
}
function command(a,cmd,random){
  const old=money(a.p),data=change(a.p,cmd,random)
  a.cmds++
  if(a.funds[cmd.type])track(a,old,cmd.type)
  if(cmd.type==='claim')a.claimCount+=data.n
  if(cmd.type==='hire')a.hires++
  if(cmd.type==='exchange')a.exchange[cmd.id]++
  if(cmd.type==='pull'){
    a.duplicates+=data.rolls.filter(r=>r.owned).length
    assert(a.p.pity<PITY)
  }
  if(cmd.type==='upgrade'){
    a.training+=data.done
    if(maxed(a.p.units[cmd.id]))a.max++
  }
}
const core=[1,17,16,3,2,0]
// All six roles grow together. Reserve thread for evolution before optional gear.
function next(p){
  for(const target of [5,20,30,40,50,60]){
    for(const id of core){
      const u=p.units[id]
      if(u.level<target)return [id,'level']
      if(target>=EVOLVE_LEVEL&&!u.evolved)return [id,'evolve']
    }
    for(const id of core){
      const u=p.units[id]
      if(u.rank<Math.min(MAX_RANK,1+Math.floor(target/6)))return [id,'rank']
      if(u.gear<Math.floor(target/5)&&(p.thread>u.gear||target===MAX_LEVEL))return [id,'gear']
    }
  }
  for(const key of Object.keys(p.units)){
    const u=p.units[key],id=Number(key)
    if(!u.evolved)return [id,u.level<EVOLVE_LEVEL?'level':'evolve']
    if(u.level<MAX_LEVEL)return [id,'level']
    if(u.rank<MAX_RANK)return [id,'rank']
    if(u.gear<MAX_GEAR)return [id,'gear']
  }
  return []
}
function goals(a){
  const p=a.p
  for(const [name,done] of Object.entries({
    evolved:p.totals.evolved>0,oneMax:a.max>=1,normal:p.totals.clear>=180,hard:p.totals.clear>=360,
    legend:p.totals.clear>=540,sixMax:a.max>=6,fullBook:nOwned(p)===72,allMax:a.max===72})){
    if(done&&!a.first[name])a.first[name]={day:p.day-first+1,wins:p.totals.wins,attempts:p.seq}
  }
}
function spend(a,pull){
  const p=a.p
  // Same priority on every attempt. All collection and spending use shipped commands.
  for(;;){
    if(pending(p).length){command(a,{type:'claim',id:'all'});continue}
    if(!a.plan.noPull&&nOwned(p)<60&&p.stamp>=SUMMON_COST){
      command(a,{type:'pull',n:1},pull);continue
    }
    if(nOwned(p)<ROSTER.length){
      // Do not buy a courier whose free normal campaign stop is still ahead.
      const u=book.find(u=>!p.units[u.id])
      if(u&&p.stamp>=cents(u)){command(a,{type:'hire',id:u.id});continue}
    }
    const [id,kind]=next(p)
    if(kind===undefined)break
    const bill=cost(p.units[id],kind)
    if(!a.stopSales&&p.coin<bill.coin){
      const sell=['plume','thread','stamp'].find(k=>p[k]>=EXCHANGES[k][0]+(k==='stamp'?
        (nOwned(p)===ROSTER.length?0:Infinity):120))
      if(sell){command(a,{type:'exchange',id:sell});continue}
    }
    if(!canPay(p,bill)){
      for(const k of Object.keys(bill))if(p[k]<bill[k])a.limits[k]++
      break
    }
    command(a,{type:'upgrade',kind,id})
  }
  goals(a)
}
function record(a,g,res,pull){
  const p=a.p,before=money(p),trained=a.training
  const out=settle(p,g,res)
  track(a,before,'battle')
  a.ticks+=res.ticks
  if(res.stars){
    a.streak=0
    if(out.direct?.owned)a.duplicates++
    spend(a,pull)
    a.dry=trained===a.training&&a.max<72?a.dry+1:0
    a.peakDry=Math.max(a.peakDry,a.dry)
  }else{
    a.lost++;a.streak++;a.peakLoss=Math.max(a.peakLoss,a.streak)
    assert.deepEqual(money(p),before)
  }
  assert.equal(p.seq,p.totals.wins+a.lost)
  assert.equal(p.totals.tries,p.seq)
  assert.equal(p.demo,false)
}
function snapshot(a){
  const p=a.p
  const [unit,kind]=next(p)
  assert.equal(a.max,Object.values(p.units).filter(maxed).length)
  assert.equal(Object.keys(p.stars).length,p.totals.clear)
  assert.equal(Object.values(p.stars).reduce((v,w)=>v+w,0),p.totalStars)
  if(a.plan.noPull)assert.equal(p.totals.summons,0)
  for(const k of keys)assert.equal(START[k]+Object.values(a.funds).reduce((s,f)=>s+f[k],0),p[k])
  return {day:a.day,active:a.active,attempts:p.seq,won:p.totals.wins,clears:p.totals.clear,stars:p.totalStars,
    floor:p.floor-1,owned:nOwned(p),evolved:p.totals.evolved,max:a.max,pulls:p.totals.summons,hires:a.hires,
    avgLv:+(core.reduce((sum,id)=>sum+p.units[id].level,0)/core.length).toFixed(1),...money(p),
    next:kind?{unit,kind,cost:cost(p.units[unit],kind)}:'records'}
}
function attend(a,day){
  a.day=day
  if(a.plan.breaks&&(![0,2,5].includes((day-1)%7)||day>=22&&day<=35))return false
  const old=a.p.day
  a.longestGap=Math.max(a.longestGap,first+day-2-old)
  const saved=old+1<first+day-1?JSON.stringify([money(a.p),a.p.units,a.p.stars,a.p.pity,a.p.totals]):null
  syncDay(a.p,first+day-1)
  if(saved!==null)assert.equal(JSON.stringify([money(a.p),a.p.units,a.p.stars,a.p.pity,a.p.totals]),saved)
  a.active++
  return true
}
// The casual policies tap auto and react to the visible warning. Sample once
// per warning. A late reaction may miss the 69-tick window. A failed campaign
// attempt switches to an active alternative on retry.
function reacting(g,breaks){
  if(!g.tick)act(g,11)
  const w=g.warning
  if(w){
    const draw=(Math.imul(g.seed^w.startTick,2654435761)>>>0)%20
    const delay=draw<(breaks?2:1)?72:draw<(breaks?8:5)?21:50
    if(!w.perfect&&g.tick>=w.startTick+delay&&!act(g,w.ink||7))act(g,7)
  }
  if(!saving(g,9)&&g.hp<g.maxHp*.75)act(g,9)
  if(!saving(g,8)&&g.enemyCount>=4)act(g,8)
  if(!saving(g,10)&&(g.enemyCount>=4||g.boss))act(g,10)
}
function actual(a,index,pull,log){
  const p=a.p,cleared=p.totals.clear,attempt=a.routeFails
  const takeTower=index===3,takeRaid=index===6
  const mode=takeTower?'tower':takeRaid?'raid':'campaign'
  const farm=cleared>=540||attempt>0&&attempt%5===4
  const key=farm?Math.min(179,Math.max(0,cleared-5)):cleared
  // One deliberate easy detour after a run of losses, then retry the blocked route.
  const tier=mode==='campaign'?Math.floor(key/180):0
  const id=takeRaid?(a.active-1)%Math.min(18,1+Math.floor(cleared/15)):takeTower?0:key%180
  const s=stage(takeRaid?(id%12)*15+14:takeTower?(p.floor-1)%180:id,tier,mode,takeTower?p.floor:takeRaid?id:0)
  const n=mode==='campaign'&&!farm?attempt-Math.floor(attempt/5):0
  const choices=[[suggested(s),s.bossWard?'counter':'tempo'],['break','bank'],['scout','flank'],
    ['convoy','bank'],['escort','tempo'],['scout','intercept'],['convoy','rescue'],['break','snipe']]
  const assisted=a.plan.id!=='skilled'&&n===0
  const [build,plan]=choices[n%choices.length]
  const ids=p.seq===0?p.team:builds[build]
  if(ids.some((v,i)=>p.team[i]!==v))command(a,{type:'team',ids})
  const policy=assisted?g=>reacting(g,a.plan.breaks):g=>pilot(g,plan)
  const {g,res}=fly(p,mode,id,tier,policy,a.plan.breaks&&mode==='campaign')
  if(mode==='campaign')a.routeFails=farm?attempt+1:res.stars?0:attempt+1
  log.update(res.digest+'\n')
  a.recorded++
  record(a,g,res,pull)
  // Fixed menu/reading allowance per flight and a short pause per management action.
  if(!a.hour&&a.ticks/HZ+30*p.seq+2*a.cmds>=3600)a.hour={...snapshot(a),fightSeconds:Math.round(a.ticks/HZ),commands:a.cmds}
}
function early(plan){
  const a=createRun(plan),pull=rng(seed),log=createHash('sha256')
  for(let d=1;d<=(quick?1:730);d++){
    if(attend(a,d))for(let i=0;i<plan.perDay;i++)actual(a,i,pull,log)
    if(days.includes(d))a.days[d]=snapshot(a)
    if(a.max>=6&&a.p.totals.clear===540)break
    assert(a.routeFails<100,'Check stuck stage '+JSON.stringify(snapshot(a)))
    if(a.p.seq%200<plan.perDay&&a.p.day===first+d-1)console.log('campaign',plan.id,d,a.p.totals.clear,a.max,a.p.seq)
  }
  a.checksum=log.digest('hex')
  return a
}
if(quick){
  console.log(price,checks(),quickEvolution())
  for(const plan of plans){
    const a=early(plan)
    console.log(plan.id,a.days,a.first,a.hour)
  }
}

// The projection starts only once all 540 route variants were actually beaten
// and the six couriers used in those battles are fully grown. The recorded
// outcomes below are sampled with replacement. Subsequent RNG, timing and play
// are assumptions, never presented as individually replayed matches.
function trials(a){
  const p=structuredClone(a.p),boss=[],repeat=[]
  assert(core.every(id=>maxed(p.units[id])))
  assert.equal(p.totals.clear,540)
  function sample(mode,id,tier){
    const s=stage(mode==='raid'?(id%12)*15+14:id,tier,mode,mode==='raid'?id:0)
    const ids=builds[suggested(s)]
    change(p,{type:'team',ids})
    const tactic=a.plan.id==='skilled'?g=>pilot(g,s.bossWard?'counter':'tempo'):g=>reacting(g,a.plan.breaks)
    const {g,res}=fly(p,mode,id,tier,tactic,a.plan.breaks&&mode==='campaign')
    return {g:{stage:g.stage,outcome:res.outcome,usedHelper:false},res:{...res,digest:'projection'}}
  }
  for(let id=0;id<18;id++)boss.push(sample('raid',id,0))
  for(let zone=0;zone<12;zone++)for(const [n,t] of [[2,0],[8,1],[14,2]])
    repeat.push(sample('campaign',15*zone+n,t))
  return {boss,repeat}
}
function late(state,pool,offset,stopSales=false){
  const a=structuredClone(state),pick=rng(seed+offset),pull=rng(seed+offset+8100)
  a.stopSales=stopSales
  for(let d=a.day+1;d<=days.at(-1);d++){
    if(attend(a,d))for(let i=0;i<a.plan.perDay;i++){
      const list=i===0?pool.boss:pool.repeat
      const {g,res}=list[Math.floor(pick()*list.length)]
      record(a,g,res,pull)
    }
    if(days.includes(d))a.days[d]=snapshot(a)
    if(a.max===72&&d>=365)break
  }
  return a
}
function journey(plan){
  const base=early(plan)
  assert(base.hour&&base.max>=6&&base.p.totals.clear===540)
  const pool=trials(base)
  const rates=Object.fromEntries(Object.entries(pool).map(([key,list])=>[key,
    {samples:list.length,wins:list.filter(r=>r.res.stars>0).length}]))
  const branches=Array.from({length:7},(_,i)=>late(base,pool,i))
  const a=branches[0]
  // Paired sensitivity. Identical campaign, battle samples and pulls. Only
  // selling spare supplies after this point is switched off.
  const keep=late(base,pool,0,true)
  assert.deepEqual(keep.exchange,base.exchange)
  assert.equal(keep.days[365].won,a.days[365].won)
  const noLateExchange={fromDay:base.day+1,retainedEarlySales:keep.exchange,max365:keep.days[365].max,
    allMaxDay:keep.first.allMax?.day??null,through:keep.day}
  const ranges={}
  for(const k of ['fullBook','allMax']){
    const times=branches.map(b=>b.first[k]?.day).filter(d=>d!==undefined)
    ranges[k]={reached:times.length,days:times.length?[Math.min(...times),Math.max(...times)]:[]}
  }
  const wins180=branches.map(b=>b.days[180].max)
  ranges.max180=[Math.min(...wins180),Math.max(...wins180)]
  assert(a.days[30].max<ROSTER.length)
  if(plan.breaks)assert(a.longestGap>=14)
  if(plan.id==='skilled')assert(a.first.allMax?.day>90&&a.first.allMax.day<=365)
  if(a.max===ROSTER.length)for(const [k,v] of Object.entries(price.all))assert.equal(-a.funds.upgrade[k],v)
  return {plan,throughDay:base.day,replayed:base.recorded,checksum:base.checksum,calibration:rates,
    hour:base.hour,days:a.days,first:a.first,ranges,noLateExchange,
    end:{day:a.day,attempts:a.p.seq,max:a.max,longestGap:a.longestGap,peakLoss:a.peakLoss,peakWinsNoTraining:a.peakDry,
      claims:a.claimCount,exchanges:a.exchange,duplicates:a.duplicates,limits:a.limits,funds:a.funds}}
}

// Matched tactics and unit substitution tests. They never pay profile rewards.
function comparisons(){
  const tactics={auto:0,timed:0,trained:0,under:0}
  const grid=[16,22,38,49,59,80,89,107,128,141,161,179]
  for(const id of grid)for(const tier of [0,1,2]){
    const s=stage(id,tier),ids=builds[suggested(s)]
    const move=g=>pilot(g,s.bossWard?'counter':'tempo')
    for(const [k,policy] of Object.entries({auto:'auto',timed:assist,trained:move,under:move})){
      const r=run(s,policy,{ids,seed,level:k==='under'?Math.max(1,s.level-10):s.level})
      tactics[k]+=Number(r.outcome==='win')
    }
  }
  const routes=[[7,0],[22,0],[59,0],[95,1],[128,1],[179,2]]
  const couriers=[],alternate=[]
  for(const row of ROSTER){
    for(const [order,counts] of [[core,couriers],[[1,17,0,16,2,3],alternate]]){
      const ids=[row.id,...order.filter(n=>ROSTER[n].role!==row.role).slice(0,4)]
      let won=0
      for(const [id,tier] of routes){
        const s=stage(id,tier)
        const r=run(s,g=>{if(!g.tick)assert(act(g,0));pilot(g,s.bossWard?'counter':'tempo')},{ids,seed})
        won+=Number(r.stars>0)
      }
      counts.push(won)
    }
    const raw=resolveUnit(row.id),u=resolveUnit(row.id,{level:MAX_LEVEL,rank:MAX_RANK,gear:MAX_GEAR,evolved:true})
    assert(raw.hp<u.hp&&raw.atk<u.atk)
    assert(couriers[row.id]>0&&alternate[row.id]>0,'No winning route for '+row.id)
  }
  const byRarity=HIRE.map((_,i)=>{
    const group=ROSTER.filter(u=>u.rarity===i+1)
    return {n:group.length,won:group.reduce((t,u)=>t+couriers[u.id],0),played:group.length*routes.length}
  })
  return {tactics:{ids:grid,perPolicy:grid.length*3,wins:tactics},
    leaders:{routes,winsById:couriers,alternateById:alternate,byRarity}}
}
if(!quick){
  const report={seed,start:'2026-12-15',revision,price,checks:checks(),evolution:quickEvolution(),
    assumptions:{flightOverheadSeconds:30,managementSeconds:2,branches:7},journeys:[]}
  for(const plan of plans){
    const j=journey(plan)
    console.log('journey',plan.id,j.throughDay,j.replayed,j.ranges,j.first)
    report.journeys.push(j)
  }
  report.comparisons=comparisons()
  console.log('controls',report.comparisons.tactics,report.comparisons.leaders.byRarity)
  assert.equal(source(),revision,'Source changed during the simulation. Rerun before saving.')
  if(process.argv.includes('--save'))writeFileSync(new URL('../docs/evidence/retention.json',import.meta.url),
    JSON.stringify(report,null,2)+'\n')
}
