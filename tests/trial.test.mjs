import test from 'node:test'
import assert from 'node:assert/strict'
import {buildLab} from '../server/trial.js'
import {buildSimulation} from '../chain/simulate-kub.mjs'
import actual from '../public/data/trial.json' with {type:'json'}
import exhibits from '../public/data/exhibits.json' with {type:'json'}
import PvP from '../public/data/sample.json' with {type:'json'}
import artifact from '../docs/evidence/kub-dry-run.artifact.json' with {type:'json'}

test('all four public receipts produce the same call sequence as the recorded KUB simulation',()=>{
 const plan=buildSimulation(artifact,{PvP,...exhibits})
 assert.equal(plan.request.method,'eth_simulateV1')
 assert.equal(plan.request.params[0].blockStateCalls[0].calls.length,actual.calls)
 assert.equal(actual.calls,36)
 assert.equal(actual.reverted,14)
 assert.equal(actual.couriers.Moss.credits,1)
 assert.equal(actual.pvp.score,PvP.match.result.outcome==='win'?1016:984)
 assert.equal(actual.before.targetCode,'0x')
 assert.deepEqual(actual.after,actual.before)
})
test('a burst of lab scans makes a single RPC simulation and labels its cache',async()=>{
 let inputs=0,requests=0,writes=0,now=400000
 const lab=buildLab({
  get:async()=>null,take:async(_k,cap,seconds)=>{++inputs;assert.equal(cap,1);assert.equal(seconds,90);return true},
  simulate:async(a,d)=>{assert.deepEqual(d,{...exhibits,PvP});assert.equal(a.initHash,artifact.initHash);requests++;return actual},
  set:async()=>{writes++},clock:()=>now
 })
 const replies=await Promise.all(Array.from({length:25},()=>lab()))
 assert.equal(inputs,1);assert.equal(requests,1);assert.equal(writes,1)
 assert.equal(replies.filter(r=>r.source==='rpc').length,1)
 assert.equal((await lab()).source,'shared')
 now+=100000
 assert.equal((await lab()).source,'rpc')
})
test('network failure or out-of-policy data yields a labelled historical simulation',async()=>{
 for(const delegate of [async()=>{throw Error('offline')},async()=>Object.assign({},actual,{broadcast:true})]){
   const lab=buildLab({get:async()=>null,set:async()=>true,take:async()=>true,simulate:delegate})
   const r=await lab()
   assert.equal(r.source,'archive')
   assert.equal(r.summary.broadcast,false)
   assert.equal(r.summary.contractInstalled,false)
 }
})

