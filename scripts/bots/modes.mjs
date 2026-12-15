// Time-boxed CPU passes for launch challenges, raids, rival styles and tower scale.
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import os from 'node:os'
import assert from 'node:assert/strict'
import { challenge, calendar, dayNumber, EVENTS } from '../../public/js/events.js'
import { act, step, createBattle, result, replay, HZ } from '../../public/js/battle.js'
import { stage, ISLANDS, BOSSES } from '../../public/js/stages.js'
import { ROSTER } from '../../public/js/roster.js'
import { teamAt, builds, adaptive, assist, suggested } from './players.mjs'

const opts=Object.fromEntries(process.argv.slice(2).map(a=>{
  const [key,...v]=a.replace(/^--/,'').split('=')
  return [key,v.length?v.join('='):true]
}))
if(opts.background)os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL)
const seed=20261215
const start=performance.now()
const day=dayNumber(Date.UTC(2026,11,15,6))
const records={},failures=[]
function audit(check,label,detail) {
  if(!check)failures.push({label,detail})
}
function challenges(full){
  const lists={daily:full?365:5,weekly:full?53:5,event:EVENTS.length}
  const material=[]
  for(const [name,n]of Object.entries(lists)) {
    let certified=0,trials=0,average=0
    for(let j=0;j<n;j++)for(let tier=0;tier<3;tier++){
      const offset=j*(name==='weekly'?7:name==='event'?3:1)
      const date=day+offset
      const route=challenge(name,calendar(date),tier)
      if(route.certified)certified++
      trials+=route.trials.length
      average+=route.reference.seconds
      const row=[name,date,tier,route.id,route.directorSeed,route.trials.length,route.pressure,route.reference.seconds,route.certified]
      material.push(row)
      audit(route.certified,name,row)
    }
    console.log(name,JSON.stringify({tested:n*3,certified,trials,meanSeconds:Math.round(average/n/3)}))
  }
  records.challenges=material
}
const candidates=s=>[
  [suggested(s),'tempo'],['break','counter'],['scout','tempo'],['escort','assist'],
  ['jet','bank'],['iron','snipe'],['chorus','counter'],['party','counter'],
  ['dusk','mend'],['flight','snipe'],['party','tempo'],['press','bank'],
  ['snow','intercept'],['iron','rescue'],['break','snipe','boots'],['burn','intercept','boots']
]
function* optionsFor(s) {
  yield* candidates(s)
  // Short tower departures and fog can favor a faster kit. Try alternate gear
  // and dispatch orders before concluding a floor cannot be cleared.
  if(s.mode==='tower')for(const gear of ['boots','bell','bag'])
    for(const plan of ['flank','snipe','intercept','bank','rush','tempo','counter','hold','rescue'])
      for(const build of Object.keys(builds))yield [build,plan,gear]
}
function solve(s,level=s.level) {
  let best=null
  const seen=new Set()
  for(const [build,plan,gear]of optionsFor(s)){
    const gearType=gear??(plan==='snipe'?'bell':'bag')
    const key=[build,plan,gearType].join('/')
    if(seen.has(key))continue
    seen.add(key)
    const r=adaptive(s,build,plan,{level,gearType,seed})
    if(!best||r.stars>best.stars||r.stars===best.stars&&r.score>best.score)
      best={level,build,plan,gearType,stars:r.stars,score:r.score,seconds:Math.round(r.ticks/HZ),digest:r.digest}
    if(r.stars)break
  }
  const replayed=adaptive(s,best.build,best.plan,{level,gearType:best.gearType,seed,verify:true})
  assert.equal(replayed.digest,best.digest)
  return {...best,attempts:seen.size}
}
function raids(){
  const rows=[]
  for(let tier=0;tier<3;tier++)for(const {id} of BOSSES) {
    const s=stage((id%12)*15+14,tier,'raid',id)
    const r=solve(s)
    rows.push({tier,id,...r})
    audit(r.stars>0,'raid',{tier,id,...r})
  }
  console.log('raids',rows.filter(r=>r.stars>0).length,'/',rows.length)
  records.raids=rows
}
function tower(){
  const rows=[]
  const sample=[1,2,3,4,5,10,15,20,25,30,35,40,45,48,50,60,70,80,90,100,130,160,200,250,300,500,1000]
  const high=[1200,1500,1800,2000,5000,10000,100000,1000000]
  const mixed=Array.from({length:90},(_,i)=>(i+1)*11)
  const bosses=Array.from({length:50},(_,i)=>(i+1)*20)
  for(const tier of (opts.deep?[0,1,2]:[0])){
    const floors=opts.deep?(tier?[...new Set([...sample,...bosses,...mixed,...high])].sort((a,b)=>a-b):
      [...Array.from({length:1000},(_,i)=>i+1),...high]):sample
    for(const floor of floors){
      const s=stage((floor-1)%180,tier,'tower',floor)
      const r=solve(s)
      rows.push({floor,tier,pressure:s.pressure,...r})
      audit(r.stars>0,'tower',{floor,tier,...r})
    }
  }
  console.log('tower',rows.filter(r=>r.stars>0).length,'/',rows.length,'at suggested growth')
  records.tower=rows
}
function arena(){
  const rows=[]
  for(const {id} of ISLANDS)for(const style of ['rush','hold','counter'])for(const offense of ['auto','assist','mash']){
    const s=stage(id*15,0,'arena',day)
    const cfg={stage:s,team:teamAt(s),defense:teamAt(s),seed,style}
    const g=createBattle(cfg)
    g.silent=true
    while(g.outcome==='playing'){
      if(offense==='auto'&&g.tick===0)act(g,11)
      if(offense==='assist')assist(g)
      if(offense==='mash')for(const k of [0,1,2,3,4,7,8,9,10])act(g,k)
      step(g,9)
    }
    const r=result(g)
    assert.deepEqual(r,result(replay(cfg,g.inputs)))
    rows.push({id,style,offense,stars:r.stars,ticks:r.ticks,reason:r.reason,perfect:r.perfect,digest:r.digest})
  }
  for(const offense of ['auto','assist','mash']){
    const count=rows.filter(x=>x.offense===offense&&x.stars>0).length
    console.log('arena',offense,count,'wins of 36')
    if(offense==='assist')audit(count>0,'arena',offense)
    if(offense==='auto')audit(count<36,'arena',offense)
  }
  records.arena=rows
}

