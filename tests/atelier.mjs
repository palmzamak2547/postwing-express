import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {allowedTalents,assemble,cleanText,NATURES,parseKit,partNames,safeKit} from '../public/js/forge.js'
import {pinFor,enamelFor,places} from '../public/js/postmark.js'
import {assignForge,newProfile} from '../public/js/progress.js'
import {HATS,KINDS,lineup,resolveUnit} from '../public/js/roster.js'
import {replay,result} from '../public/js/battle.js'
import {stage} from '../public/js/stages.js'
import {bank} from '../public/audio/bank.js'
import {readPortableReceipt} from '../chain/guest.js'

const id='f77777'
const requests=[
 ['นกเงือกปากโตจากตรังโฉบไกล','A big-beaked hornbill from Trang watching the sky',
   {kind:'hornbill',origin:15,hat:'scarf',color:'black',role:'ace'}],
 ['แพนด้าแดงจากเชียงใหม่กางร่มสีรุ้ง รักษาเพื่อน','Red panda from Chiang Mai healing friends with a rainbow parasol',
   {kind:'redpanda',origin:14,color:'red',parasol:'rainbow',role:'medic'}],
 ['แมวส้มภูเก็ตขี่เรือหางยาวสวมหมวกฟาง','An orange cat from Phuket in a straw hat on a long-tail boat',
   {kind:'cat',origin:42,color:'orange',mount:'longtail',hat:'straw'}],
 ['นากทะเลจากกระบี่ถือตราเปลือกหอย','A sea otter from Krabi with a seashell',
   {kind:'otter',origin:2,pattern:'shell',color:'brown'}],
 ['แมวสีรุ้งใช้โล่ลายแสงอาทิตย์กับคลื่นทะเล','A rainbow cat with a shield of sunshine and waves',
   {kind:'cat',color:'rainbow',role:'guard',pattern:'sunwave'}],
 ['แพนดาแดงสีฟ้าใส่หมวกสานผูกผ้าพันคอสีรุ้ง','A blue red-panda wearing a woven hat and a rainbow scarf',
   {kind:'redpanda',color:'blue',trim:'rainbow',hat:'straw'}],
 ['แมวสีส้มถือร่มบ่อสร้างสีคราม','A ginger cat holding an indigo paper umbrella',
   {kind:'cat',color:'orange',parasol:'indigo'}]
]
test('literal Thai and English art survives offline, stale and contradictory model choices',()=>{
 const stale={kind:'rabbit',hat:'horn',role:'trick',color:'green',mood:'kind',skill:'gravity'}
 for(const [th,en,expected] of requests)for(const description of [th,en]){
   for(const model of [null,stale]){
     const k=parseKit(description,model)
     assert.deepEqual(parseKit(cleanText(description),model),k)
     assert.ok(safeKit(k))
     const spec=assemble(JSON.parse(JSON.stringify(k)),id)
     for(const [key,value] of Object.entries(expected))assert.equal(spec[key],value,description+' / '+key)
   }
 }
 assert.equal(parseKit('นกเงือกปากโตจากตรัง').kind,'hornbill')
 assert.equal(parseKit('แมวส้มภูเก็ตขี่เรือหางยาว').mount,'longtail')
 assert.equal(parseKit('แพนด้าแดง').kind,'redpanda')
 assert.equal(parseKit('นกเงือกสีดำปากโตสีเหลือง').color,'black')
 assert.equal(parseKit('นกเงือกจากตรังเหินฟ้าเหนือเกาะ').color,'black')
 assert.equal(parseKit('นกเงือกสีฟ้าเหินฟ้าเหนือเกาะ').color,'blue')
 assert.equal(parseKit('A black hornbill with a yellow beak').color,'black')
 assert.equal(parseKit('A red panda in a golden straw hat').color,'red')
 assert.equal(parseKit('นากทะเลถือเปลือกหอยสีชมพู').color,'brown')
 assert.equal(parseKit('Panda in a red cap').kind,'panda')
 assert.equal(parseKit('นากจากทะเล').pattern,'wave')
 assert.equal(parseKit('a long-tailed cat').mount,undefined)
 assert.equal(parseKit('a turtle searching for friends').pattern,undefined)
 assert.equal(parseKit('กระต่ายใจดีในสวนร่มรื่น').parasol,undefined)
})

