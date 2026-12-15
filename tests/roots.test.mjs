import {test} from 'node:test'
import assert from 'node:assert/strict'
import {postmark,places,designs} from '../public/js/postmark.js'
import {parseKit,assemble,safeKit,forgeExamples,NATURES,allowedTalents} from '../public/js/forge.js'
import {defaultAnchor} from '../public/js/events.js'
import {directorSeed,traceDay} from '../public/js/director.js'
import {resolveUnit} from '../public/js/roster.js'

test('all 77 Thai and Romanized place names map to a controlled fictional postmark',()=>{
 assert.equal(places.length,77)
 assert.equal(new Set(places.map(x=>x[0])).size,77)
 for(const [i,[thai,english]] of places.entries()){
   const a=parseKit('ช้างจาก'+thai+' ถือโล่ลายมัดหมี่')
   const b=parseKit('A shield elephant from '+english+' with an ikat pattern')
   for(const kit of [a,b]){
     assert.equal(kit.origin,i+1,thai)
     assert.equal(kit.pattern,'silk')
     assert.equal(kit.kind,'elephant')
     assert.equal(kit.role,'guard')
     const built=assemble(kit,'f77777')
     assert.ok(built.bio.th.includes(thai)&&built.bio.en.includes(english))
   }
 }
 assert.equal(postmark('วิ่งเร็วมากเลยนะ').badge.origin,undefined)
 assert.equal(postmark('a city where it snows').badge.origin,undefined)
 assert.equal(postmark('ช้างของชาวโคราช').badge.origin,21)
 assert.equal(postmark('แพนด้าจากกรุงเทพฯ').badge.origin,1)
})
test('cultural details and story are local enums and never grant power',()=>{
 const base=parseKit('ช้างน้อยสีครามจากสุรินทร์ ใช้ผ้าไหมลายหมี่กางโล่ป้องกันเพื่อน')
 assert.deepEqual([base.origin,base.pattern,base.kind,base.role,base.color],[69,'silk','elephant','guard','indigo'])
 assert.equal(parseKit('แมวสีน้ำเงิน').color,'blue')
 assert.equal(parseKit('หนูสีดำ').color,'black')
 const {origin,pattern,...plain}=base
 const unit=k=>resolveUnit('f77777',{},assemble(k,'f77777'))
 const stats=k=>{const {hp,atk,range,period,speed,cd,cost}=unit(k);return [hp,atk,range,period,speed,cd,cost]}
 for(const p of Object.keys(designs)){
   assert.deepEqual(stats({...base,pattern:p}),stats(plain))
   assert.ok(assemble({...base,pattern:p},'f77777').bio.th.includes(designs[p][0]))
 }
 for(const extra of [{origin:69.5},{origin:78},{origin:'69'},{origin:{}},{pattern:'constructor'},{pattern:'<svg>'},{pattern:['silk']}]){
   assert.equal(safeKit({...base,...extra}),false)
   assert.throws(()=>unit({...base,...extra}),/unsafe/)
 }
 const names=new Set()
 for(const [role,[skill]] of Object.entries(allowedTalents))for(const [mood] of NATURES){
   names.add(unit({...plain,role,skill,mood}).bio.th)
 }
 assert.equal(names.size,24)
 const raw=assemble({...plain,name:'echo back me',hp:99999},'f77777')
 assert.ok(!JSON.stringify(raw).includes('echo back me')&&!Object.hasOwn(raw,'hp'))
 for(const {en,th} of forgeExamples){for(const txt of [en,th])assert.ok(safeKit(parseKit(txt)))}
})
test('KUB daily block conversion is transparent and preserves unsigned high bit in the input',()=>{
 assert.deepEqual(traceDay(defaultAnchor),{prefix:'0x3582dce7',raw:897768679,variant:897768679,seed:1642306844})
 const high=traceDay({hash:'0xffffffff'+'0'.repeat(56)})
 assert.equal(high.raw,4294967295)
 assert.equal(high.variant,2147483647)
 assert.equal(high.seed,directorSeed('daily',2147483647))
 assert.equal(traceDay({hash:'x'}),null)
 assert.equal(traceDay(null),null)
})
