import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {trial,compare,seconds} from '../public/js/race.js'
import {createBattle,act,step,replay} from '../public/js/battle.js'
import {verifyReceipt,verifyPayload} from '../chain/guest.js'
import {wingLetters} from '../public/js/wingletters.js'
import {ROSTER} from '../public/js/roster.js'
const read=k=>JSON.parse(readFileSync(new URL('../public/data/'+k+'.json',import.meta.url),'utf8'))
const cases={...read('trang'),...read('exhibits'),PvP:read('sample')}
const prepare=entry=>{
  const {voucher:v,pid,match:payload,spec}=entry
  const card={kind:v.kind,pid,units:[{...spec?.unit,evolved:!!v.typedData.message.form}]}
  return trial({card,v,payload})
}

test('eight signed challenges keep the certified seed and bind their original replay or form',async()=>{
 assert.equal(Object.keys(cases).length,8)
 for(const entry of Object.values(cases)){
  const copy=structuredClone(entry),c=prepare(entry)
  const {voucher:v,owner,season,pid}=entry
  assert.equal(await verifyReceipt(v,{pid,owner,season,payload:entry.spec||entry.match}),true)
  assert.equal(new Set(c.config.team.map(u=>u.id)).size,5)
  if(c.original){
   const fixed={...entry.match,result:c.original}
   assert.equal(await verifyPayload(v,fixed),true)
   const altered={...fixed,result:{...c.original,ticks:c.original.ticks+1}}
   assert.equal(await verifyPayload(v,altered),false)
   assert.equal(c.config.seed,entry.match.config.seed)
   const g=replay(c.config,entry.match.inputs)
   assert.equal(compare(c,g).goal,false)
  }else{
   const g=createBattle(c.config)
   assert.equal(c.config.seed,v.anchor.seed)
   assert.equal(g.team[0].id,entry.spec.unit.id)
   assert.equal(!!g.team[0].evolved,!!v.typedData.message.form)
   act(g,0);act(g,11);step(g,2500)
   assert.equal(compare(c,g).goal,true)
  }
  assert.deepEqual(entry,copy)
 }
})
test('a player can beat both signed loan records, only with the helper',()=>{
 const plays=[
  ['Relay',[[0,0],[0,1],[0,11],[0,8],[70,5],[210,10],[252,7],[312,9]],340],
  ['Borrow',[[0,2],[0,0],[0,11],[0,5],[150,8],[252,7],[312,9]],326]
 ]
 for(const [name,log,ticks] of plays){
   const c=prepare(cases[name]),g=replay(c.config,log)
   assert.equal(g.tick,ticks)
   assert.equal(compare(c,g).goal,true)
   assert.equal(compare(c,{...g,usedHelper:false}).goal,false)
   assert.equal(compare(c,{...g,outcome:'loss'}).goal,false)
   assert.ok(c.splits.length>=3)
   assert.equal(seconds(1),'0.03')
 }
})
test('the flight book has an opening and a closing letter for every captain in both languages',()=>{
 assert.equal(wingLetters.length,ROSTER.length)
 assert.ok(wingLetters.every(row=>row.length===4&&row.every(x=>typeof x==='string'&&x.length>35)))
 assert.equal(new Set(wingLetters.flat()).size,ROSTER.length*4)
})


test('the signed 5–0 win uses the level-one Thai forge and a faster human-paced opening exists',()=>{
 const {Dew,Sprint}=cases
 const c=prepare(Sprint)
 assert.equal(c.config.team[0].id,Dew.spec.unit.id)
 assert.equal(Dew.spec.unit.kind,'hornbill')
 assert.equal(Dew.spec.unit.role,'medic')
 assert.ok(c.config.team.every(u=>u.level===1))
 assert.deepEqual([c.original.ticks,c.original.delivered,c.original.rivalDelivered],[1557,5,0])
 const changes=[[0,1],[8,11],...Sprint.match.inputs.slice(2).filter(([tick])=>tick<1272)]
 const faster=replay(c.config,changes)
 assert.equal(compare(c,faster).goal,true)
 assert.equal(faster.tick,1272)
})
test('offline testnet reports are scoped to all eight signed receipts and show no permanent changes',()=>{
 const runs=read('personal')
 assert.equal(Object.keys(runs).length,8)
 for(const {voucher:v} of Object.values(cases)){
  const t=runs[v.digest]
  assert.equal(t.digest,v.digest)
  assert.equal(t.kind,v.kind)
  assert.equal(t.chainId,25925)
  assert.equal(t.method,'eth_simulateV1')
  assert.equal(t.calls,t.checks.length)
  assert.ok(t.nonceRejected&&t.repeatRejected&&t.simulated)
  assert.equal(t.reverted,2)
  assert.equal(t.broadcast,false)
  assert.equal(t.contractInstalled,false)
  if(t.standing)assert.equal(t.standing.score,v.typedData.message.score)
 }
})

