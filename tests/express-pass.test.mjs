import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {flightPass,readPass,simulateRelay} from '../server/express.js'
import {rehearsal} from '../public/js/express-archive.js'
import {relayConfig} from '../public/js/express-core.js'
import {flightPlan} from '../public/js/director.js'

test('a first USDT transfer during battle does not change the signed course',()=>{
 const board=structuredClone(rehearsal),key=randomBytes(32)
 board.usdt.transfer=null
 const inputs=flightPlan(relayConfig(board))
 const original=simulateRelay(board,0,inputs)
 const token=flightPass(board,1000,key)
 board.usdt.transfer=rehearsal.usdt.transfer
 assert.deepEqual(simulateRelay(readPass(token,2000,key),0,inputs),original)
 assert.notEqual(simulateRelay(board,0,inputs).result.digest,original.result.digest)
})
test('reject changed pass payload, other keys, missing fields and stale boarding passes',()=>{
 const key=randomBytes(32),token=flightPass(rehearsal,0,key)
 const [data,signature]=token.split('.')
 assert.deepEqual(readPass(token,7199999,key),rehearsal)
 assert.throws(()=>readPass(token,7200000,key),/expired/)
 assert.throws(()=>readPass(token,1,randomBytes(32)),/expired/)
 for(const bad of [null,{},'',data,'AB'+data+'.'+signature,token+'.',token+'0','a'.repeat(9000)])
  assert.throws(()=>readPass(bad,1,key),/expired/)
})

test('campaign tuning cannot break the production ticket or express replay',async()=>{
 const {setBalance}=await import('../public/js/roster.js')
 const {replayMatches}=await import('../server/express.js')
 const {verifyMainSeal}=await import('../server/main-seal.js')
 const {default:{record,seal}}=await import('../docs/evidence/express-2026-12-15.json',{with:{type:'json'}})
 try{
  setBalance({0:{hp:1.01},9:{atk:1.15}})
  assert.equal(await verifyMainSeal(record,seal),true)
  assert.equal(replayMatches(record),true)
 }finally{setBalance()}
})
