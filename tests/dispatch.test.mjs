import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newProfile,missions,pending,pendingCount,awardTasks,change,achievements,achievementCount} from '../public/js/progress.js'
import {coach,replay,result} from '../public/js/battle.js'
import {verifyReceipt} from '../chain/guest.js'

test('Claim all sweeps every overlapping milestone, never twice',()=>{
 const p=newProfile()
 p.totals.wins=11
 p.daily.wins=11
 const saved=structuredClone(p)
 assert.equal(pending(p).length,2)
 assert.equal(pendingCount(p),5)
 assert.deepEqual(p,saved)
 const all=awardTasks(p)
 assert.equal(pendingCount(p),0)
 assert.equal(all.n,5)
 assert.equal(pending(p).length,0)
 assert.equal(achievements(p).find(q=>q.key==='wins').goal,20)
 assert.throws(()=>awardTasks(p),/used/)
 for(let i=0;i<5;i++){
  assert.equal(pendingCount(saved),5-i)
  change(saved,{type:'claim',id:pending(saved)[0].id})
 }
 for(const k of ['coin','stamp','plume','thread'])assert.equal(p[k],saved[k])
 assert.equal(p.claim.length,4)
 assert.ok(achievementCount>200)
})
test('Capped crews retain earned goals and get playable alternatives for unavailable training',()=>{
 for(let day=20700;day<20712;day++){
  const normal=newProfile(false,day),champ=newProfile(true,day)
  const goal=missions(normal)[2]
  if(!['levels','ranks','gear'].includes(goal.key))continue
  assert.equal(missions(champ)[2].key,'three')
  champ.daily[goal.key]=1
  assert.equal(missions(champ)[2].key,goal.key)
  assert.equal(awardTasks(champ,'d2').n,1)
  assert.throws(()=>awardTasks(champ,'d2'),/used/)
 }
})
test('Signed public PvP evidence replays from 26 inputs without network',async()=>{
 const data=JSON.parse(readFileSync(new URL('../public/data/sample.json',import.meta.url),'utf8'))
 const {match,owner,pid,season,voucher}=data
 const sim=replay(match.config,match.inputs)
 assert.equal(match.inputs.length,26)
 assert.equal(result(sim).digest,'2e190688')
 assert.deepEqual(JSON.parse(JSON.stringify(result(sim))),match.result)
 assert.match(coach(sim).en,/bridge/)
 assert.ok(await verifyReceipt(voucher,{pid,owner,season,payload:match}))
 assert.equal(await verifyReceipt(voucher,{pid,owner,season,payload:{...match,result:{...match.result,score:9999999}}}),false)
})
