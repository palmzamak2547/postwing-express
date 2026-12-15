// Run from POSTWING: node scripts/bots/campaign.mjs --workers=2 --seeds=1,20261215
// Optional --out=... writes a compact, reproducible certificate. No production data.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import os from 'node:os'
import { run, adaptive, BLIND, suggested, builds, blindTeam } from './players.mjs'
import { stage, ROUTES } from '../../public/js/stages.js'
import { HZ } from '../../public/js/battle.js'

const args=Object.fromEntries(process.argv.slice(2).map(a=>{
  const [name,...v]=a.replace(/^--/,'').split('=')
  return [name,v.length?v.join('='):true]
}))
const profile=args.profile||'campaign'
if(isMainThread&&args.background)os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
if(!['adaptive','blind','campaign','medals'].includes(profile))throw new Error('use --profile=adaptive, blind, campaign, or medals')
const seeds=String(args.seeds??'1').split(',').map(Number)
if(!seeds.length||seeds.some(n=>!Number.isInteger(n)||n<0||n>0xffffffff))throw new Error('uint32 seeds required')
const workers=Math.max(1,Math.min(4,Number(args.workers)||1))
if(!Number.isInteger(workers))throw new TypeError('workers must be an integer')
const tiers=String(args.tiers??'0,1,2').split(',').map(Number)
const ids=args.ids?String(args.ids).split(',').map(Number):Array.from({length:ROUTES},(_,i)=>i)
const blind=profile==='campaign'||profile==='blind'
const coach=profile!=='blind'
const medals=profile==='medals'
const practice=!!args.relaxed
const attempts=[
 ['escort','bank'], ['scout','flank'], ['break','bank'], ['convoy','flank'],
 ['escort','tempo','boots'], ['scout','hold','boots'], ['break','tempo','bell'], ['escort','tempo','bell'],
 ['break','snipe'], ['escort','assist'], ['scout','tempo'], ['convoy','bank'],
 ['line','hold'], ['dusk','bank'], ['flare','snipe'], ['party','bank'], ['flight','snipe'],
 ['reach','flank'], ['press','bank'], ['shock','snipe'], ['iron','bank'], ['thermal','hold'],
 ['iron','snipe'], ['party','tempo','bell'], ['chorus','bank','bell'], ['jet','bank','bell'],
 ['snow','mend'], ['scrappy','tempo'], ['dash','flank'], ['burn','snipe'], ['rapid','rush'],
 ['break','bank','boots'],['escort','rescue','boots'],['jet','tempo','boots'],['jet','flank','boots'],
 ['thermal','tempo'],['tandem','bank','boots'],['sprinter','bank','boots'],
 ['tandem','snipe',['boots','boots','boots','boots','bell'],6],
 ['tandem','tempo',['bell','boots','boots','boots','boots'],7],['tandem','snipe','bell']
]
function examine([id,tier,seed]) {
  const s=stage(id,tier)
  const row={id,tier,seed,level:s.level}
  if(blind) {
    row.blind=BLIND.map(policy=>{
      const r=run(s,policy,{seed,practice,level:args.max?60:s.level,cadence:args.cadence?Number(args.cadence):undefined})
      return r.stars
    })
  }
  if(coach){
    const desired=medals?3:1
    let attemptsMade=0,best=null
    const levels=[args.max?60:s.level]
    if(medals&&levels[0]<60)levels.push(60)
    const counter=s.bossWard?[['break','counter'],['scout','intercept','bell'],['convoy','rescue','boots'],['jet','counter','bell'],['chorus','intercept','bell']]:[]
    outer: for(const level of levels)for(const [team,plan,gearType='bag',cadence=9] of [[suggested(s),'tempo'],...counter,...attempts]) {
      const r=adaptive(s,team,plan,{level,seed,gearType,cadence,practice})
      attemptsMade++
      if(!best||r.stars>best.stars||r.stars===best.stars&&r.ticks<best.ticks){
        best={team,plan,gearType,cadence,usedLevel:level,ticks:r.ticks,stars:r.stars,delivered:r.delivered,hp:r.hp,
              perfect:r.perfect,peak:r.peak,digest:r.digest}
      }
      if(best.stars>=desired)break outer
    }
    const check=adaptive(s,best.team,best.plan,{level:best.usedLevel,seed,gearType:best.gearType,cadence:best.cadence,practice,verify:true})
    if(check.digest!==best.digest)throw new Error('policy drift at '+[seed,id,tier])
    row.coach={...best,attempts:attemptsMade}
  }
  return row
}
function summarize(rows){
  const failures=[],exceptions=[]
  const targets=rows.filter(x=>x.id>=15)
  const result={
    scenarios:rows.length,afterFirstIsland:targets.length,
    blindWins:blind?Object.fromEntries(BLIND.map((p,k)=>[p,targets.filter(x=>x.blind[k]).length])):null,
    blindFights:blind?rows.length*BLIND.length:0,
    cleared:coach?rows.filter(x=>x.coach.stars).length:null,
    threeStars:coach?rows.filter(x=>x.coach.stars===3).length:null,
    requiredNewPlan:coach?rows.filter(x=>x.coach.attempts>1).length:null,
    distinctPlans:coach?new Set(rows.map(x=>x.coach.team+'/'+x.coach.plan)).size:null,
    countOfPolicyTrials:coach?rows.reduce((v,x)=>v+x.coach.attempts,0):null,
    replaysChecked:coach?rows.length:0,exceptions,failures
  }
  for(const x of rows){
    if(blind && x.id>=15 && x.blind.some(Boolean))
      exceptions.push({id:x.id,tier:x.tier,seed:x.seed,won:BLIND.filter((p,k)=>x.blind[k])})
    if(coach&&x.coach.stars<(medals?3:1))failures.push({id:x.id,tier:x.tier,seed:x.seed,stars:x.coach.stars})
  }
  return result
}
function chunk(jobs){
  const rows=[]
  for(const job of jobs)rows.push(examine(job))
  return rows
}
if(!isMainThread)parentPort.postMessage(chunk(workerData))
else{
  const now=performance.now()
  const jobs=[]
  for(const seed of seeds)for(const t of tiers)for(const id of ids)jobs.push([id,t,seed])
  console.log('POSTWING balance',JSON.stringify({pid:process.pid,profile,seeds,tiers,jobs:jobs.length,workers}))
  const rows=workers===1?chunk(jobs):(await Promise.all(
    Array.from({length:workers},(_,index)=>new Promise((resolve,reject)=>{
      const w=new Worker(new URL(import.meta.url),{argv:process.argv.slice(2),workerData:jobs.filter((_,k)=>k%workers===index)})
      let result
      w.once('error',reject)
      w.once('message',r=>{result=r})
      w.once('exit',status=>status===0&&result?resolve(result):reject(new Error('simulation worker stopped')))
    }))
  )).flat()
  rows.sort((a,b)=>a.seed-b.seed||a.tier-b.tier||a.id-b.id)
  const summary=summarize(rows)
  const seconds=Math.round((performance.now()-now)/10)/100
  const checksum=createHash('sha256').update(JSON.stringify(rows)).digest('hex')
  const reductions=tiers.map(t=>{
    const subset=rows.filter(x=>x.tier===t)
    return {tier:t,stages:subset.length,blindExceptions:subset.filter(x=>x.id>=15&&x.blind?.some(Boolean)).length,
      wins:subset.filter(x=>x.coach?.stars).length,mastered:subset.filter(x=>x.coach?.stars===3).length,
      timeMean:coach?Math.round(subset.reduce((a,b)=>a+b.coach.ticks,0)/subset.length/HZ*10)/10:null,
      peak:coach?Math.max(...subset.map(x=>x.coach.peak)):null}
  })
  if(args.out)await writeFile(String(args.out),JSON.stringify({
    format:1,profile,seeds,tiers,workers,seconds,checksum,
    maxBlind:!!args.max,maxTeam:!!args.max,relaxed:practice,blindTeams:Object.fromEntries(BLIND.map(p=>[p,blindTeam(p)])),
    builds,summary,reductions,rows
  })+'\n')
  const {exceptions,failures,...counts}=summary
  console.log(JSON.stringify({seconds,checksum,counts,reductions,exceptions:exceptions.length,failures:failures.length}))
  if(exceptions.length)console.log('Blind wins after Sunport, first 20:',JSON.stringify(exceptions.slice(0,20)))
  if(failures.length)console.log('Unsolved by budgeted policies, first 20:',JSON.stringify(failures.slice(0,20)))
  if(exceptions.length||failures.length)process.exitCode=1
}
