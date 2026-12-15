// A timed response is an actual tactic. Test whether a fixed response plus a
// single strong formation can solve all of the routes without changing team.
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
import { stage, ROUTES } from '../../public/js/stages.js'
import { act } from '../../public/js/battle.js'
import { assist, run, CHAMPION, STARTER, builds, pilot } from './players.mjs'

const args=Object.fromEntries(process.argv.slice(2).map(a=>{
  const [name,...v]=a.replace(/^--/,'').split('=')
  return [name,v.length?v.join('='):true]
}))
if(args.background)os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
const seed=Number(args.seed??20261215)
const start=performance.now()
const rows=[]
const summary={}
const test=(name,policy,ids)=>{
  const ticks=[],wins=[0,0,0],gold=[0,0,0]
  let firstFailure=null
  for(let t=0;t<3;t++)for(let id=15;id<ROUTES;id++){
    const s=stage(id,t)
    const r=run(s,policy,{ids,seed})
    rows.push([name,id,t,r.stars,r.ticks,r.digest])
    if(!r.stars&&!firstFailure)firstFailure={id,tier:t,reason:r.reason}
    if(!r.stars)continue
    wins[t]++
    if(r.stars===3)gold[t]++
    ticks.push(r.ticks)
  }
  summary[name]={ids,wins,gold,firstFailure,allCleared:ticks.length===3*(ROUTES-15)}
  if(summary[name].allCleared)process.exitCode=1
  console.log(name,JSON.stringify(summary[name]))
}
if(args.stress){
  // Cover every initial weather offset twice on the routes with the largest
  // stat gap between a level 60 returning player and the suggested level.
  const hits=[]
  for(let id=15;id<60;id++){
    const s=stage(id)
    for(let n=0;n<58;n++){
      const r=run(s,'mash',{seed:n,level:60,practice:!!args.relaxed})
      const row=[id,n,r.stars,r.ticks,r.digest]
      rows.push(row)
      if(r.stars)hits.push(row)
    }
  }
  summary.stress={battles:rows.length,wins:hits.length,relaxed:!!args.relaxed,examples:hits.slice(0,18)}
  if(hits.length)process.exitCode=1
  console.log('stress',JSON.stringify(summary.stress))
} else {
  // Give the same units a highly favorable reaction time. The fourth policy
  // also varies dispatch timing and upgrades by reading both fronts every 0.3s.
  const perfect=g=>{
    if(!g.tick)act(g,11)
    if(g.warning&&g.tick>=g.warning.perfectTick+5)act(g,7)
  }
  test('perfectGuard',perfect,CHAMPION)
  test('timedSkills',assist,CHAMPION)
  test('timedStarters',assist,STARTER)
  test('timedOrders',g=>pilot(g,'tempo'),builds.break)
}
const checksum=createHash('sha256').update(JSON.stringify(rows)).digest('hex')
const seconds=Math.round((performance.now()-start)/10)/100
console.log(JSON.stringify({seconds,checksum,rows:rows.length}))
if(args.out)await writeFile(String(args.out),JSON.stringify({seed,checksum,seconds,summary,rows})+'\n')
