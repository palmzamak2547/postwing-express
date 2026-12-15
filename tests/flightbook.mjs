import test from 'node:test'
import assert from 'node:assert/strict'
import {newProfile,configFor,recheck,settle,change,assignForge} from '../public/js/progress.js'
import {createBattle,act,step,result} from '../public/js/battle.js'
import {calendar} from '../public/js/events.js'
import {assemble,parseKit} from '../public/js/forge.js'
import {awardSeal,passport,bindings} from '../public/js/flightbook.js'
import {fromBook} from '../public/js/roster.js'

const flight=(id,island=0,tier=0)=>({stage:{mode:'campaign',island,tier},team:[{id}],total:[120],outcome:'win'})
test('only a replayed win with a deployed first slot opens a captain’s letter',()=>{
 const p=newProfile(),cal=calendar(p.day),req={id:0,mode:'campaign',tier:0,seq:p.seq,ids:p.team}
 const g=createBattle(configFor(p,req,cal))
 act(g,1);act(g,0);act(g,11);step(g,5000)
 assert.equal(g.outcome,'win')
 const cmd={req,inputs:g.inputs,digest:result(g).digest,seal:{id:2,grade:3,island:11}}
 const v=recheck(p,cmd,cal)
 assert.throws(()=>recheck(p,{...cmd,digest:'different'},cal),/conflict/)
 assert.deepEqual(p.seals,{})
 const info=settle(p,v.g,v.res)
 assert.deepEqual(info.seal,{id:0,island:0,covered:1,grade:1,letter:1})
 assert.equal(passport(p,0).covered,1);assert.equal(passport(p,2).covered,0)
 assert.equal(awardSeal(p,v.g),undefined)
 for(const g of [{...flight(1),total:[0,120]},{...flight(1),outcome:'loss'},{...flight(1),stage:{mode:'raid',tier:0,island:4}},flight(98),flight(1,12),flight(1,-1),flight(1,2,4)])assert.equal(awardSeal(p,g),undefined)
 assert.equal(passport(p,1).covered,0)
})
test('all islands fit in 24 bits, letters arrive once at 1 and 12, grades only improve',()=>{
 const p=newProfile()
 delete p.seals
 const u=assemble(parseKit('กระต่ายสีม่วงจากตรัง'), 'f3456789')
 assignForge(p,u)
 for(const id of [1,u.id]){
   for(let n=0;n<12;n++){
     assert.equal(awardSeal(p,flight(id,n,0)).letter,n===0?1:n===11?12:0)
     assert.equal(awardSeal(p,flight(id,n,2)).letter,0)
     assert.equal(awardSeal(p,flight(id,n,1)),undefined)
     const b=passport(p,id);assert.equal(b.covered,n+1);assert.equal(b.gold,n+1)
   }
   assert.equal(p.seals[id].marks,0xffffff)
 }
 assert.equal(passport(p,3).covered,0)
})
test('covers are per-courier, cosmetic, gated, server-priced, and cannot be double charged',()=>{
 const p=newProfile(),hero=fromBook(p,0),bad=structuredClone(p)
 const buy=(index,id=0)=>change(p,{type:'cover',index,id,price:0,coin:999999})
 for(const index of [-1,5,0.5,'1',null,{},'__proto__'])assert.throws(()=>buy(index),/input/)
 for(const id of ['0',35,'__proto__','toString',false])assert.throws(()=>buy(0,id),/unit/)
 assert.throws(()=>buy(1),/locked/);assert.deepEqual(p,bad)
 p.coin=799;awardSeal(p,flight(0))
 assert.throws(()=>buy(1),/funds/);assert.equal(p.coin,799);assert.equal(passport(p,0).owned,1)
 p.coin=36000
 for(let i=1;i<=4;i++){
   const [n,price]=bindings[i]
   for(let j=1;j<n;j++)awardSeal(p,flight(0,j))
   assert.equal(buy(i).paid,price);assert.equal(buy(0).paid,0);assert.equal(buy(i).paid,0)
   assert.equal(passport(p,0).cover,i)
   assert.equal(passport(p,1).cover,0)
 }
 assert.equal(p.coin,0)
 assert.deepEqual(fromBook(p,0),hero)
 assert.equal(passport(newProfile(true),71).gold,12)
})

