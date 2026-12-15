import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseKit,assemble,safeKit,allowedTalents,NATURES} from '../public/js/forge.js'
import {instruments,postmark} from '../public/js/postmark.js'
import {hasMotif} from '../public/js/melody.js'
import {resolveUnit} from '../public/js/roster.js'
import {bank} from '../public/audio/bank.js'
const owl='นกฮูกสีม่วงจากเชียงใหม่ ดีดซึงกล่อมเพื่อนที่เจ็บให้หายดี'
const elephant='ช้างสีชมพูจากสุรินทร์ ผูกผ้าไหม ช่วยรักษาเพื่อน มีเลือดหนึ่งล้าน'
const fox='สุนัขจิ้งจอกสีเขียวจากเชียงราย สวมผ้าพันคอลายชา คอยรักษาเพื่อนที่เจ็บบนสะพาน'
const examples=[[owl,'owl',14,'ซึง'],[elephant,'elephant',69,'ไหม'],[fox,'fox',13,'ใบชา']]
const id='f777777'
const built=k=>resolveUnit(id,{level:60,rank:10,gear:10,evolved:true},assemble(k,id))
const numbers=u=>['hp','atk','cost','period','range','speed','cd','variant'].map(stat=>u[stat])
test('three Thai healer requests keep their hometown, trade and a different story',()=>{
 const stories=new Set()
 for(const [prompt,kind,town,phrase] of examples){
   const k=parseKit(prompt,{kind:'dragon',role:'ace',instrument:'ghost',pattern:'none'})
   assert.equal(k.role,'medic')
   assert.equal(k.kind,kind)
   assert.equal(k.origin,town)
   const unit=built(k)
   assert.ok(unit.bio.th.includes(phrase))
   assert.ok(!unit.bio.th.includes('หนึ่งล้าน'))
   assert.ok(unit.hp<1000)
   stories.add(unit.bio.en)
 }
 assert.equal(stories.size,3)
 assert.equal(parseKit('A green fox in Chiang Rai with a tea-leaf scarf').pattern,'tea')
 for(const q of ['ช้างมีลายช้างบนหมวก','ช้างชอบกินชานม','หมีตัวเล็กมาจากแคนาดา','แมวขนสีแคนตาลูป','my little teammate','a candy cane'])assert.deepEqual(postmark(q).badge,{},q)
})
test('six audible props have Thai and English clues and 576 identical combat budgets',()=>{
 const base=parseKit('นกฮูกสีม่วงจากเชียงใหม่'),all=Object.entries(instruments)
 assert.equal(all.length,6)
 let count=0
 for(const [instrument,[th,en]] of all){
  assert.ok(hasMotif(instrument))
  for(const q of ['นกฮูกเล่น'+th,'A brown owl with a '+en]){
   const r=parseKit(q)
   assert.equal(r.instrument,instrument)
   const u=assemble(r,id)
   assert.equal(u.instrument,instrument)
   assert.ok(u.bio.th.includes(th)&&u.bio.en.includes(en),JSON.stringify(u.bio))
  }
  for(const [role,skills] of Object.entries(allowedTalents))for(const skill of skills)for(const [mood] of NATURES){
    const plain={...base,role,skill,mood}
    assert.deepEqual(numbers(built({...plain,instrument})),numbers(built(plain)))
    count++
  }
 }
 assert.equal(count,576)
 for(const instrument of ['__proto__','toString','constructor','<script>',1,{},['drum'],null]){
   assert.equal(hasMotif(instrument),false)
   assert.equal(safeKit({...base,instrument}),false)
   assert.throws(()=>built({...base,instrument}),/unsafe/)
 }
})
test('themed speech has 24 distinct caption pairs and 48 timed, shipped clips',()=>{
 const themes=[...Object.keys(instruments),'lotus','tea','silk','parasol','lantern','boat','hornbill','redpanda','elephant','whale','dog','pangolin','buffalo','monkey','betta','crocodile','owl','turtle']
 const files=Object.assign({},...Object.values(bank.audio).map(a=>a.map))
 for(const [i,lang] of ['th','en'].entries()){
   const lines=new Set()
   for(const ink of themes){
     const key='forge-ink-'+ink
     assert.ok(bank.captions[key][i].length>=4)
     assert.ok(files[lang+'.'+key][1]>.4)
     lines.add(bank.captions[key][i])
   }
   assert.equal(lines.size,24)
 }
})

test('a bilingual nickname can be requested or selected but free text is never returned',async()=>{
 const {nameBook}=await import('../public/js/forge.js')
 const {newProfile,assignForge,change}=await import('../public/js/progress.js')
 assert.equal(nameBook.length,64)
 const q='กระต่ายสีม่วงจากเชียงรายชื่อม่วงเมฆ กางร่มเป็นโล่ป้องกันเพื่อนจากพายุ'
 const rabbit=assemble(parseKit(q),id)
 assert.deepEqual([rabbit.kind,rabbit.role,rabbit.color,rabbit.origin,rabbit.name.en,rabbit.name.th],['rabbit','guard','purple',13,'Violet Cloud','ม่วงเมฆ'])
 const plain=parseKit('นกฮูกสีม่วง ช่วยเหลือเพื่อนด้วยซึง')
 for(const [i,name] of nameBook.entries()){
   const one=assemble({...plain,callSign:i+1},id)
   assert.deepEqual(one.name,name)
   assert.deepEqual(assemble(one,id),one)
   assert.equal(parseKit('นกฮูกชื่อ'+name.th+' ช่วยเหลือเพื่อนด้วยซึง').callSign,i+1,name.th)
   assert.equal(parseKit('A dog called '+name.en+' with a lute').callSign,i+1,name.en)
   assert.deepEqual(numbers(built(one)),numbers(built(plain)))
 }
 for(const value of [0,-1,'1',65,1.1,{},false,null,['1'],'__proto__']){
   assert.throws(()=>assemble({...plain,callSign:value},id),/unsafe/)
 }
 assert.throws(()=>assemble({...plain,callSign:1,nameSlot:1},id),/unsafe/)
 const unknown=assemble(parseKit('A blue dog named SecretPaws',{callSign:1}),id)
 assert.ok(!unknown.callSign&&!JSON.stringify(unknown).includes('SecretPaws'))
 const p=newProfile(),old=[...p.team]
 assignForge(p,rabbit)
 assert.equal(p.team[0],id)
 const two=assemble(parseKit(q),'fvvvvv',p.forged)
 assert.notEqual(two.name.th,rabbit.name.th)
 change(p,{type:'team',ids:old})
 assert.deepEqual(p.team,old)
 assert.deepEqual(p.forged[id],rabbit)
})
