// Stress fixed timing scripts as well as pure dispatch. The caller never reads
// an upcoming threat or the stage seed. The last policy knows only when the
// green window opens, and uses exactly the same answer each time.
import {createHash} from 'node:crypto'
import {availableParallelism,setPriority,constants} from 'node:os'
import {writeFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {act} from '../../public/js/battle.js'
import {stage} from '../../public/js/stages.js'
import {run,STARTER,CHAMPION} from './players.mjs'
const formations={starter:STARTER,champion:CHAMPION,echo:[17,1,51,4,2]}
const casts=g=>{
  if(g.tick>=210)act(g,8)
  if(g.tick>=420)act(g,9)
  if(g.tick>=270)act(g,10)
}
function fixed(name,tier){
 const base=tier===0?351:tier===1?338:325
 return g=>{
   if(!g.tick)act(g,11)
   if(name==='green'){
     if(g.warning&&g.tick>=g.warning.perfectTick+5)act(g,7)
     casts(g)
     return
   }
   if(name==='always'){for(const k of [7,8,9,10])act(g,k);return}
   const gap=name==='steady'?333:base
   if(g.tick>=240&&(g.tick-240)%gap===0)act(g,7)
   if(name!=='clock')casts(g)
 }
}
const args=Object.fromEntries(process.argv.slice(2).map(v=>v.replace(/^--/,'').split('=')))
if(isMainThread){
 setPriority(constants.priority.PRIORITY_BELOW_NORMAL)
 const start=performance.now(),jobs=[]
 for(const id of (args.ids?.split(',').map(Number)||Array.from({length:165},(_,i)=>i+15)))for(const tier of [0,1,2])jobs.push([id,tier])
 const threads=Math.max(1,Math.min(4,availableParallelism(),+args.workers||2))
 const data=(await Promise.all(Array.from({length:threads},(_,i)=>new Promise((resolve,reject)=>{
   const w=new Worker(new URL(import.meta.url),{workerData:{jobs:jobs.filter((_,j)=>j%threads===i),args}})
   let rows
   w.on('message',r=>{rows=r})
   w.on('error',reject)
   w.on('exit',code=>code===0&&rows?resolve(rows):reject(Error('worker '+code)))
 })))).flat().sort((a,b)=>a[0].localeCompare(b[0])||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])
 const wins=data.filter(r=>r[4]>0), summary={}
 for(const r of data){
   const x=summary[r[0]]??={n:0,wins:0,three:0}
   x.n++
   if(r[4]>0)x.wins++
   if(r[4]===3)x.three++
 }
 const report={version:1,formations,seconds:+((performance.now()-start)/1000).toFixed(2),summary,
   header:['policy/team/level','seed','tier','id','stars','ticks','digest','perfect','delivered','reason'],
   checksum:createHash('sha256').update(JSON.stringify(data)).digest('hex'),battles:data.length,exceptions:wins.length}
 console.log(JSON.stringify(report))
 if(wins.length)console.log(JSON.stringify(wins.slice(0,12)))
 if(args.out)writeFileSync(args.out,JSON.stringify({...report,wins,data})+'\n')
 if(wins.length)process.exitCode=1
}else{
 const {jobs,args:a}=workerData
 const rows=[]
 for(const [id,tier] of jobs) {
    const s=stage(id,tier)
    for(const seed of (a.seeds||'20261215').split(',').map(Number))
    for(const name of (a.policies||'always,steady,tier,clock,green').split(','))
    for(const group of (a.groups||'starter').split(','))
    for(const level of (a.levels||'0,60').split(',').map(Number)){
     const r=run(s,fixed(name,tier),{ids:formations[group],seed,level:level||s.level,cadence:name==='tier'||name==='clock'?1:name==='steady'?3:9,practice:a.relaxed==='true',verify:a.verify==='true'})
     rows.push([[name,group,level||'advised'].join('/'),seed,tier,id,r.stars,r.ticks,r.digest,r.perfect,r.delivered,r.reason])
    }
 }
 parentPort.postMessage(rows)
}
