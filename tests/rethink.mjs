import test from 'node:test'
import assert from 'node:assert/strict'
import {act,coach,step,replay,createBattle,result} from '../public/js/battle.js'
import {stage} from '../public/js/stages.js'
import {STARTER,assist,teamAt} from '../scripts/bots/players.mjs'
import {reviewFlight} from '../public/js/rethink.js'

const seed=20261215
function flight(id=15,tier=0,ids=STARTER,auto=true){
 const s=stage(id,tier),config={stage:s,seed,team:teamAt(s,ids,60)}
 const g=createBattle(config)
 if(auto){act(g,11);step(g,6000)}
 else while(g.outcome==='playing'){assist(g);step(g,5)}
 assert.equal(g.outcome,'loss')
 return {g,record:{config,inputs:g.inputs,digest:result(g).digest,bench:teamAt(s,[69,17,31,57,51],60)}}
}
test('a missed 2–1 can be retimed on the same seed, with no change to the original battle or inventory',()=>{
 const {record}=flight(),before=structuredClone(record)
 const {best,count}=reviewFlight(record)
 assert.equal(count,1)
 assert.deepEqual(record,before)
 assert.deepEqual(best.config,record.config)
 assert.deepEqual(best.inputs.filter(a=>a[1]<7||a[1]>10),record.inputs)
 assert.deepEqual(best.greens.slice(0,2).map(row=>row[1]),[7,8])
 assert.equal(best.result.outcome,'win')
 assert.deepEqual(result(replay(best.config,best.inputs)),best.result)
 assert.notEqual(best.result.digest,record.digest)
 assert.deepEqual(reviewFlight(before),{best,count})
})
test('clean counters plus poor bridge control yield formation advice, not a repetition of an already perfect move',()=>{
 const {record,g}=flight(179,2,STARTER,false)
 assert.equal(g.stats.missed,0)
 assert.equal(g.stats.perfect,6)
 assert.equal(g.stamps,g.stage.postmark.order.length)
 assert.match(coach(g).en,/Bridge held.*guard/i)
 assert(coach(g).th.includes('1.2 วิ'))
 const before=structuredClone(record)
 const {best,count}=reviewFlight(record)
 assert(count>0&&count<=10)
 assert.equal(best.timeIt,false)
 assert.equal(best.result.outcome,'loss')
 assert.deepEqual(record,before)
 assert.deepEqual(best.inputs,record.inputs.slice(0,best.inputs.length))
 const allowed=new Set([...record.config.team,...record.bench].map(u=>u.id))
 assert(best.config.team.every(u=>allowed.has(u.id)))
 assert.equal(new Set(best.config.team.map(u=>u.id)).size,5)
 assert.deepEqual(result(replay(best.config,best.inputs)),best.result)
 assert(best.result.ticks>g.tick||best.result.delivered>g.delivered)
 const other=flight(84,2,[0,45,2,3,16],false)
 assert.match(coach(other.g).th,/เพิ่มโล่หน้า/)
 assert.equal(reviewFlight(other.record).best,null)
})
test('practice rejects a changed digest, PvP, invalid inputs and wins',()=>{
 const {record}=flight()
 assert.throws(()=>reviewFlight({...record,digest:'00000000'}),/unverified/)
 assert.throws(()=>reviewFlight({...record,inputs:[[0,19]]}),/impossible/)
 assert.throws(()=>reviewFlight({...record,config:{...record.config,defense:record.config.team}}),/ineligible/)
 const {best}=reviewFlight(record)
 assert.throws(()=>reviewFlight({...best,digest:best.result.digest}),/unverified/)
})

import {makeBeat} from '../public/js/beat.js'
test('drill jumps to a real warning, accepts exact counters and never mutates its source',()=>{
 for(const id of [15,179]){
  const {record}=flight(id),{best}=reviewFlight(record),copy=structuredClone(best)
  assert.ok(best.greens.length>=2)
  for(const [i,[tick,code,green,until]] of best.greens.entries()){
   const beat=makeBeat(best,i)
   assert.equal(beat.until-beat.green,24)
   assert.equal(beat.g.tick,Math.max(0,tick-90))
   assert.equal(beat.press(0),false)
   while(beat.g.tick<tick)beat.advance()
   assert.equal(beat.target,true)
   assert.equal(beat.g.warning.perfectTick,green)
   assert.equal(beat.g.warning.endTick,until)
   assert.equal(beat.press(code),true)
   assert.equal(beat.outcome.kind,'hit')
   assert.equal(beat.g.inputs.at(-1)[0],tick)
   assert.equal(beat.press(code),false)
   for(let j=0;j<26&&!beat.finished;j++)beat.advance()
   assert.ok(beat.finished)
  }
  const miss=makeBeat(best,0)
  for(let i=0;i<180&&!miss.finished;i++)miss.advance()
  assert.equal(miss.outcome.kind,'miss')
  assert(miss.finished)
  const early=makeBeat(best,0)
  assert(early.press(early.code));assert.equal(early.outcome.kind,'early')
  assert.throws(()=>makeBeat(best,500),/input/)
  assert.deepEqual(copy,best)
 }
})

import {compareTiming} from '../public/js/rethink.js'
import {newProfile,seedFor} from '../public/js/progress.js'
import {lineup} from '../public/js/roster.js'
test('stage comparison uses the actual auto opening and a separately replayable timing policy',()=>{
 const p=newProfile(true),team=lineup(p,[31,1,2,3,69])
 const inputs=[[0,6],[0,1],[0,11]]
 for(const practice of [false,true])for(let n=0;n<12;n++){
    const config={stage:stage(179),seed:seedFor(n,179,0),team,practice}
    const {g,res,best}=compareTiming(config,inputs)
    assert.equal(best.config,config)
    assert.deepEqual(g.inputs,inputs)
    assert.ok(best.greens.length>0)
    assert.deepEqual(best.inputs.filter(([,code])=>code<7||code>10),inputs)
    assert.equal(result(replay(config,best.inputs)).digest,best.result.digest)
    assert.equal(result(replay(config,inputs)).digest,res.digest)
    if(!practice&&!n){
       assert.equal(res.delivered,0)
       assert.equal(best.result.delivered,7)
       assert.equal(best.stamps,2)
       assert.equal(best.result.outcome,'win')
    }
 }
})


test('a slow opener uses two actual named slots across atypical teams, with both languages',()=>{
 const p=newProfile(true)
 for(const ids of [[31,1,2,3,69],[0,1,2,3,16],[5,9,11,30,19],[0,4,10,16,32],[0,3,4,11,17]]){
   const team=lineup(p,ids)
   const config={team,stage:stage(179),seed:seedFor(0,179,0)}
   const g=replay(config,[]),tip=coach(g)
   const occupied=[...tip.en.matchAll(/slot ([1-5])/g)].map(m=>Number(m[1])-1)
   assert.equal(new Set(occupied).size,2)
   for(const i of occupied){
      assert.ok(tip.th.includes(team[i].name.th+' ช่อง '+(i+1)))
      assert.ok(tip.en.includes(team[i].name.en+' in slot '+(i+1)))
   }
   const forced={...g,stats:{...g.stats,firstDeploy:0,deploys:3,air:900,missed:0,warningHits:0},reason:'home'}
   const air=coach(forced)
   if(team.every(u=>u.role!=='ace'&&u.skill!=='dive'))assert.match(air.en,/Add an ace/)
   else assert.match(air.en,/in slot/)
 }
})

