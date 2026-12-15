import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {makeReceiptLab} from '../server/receipt-lab.js'
import {personalPlan,inspectPersonal} from './personal.mjs'
import {TARGET} from './protocol.js'
import artifact from '../docs/evidence/kub-dry-run.artifact.json' with {type:'json'}
import exhibits from '../public/data/exhibits.json' with {type:'json'}
import flights from '../public/data/trang.json' with {type:'json'}
import PvP from '../public/data/sample.json' with {type:'json'}
import saved from '../public/data/personal.json' with {type:'json'}

const cases={...exhibits,...flights,PvP},origins=name=>name==='Borrow'?[cases.Moss]:name==='Relay'?[cases.Trang]:[]
const response=k=>JSON.parse(readFileSync(new URL('../docs/evidence/'+k+'-trial.json',import.meta.url),'utf8'))
const planFor=k=>personalPlan(artifact,cases[k],origins(k))
const get=k=>saved[cases[k].voucher.digest]
test('each of the eight archived responses proves exactly the open voucher, with no synthetic transaction IDs',()=>{
 assert.equal(Object.keys(cases).length,8)
 for(const [k,data] of Object.entries(cases)){
   const plan=planFor(k),raw=response(k)
   const request=plan.request
   assert.equal(request.method,'eth_simulateV1')
   assert.deepEqual(Object.keys(request.params[0].blockStateCalls[0]),['calls'])
   for(const tx of request.params[0].blockStateCalls[0].calls.slice(1))assert.equal(tx.to,TARGET)
   assert(!JSON.stringify(request).includes(data.pid))
   assert(!JSON.stringify(raw).includes('transactionHash'))
   const summary=inspectPersonal(plan,raw)
   // Two raw RPC snapshots were recovered at a later block. Check the full
   // recapture, then compare all non-block fields with the shipped archive.
   const archived=get(k), recaptured=['Dew','Sprint'].includes(k)
   const expected=recaptured?JSON.parse(readFileSync(new URL('../docs/evidence/'+k+'-recheck.json',import.meta.url),'utf8')):archived
   for(const [key,value] of Object.entries(summary)){
     assert.deepEqual(value,expected[key],k+' '+key)
     if(recaptured&&!['parentBlock','parentHash','simulatedBlock'].includes(key))
       assert.deepEqual(value,archived[key],k+' original '+key)
   }
   assert.equal(summary.digest,data.voucher.digest)
   assert.equal(summary.reverted,2)
   assert.equal(summary.broadcast,false)
   assert.equal(summary.credits,origins(k).length)
   assert.equal(summary.preview?.uses,data.voucher.kind==='result'?undefined:origins(k).length)
   assert.equal(summary.standing?.score,k==='PvP'?984:k==='Sprint'?1016:undefined)
 }
})
test('a mismatched creator, a switched receipt or a changed metadata payload fails closed',()=>{
 assert.throws(()=>personalPlan(artifact,cases.Borrow,[cases.Goldwing]),/tokens/)
 assert.throws(()=>inspectPersonal(planFor('Goldwing'),response('Moss')))
 const bad=response('Borrow'),plan=planFor('Borrow')
 const uri=bad.result[0].calls[plan.steps.findIndex(step=>step.id==='token')]
 uri.returnData='0x'
 assert.throws(()=>inspectPersonal(plan,bad))
 const changed=structuredClone(cases.PvP)
 changed.match.inputs=[]
 assert.throws(()=>personalPlan(artifact,changed),/replay/)
 const wrong=response('Goldwing'),gold=planFor('Goldwing')
 wrong.result[0].calls[gold.steps.findIndex(s=>s.id==='repeat')].status='0x1'
 assert.throws(()=>inspectPersonal(gold,wrong),/expected-revert-repeat/)
})
test('personal receipt endpoint binds a public id to stored signatures, resolves the correct helper and coalesces scans',async()=>{
 let calls=0, writes=0
 const args={
   get:async()=>null,set:async(_k,d,t)=>{assert.equal(d.digest,cases.Borrow.voucher.digest);assert.equal(t,180);writes++},
   take:async(_k,n,t)=>n===20&&t===60,
   load:async id=>({data:Object.values(cases).find(c=>c.pid===id)}),
   trail:async token=>{assert.equal(token,cases.Moss.voucher.tokenId);return {source:cases.Moss.pid}},
   simulate:async(a,d,origins)=>{
     assert.equal(a.initHash,artifact.initHash)
     assert.deepEqual(d,cases.Borrow)
     assert.deepEqual(origins,[cases.Moss])
     ++calls
     return get('Borrow')
   }
 }
 const lab=makeReceiptLab(args)
 const scans=await Promise.all(Array.from({length:12},()=>lab(cases.Borrow.pid)))
 assert.equal(scans.filter(s=>s.source==='rpc').length,1)
 assert.equal(calls,1)
 assert.equal(writes,1)
 for(const id of ['https://example.invalid',{},'0'.repeat(32)])await assert.rejects(lab(id),/proof/)
 const shared=makeReceiptLab({...args,get:async()=>get('Borrow')})
 assert.equal((await shared(cases.Borrow.pid)).source,'shared')
 assert.equal(calls,1)
 await assert.rejects(makeReceiptLab({...args,take:async()=>false})(cases.Goldwing.pid),/rate/)
 await assert.rejects(makeReceiptLab({...args,load:async()=>({data:cases.Moss})})(cases.Borrow.pid),/proof/)
 await assert.rejects(makeReceiptLab({...args,simulate:async()=>get('Goldwing')})(cases.Borrow.pid),/proof/)
})