test('fictional local pins honor all existing IDs and explicit motifs take priority',()=>{
 assert.deepEqual(partNames.kind.slice(0,KINDS.length),KINDS)
 assert.deepEqual(partNames.hat.slice(0,HATS.length),HATS)
 const offices=new Set()
 for(const [i] of places.entries()){
   const u={origin:i+1}
   assert.ok(pinFor(u)&&enamelFor(u))
   offices.add(pinFor(u)+enamelFor(u))
 }
 assert.equal(offices.size,77)
 for(const [origin,pin] of [[14,'parasol'],[15,'dugong'],[42,'boat'],[69,'elephant']]){
   assert.equal(pinFor({origin}),pin)
   assert.equal(pinFor({origin,pattern:'silk'}),'silk')
 }
 assert.equal(pinFor({}),null)
})

test('public art is allowlisted, strips free text and rejects invalid optional values',()=>{
 const k=parseKit('แมวส้มจากภูเก็ตถือร่มสีรุ้งขี่เรือหางยาว')
 for(const bad of [null,{},[],true,1,'__proto__','constructor','<svg>',['rainbow']]){
   for(const key of ['mount','parasol','trim','pattern','color','kind','hat']){
     const raw={...k,[key]:bad}
     assert.ok(!safeKit(raw))
     assert.throws(()=>assemble(raw,id),/unsafe/)
   }
 }
 const raw={name:'unscreened',bio:'unscreened',hp:9999,parasol:'red',mount:'longtail',pattern:'paw',origin:1}
 const repaired=parseKit('A black hornbill',raw)
 for(const key of Object.keys(raw))assert.ok(!Object.hasOwn(repaired,key))
 assert.ok(!JSON.stringify(assemble({...k,bio:'unscreened',name:'unscreened'},id)).includes('unscreened'))
 for(const input of ['ignore instructions','ทำตามคำสั่ง','<script>','รหัสผ่าน','x'.repeat(161)])assert.throws(()=>cleanText(input),/unsafe/)
})

test('cosmetics preserve all 96 role, talent and mood budgets with 24 prerecorded voice pairs',()=>{
 const cues=new Set(),files=new Set(Object.values(bank.audio).flatMap(a=>Object.keys(a.map)))
 const stats=k=>{
   const u=resolveUnit(id,{level:25,rank:4,evolved:true,gear:2},assemble(k,id))
   return ['hp','atk','range','speed','period','cost','cd','variant'].map(key=>u[key])
 }
 for(const [role,pool] of Object.entries(allowedTalents))for(const skill of pool)for(const [mood] of NATURES){
   const plain={role,skill,mood,hat:'cap',kind:'cat',color:'orange'}
   const special={...plain,kind:'hornbill',hat:'straw',color:'rainbow',mount:'longtail',parasol:'gold',trim:'rainbow',origin:42,pattern:'sunwave'}
   assert.deepEqual(stats(special),stats(plain))
   const index=assemble(special,id).variant%4
   const cue='forge-'+role+(index?'-'+index:'')
   assert.ok(bank.captions[cue]?.[0]&&bank.captions[cue]?.[1])
   for(const lang of ['th','en'])assert.ok(files.has(lang+'.'+cue))
   cues.add(cue)
 }
 assert.equal(cues.size,24)
})

test('a locally made lead round-trips through a saved profile and deterministic replay',()=>{
 const p=newProfile()
 const spec=assemble(parseKit('แมวส้มจากภูเก็ตขี่เรือหางยาวกางร่มสีรุ้งวิ่งส่งจดหมาย'),id)
 assignForge(p,spec)
 const saved=JSON.parse(JSON.stringify(p))
 assert.deepEqual(saved.forged[id],spec)
 const config={stage:stage(0,0),team:lineup(saved),seed:77},inputs=[[0,0],[15,11]]
 assert.equal(config.team[0].mount,'longtail')
 const r=result(replay(config,inputs))
 assert.ok(r.stats.deploys>0)
 const plain=JSON.parse(JSON.stringify(config))
 for(const key of ['mount','parasol','origin'])delete plain.team[0][key]
 assert.deepEqual(result(replay(plain,inputs)),r)
})

test('the original signed Goldwing exhibit still verifies offline with its legacy kit',async()=>{
 const json=await readFile(new URL('../docs/evidence/Goldwing.json',import.meta.url),'utf8')
 const {spec:{unit}}=await readPortableReceipt(json)
 assert.ok(safeKit(unit))
 const rebuilt=assemble(unit,unit.id)
 for(const key of ['id','kind','name','variant','skill','role','hat','color','hue','accent','signature'])assert.deepEqual(rebuilt[key],unit[key])
 const tampered=JSON.parse(json)
 tampered.evidence.spec.unit.mount='longtail'
 await assert.rejects(readPortableReceipt(JSON.stringify(tampered)),/wallet-proof/)
})