function couriers(){
  // Give each courier a genuine route to win, once per form, with their role active.
  const samples={runner:[21,31,16],guard:[15,22,61],medic:[60,90,48],area:[20,68,109],ace:[31,38,123],trick:[27,75,108]}
  const rows=[]
  for(const unit of ROSTER)for(const evolved of [false,true]){
    const base=unit.role==='runner'?'scout':'break'
    const ids=builds[base].map(n=>ROSTER[n].role===unit.role?unit.id:n)
    assert.equal(ids.filter(n=>n===unit.id).length,1)
    let packed=null
    for(const id of samples[unit.role]){
      const s=stage(id)
      const level=evolved?25:Math.min(19,s.level)
      const team=teamAt(s,ids,level)
      const slot=ids.indexOf(unit.id)
      const r=adaptive(s,base,'tempo',{team,seed,verify:true})
      const actions=r.log.filter(([,code])=>code===slot).length
      packed={id:unit.id,evolved,stage:id,level,actions,stars:r.stars,digest:r.digest}
      if(r.stars&&actions)break
    }
    rows.push(packed)
    audit(packed.actions>0&&packed.stars>0,'courier',packed)
  }
  console.log('couriers',rows.filter(r=>r.stars&&r.actions).length,'/',rows.length,'active and cleared')
  records.couriers=rows
}
console.log(JSON.stringify({pid:process.pid,mode:opts.only||'all',startDay:day}))
const groups={challenges:()=>challenges(!!opts.year),raids,tower,arena,couriers}
if(opts.only)groups[opts.only]()
else for(const test of Object.values(groups))test()
const checksum=createHash('sha256').update(JSON.stringify(records)).digest('hex')
const summary={checksum,seconds:Math.round((performance.now()-start)/10)/100,failures:failures.length}
console.log(JSON.stringify(summary))
if(opts.out)await writeFile(String(opts.out),JSON.stringify({summary,failures,records})+'\n')
if(failures.length){console.log('First failures',JSON.stringify(failures.slice(0,14)));process.exitCode=1}
