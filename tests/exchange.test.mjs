import {test} from 'node:test'
import assert from 'node:assert/strict'
import {change,newProfile} from '../public/js/progress.js'
import {EXCHANGES} from '../public/js/economy.js'

test('one confirmed bundle is worth the same as individual conversions',()=>{
 for(const [id,[units,n]] of Object.entries(EXCHANGES))for(const lots of [1,5,10]){
   const p=newProfile(true),q=structuredClone(p)
   const receipt=change(p,{type:'exchange',id,lots,coin:999999})
   assert.equal(p.coin,q.coin+n*lots)
   assert.equal(p[id],q[id]-units*lots)
   assert.deepEqual(receipt,{grants:{coin:n*lots}})
   for(let i=0;i<lots;i++)change(q,{type:'exchange',id})
   assert.deepEqual(p,q)
 }
})
test('forged quantities and short payments fail without changing balances',()=>{
 const p=newProfile(true)
 for(const lots of [0,-1,1.5,11,true,'10',null,[1],{},Infinity,NaN]){
    const q=structuredClone(p)
    assert.throws(()=>change(q,{type:'exchange',id:'thread',lots}),/input/)
    assert.deepEqual(q,p)
 }
 for(const id of ['__proto__', ['stamp'], 0, null,'coin']){
    const q=structuredClone(p)
    assert.throws(()=>change(q,{type:'exchange',id,lots:1}),/input/)
    assert.deepEqual(q,p)
 }
 p.thread=EXCHANGES.thread[0]*10-1
 const q=structuredClone(p)
 assert.throws(()=>change(q,{type:'exchange',id:'thread',lots:10}),/funds/)
 assert.deepEqual(q,p)
})

