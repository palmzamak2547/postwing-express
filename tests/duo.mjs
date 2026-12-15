import test from 'node:test'
import assert from 'node:assert/strict'
import {raidPairs,raidTape,partnerScores} from '../public/js/raid-pairs.js'
import {newProfile,publicCard} from '../public/js/progress.js'
import {replay,result} from '../public/js/battle.js'
test('A raid pair needs two players on different bosses, even when one record is huge',()=>{
 const me={0:240,1:45000},friend={1:12}
 assert.deepEqual(raidPairs(me,friend,'x','y')[0],{me:0,friend:1,own:240,other:12,count:2,complete:true,points:252})
 assert.equal(raidPairs(me,me,'x','x')[0].complete,false)
 assert.equal(raidPairs({0:100},{0:110})[0].complete,false)
 assert.equal(raidPairs(me,undefined).filter(r=>r.complete).length,0)
 assert.equal(raidPairs({0:1},{1:-50})[0].complete,false)
 assert.equal(raidPairs(me,{0:Infinity,1:'20'})[0].complete,false)
})
test('Both phones credit the same winning orientation and the next best attempt can swap sides',()=>{
 for(const t of [0,15,50,144]){
  const a={0:40,1:50},b={0:40,1:t}
  const r=raidPairs(a,b,'Z','A')[0],s=raidPairs(b,a,'A','Z')[0]
  assert.ok(r.complete)
  assert.equal(r.points,s.points);assert.equal(r.me,s.friend);assert.equal(r.other,s.own)
  assert.equal(s.points,Math.max(90,t+40))
 }
 assert.equal(raidPairs({16:10,17:5},{16:4,17:3})[8].me,16)
 assert.equal(raidPairs({16:10,17:10},{16:4,17:3})[8].me,17)
})
test('Every bot partner is an exact, watchable, normal-tier win at the suggested level',()=>{
 assert.equal(partnerScores.length,18)
 for(let i=0;i<18;i++){
  const t=raidTape(i),s=t.config.stage
  assert.equal(s.mode,'raid');assert.equal(s.tier,0);assert.equal(s.variant,i)
  assert.ok(t.config.team.every(u=>u.level===s.level))
  const r=result(replay(t.config,t.inputs))
  assert.equal(r.outcome,'win');assert.equal(r.score,partnerScores[i])
  assert.equal(r.digest,t.result.digest);assert.equal(r.ticks,t.result.ticks)
 }
 assert.throws(()=>raidTape(18),/input/)
})
test('Public raid history is bounded to scores. Pairing is read-only and grants no currency',()=>{
 const player=newProfile()
 player.raid={0:9001,17:100,18:99999,sample:700}
 const before=JSON.stringify(player)
 const view=publicCard(player,'Z')
 assert.equal(view.raid.length,18);assert.equal(view.raid[0],9001)
 assert.equal(view.raid[17],100);assert.ok(!view.raid.includes(99999))
 assert.equal(raidPairs(view.raid,partnerScores).filter(r=>r.complete).length,2)
 assert.equal(JSON.stringify(player),before)
})
