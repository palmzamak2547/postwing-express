import test from 'node:test'
import assert from 'node:assert/strict'
import {
 allowedTalents,assemble,cleanText,identifyKind,kindLabels,NATURES,
 parseKit,partNames,replaceKind,safeKit,fitRole
} from '../public/js/forge.js'
import {KINDS,lineup,resolveUnit} from '../public/js/roster.js'
import {assignForge,newProfile} from '../public/js/progress.js'
import {replay,result} from '../public/js/battle.js'
import {stage} from '../public/js/stages.js'
import exhibits from '../public/data/exhibits.json' with {type:'json'}
import trang from '../public/data/trang.json' with {type:'json'}

const additions=['dog','whale','pangolin','monkey','buffalo','crocodile','betta']
const stale={kind:'cat',hat:'cap',role:'trick',color:'orange',mood:'brave',skill:'mark'}
const id='f10101'
test('each stamp book label is an exact Thai and English prompt, even with stale model data',()=>{
 assert.deepEqual(partNames.kind,[...KINDS,'hornbill','redpanda',...additions])
 assert.deepEqual(Object.keys(kindLabels),partNames.kind)
 for(const [kind,{th,en}] of Object.entries(kindLabels)){
   for(const q of [th,en,th+'สีม่วงจากตรังถือโคมไฟ',en.toUpperCase()+' from Trang with a lantern']){
     assert.equal(identifyKind(q),kind,q)
     assert.equal(parseKit(q,stale).kind,kind,q)
   }
 }
 for(const [q,kind] of [
   ['หมาจิ้งจอก','fox'],['สุนัขจิ้งจอก','fox'],['นกเค้าแมว','owl'],['หมีแพนด้าแดง','redpanda'],
   ['red-panda','redpanda'],['Red   pandas','redpanda'],['Horn bills','hornbill'],
   ['เจ้าตูบ','dog'],['ลูกสุนัข','dog'],['ลูกหนู','mouse'],['puppies','dog'],['ปลาวาฬ','whale'],
   ['ตัวนิ่ม','pangolin'],['ลิงแสม','monkey'],['ควายน้ำ','buffalo'],['กระบือ','buffalo'],
   ['น้ำกับควายน้ำ','buffalo'],['water buffaloes','buffalo'],['จรเข้','crocodile'],
   ['ปลากัดไทย','betta'],['Siamese fighting fish','betta']
 ]){
   assert.equal(identifyKind(q),kind,q)
   assert.equal(identifyKind(cleanText(q)),kind,q)
 }
})
test('do not infer an animal from partial names, ordinary Thai words or stationery',()=>{
 for(const q of [
   null,{},'','นักบินส่งจดหมาย','ร่มบ่อสร้างและดอกบัว','จินตนาการ','ช่วยแกะกล่องให้เพื่อน','ผ้าไหมมัดหมี่',
   'กลิ่นดอกไม้','ปุยนุ่มนิ่ม','ลายเปลวเพลิง','ลิงก์','เครื่องหมาย','เกษตรอินทรีย์','หนูอยากได้ปีก',
   'a catalogue','bearings','dogma','Dragonfly','foxglove','owlery','catfish','a bathtub'
 ])assert.equal(identifyKind(q),null,String(q))
 assert.equal(identifyKind('หนูอยากได้กบส่งจดหมาย'),'frog')
 assert.equal(identifyKind('แมวชอบแกะกล่องของขวัญ'),'cat')
})
test('selecting a stamp replaces exactly the animal span without normalizing the rest of the draft',()=>{
 assert.equal(replaceKind('นกเค้าแมวสีม่วงจากตรัง ถือโคมไฟ','whale','th'),'วาฬสีม่วงจากตรัง ถือโคมไฟ')
 assert.equal(replaceKind('A RED-PANDA from Chiang Mai, carrying a lantern!','dog','en'),'A Dog from Chiang Mai, carrying a lantern!')
 assert.equal(replaceKind('ควายน้ำสีครามจากลำปาง','pangolin'),'ลิ่นสีครามจากลำปาง')
 assert.equal(replaceKind('สีทองส่งจดหมาย','monkey'),'ลิง สีทองส่งจดหมาย')
 assert.equal(replaceKind('','betta','en'),'Betta')
 assert.equal(replaceKind('นกฮูก','__proto__','en'),'นกฮูก')
})
test('literal body, origin, shield and lantern survive offline, stale and restored designs',()=>{
 const cases=[
  ['วาฬม่วงจากตรัง','A purple whale from Trang',{kind:'whale',origin:15,color:'purple'}],
  ['ลิ่นสีทองจากลำปาง ม้วนตัวกางโล่ให้เพื่อน','A golden pangolin from Lampang curls into a shield for friends',{kind:'pangolin',origin:53,color:'gold',role:'guard'}],
  ['นกฮูกถือโคมไฟ','An owl carrying a paper lantern',{kind:'owl',lantern:'red'}],
  ['นากสีฟ้าพันผ้าแดง ชูเปลือกหอยเป็นโล่บังเพื่อนที่ท่าเรือกระบี่','Blue otter with a red scarf shielding friends with a shell',{kind:'otter',color:'blue',trim:'red',role:'guard'}],
  ['นกเงือกจากกระบี่ สวมผ้าบาติก ลอยข้ามทะเล','Hornbill from Krabi in a batik scarf over the sea',{kind:'hornbill',pattern:'batik'}],
  ['หมาสีดำถือโคมสีทอง','A black dog with a gold lantern',{kind:'dog',color:'black',lantern:'gold'}],
  ['ควายเผือกกางร่มสีฟ้าและถือโคมไฟสีรุ้ง','An albino water buffalo with a blue umbrella and a rainbow lantern',{kind:'buffalo',color:'white',parasol:'blue',lantern:'rainbow'}],
  ['ปลากัดสีชมพูสวมหมวกฟางถือโคมสีม่วง','Pink betta in a straw hat with a purple lantern',{kind:'betta',hat:'straw',color:'pink',lantern:'purple'}]
 ]
 for(const [th,en,wanted] of cases)for(const q of [th,en])for(const model of [null,stale]){
   const kit=parseKit(q,model)
   assert.deepEqual(parseKit(cleanText(q),model),kit)
   const spec=assemble(kit,id)
   for(const [key,value] of Object.entries(wanted))assert.equal(spec[key],value,q+' / '+key)
   assert.ok(spec.bio.th.startsWith(kindLabels[kit.kind].th))
   assert.deepEqual(assemble(JSON.parse(JSON.stringify(spec)),id),spec)
 }
 assert.match(assemble(parseKit(cases[1][0]),id).bio.th,/ม้วนตัวกางโล่/)
 assert.match(assemble(parseKit(cases[2][0]),id).bio.th,/โคมไฟ/)
 const plain=parseKit('หมาส่งจดหมาย',{...stale,lantern:'gold',nameSlot:1})
 assert.ok(!('lantern' in plain)&&!('nameSlot' in plain))
 for(const bad of [null,false,{},[],['red'],'constructor','__proto__','<script>',-1,0,.5,41,1e9]){
   for(const key of ['nameSlot','lantern']){
     const raw={...plain,[key]:bad}
     assert.ok(!safeKit(raw))
     assert.throws(()=>assemble(raw,id),/unsafe/)
   }
 }
})
test('one full book of duplicates has persistent, safe names independent of object ordering',()=>{
 const p=newProfile(),kit=parseKit('ลิ่นสีทองจากลำปาง ม้วนตัวกางโล่ให้เพื่อน')
 const first=assemble(kit,id)
 assert.deepEqual(first.name,{th:'ทองเอกจัง',en:'Aurum Bee'})
 for(const [unit,name] of [[exhibits.Goldwing.spec.unit,'ทองเอกจัง'],[trang.Trang.spec.unit,'ข้าวนิลจัง']]){
   const rebuilt=assemble(unit,unit.id)
   assert.equal(rebuilt.name.th,name)
   assert.deepEqual(rebuilt.name,unit.name)
   assert.ok(!('nameSlot' in rebuilt))
   const duplicate=assemble(unit,'fcopy',{[unit.id]:unit})
   assert.notEqual(duplicate.name.th,name)
   assert.deepEqual(duplicate.name,assemble(duplicate,duplicate.id).name)
 }
 assert.ok(!('nameSlot' in first))
 for(let i=0;i<40;i++){
   const uid='fbook'+i
   const raw={...kit,name:'unscreened',bio:'unscreened',skill:kit.skill}
   const spec=assemble(raw,uid,p.forged)
   assert.ok(!JSON.stringify(spec).includes('unscreened'))
   assert.deepEqual(assemble(raw,uid,Object.fromEntries(Object.entries(p.forged).reverse())),spec)
   assert.equal(spec.variant,first.variant)
   assert.equal(spec.signature,first.signature)
   assignForge(p,spec)
 }
 const saved=JSON.parse(JSON.stringify(p)).forged
 for(const lang of ['th','en'])assert.equal(new Set(Object.values(saved).map(u=>u.name[lang])).size,40)
 for(const spec of Object.values(saved)){
   assert.deepEqual(assemble(spec,spec.id),spec)
   assert.deepEqual(assemble(spec,spec.id,saved),spec)
 }
 assert.throws(()=>assignForge(p,assemble(kit,'fextra',saved)),/limit/)
 assert.deepEqual(assemble(kit,id),first)
})
test('unchanged hash pools and role budgets, including lanterns and every new animal',()=>{
 assert.deepEqual(parseKit('ปกป้องเพื่อนด้วยแสงดาว'),{kind:'deer',hat:'star',role:'guard',color:'gold',mood:'brave',skill:'renew'})
 assert.deepEqual(parseKit('A tiny blue courier from Surat Thani'),{origin:68,kind:'penguin',hat:'horn',role:'guard',color:'blue',mood:'witty',skill:'renew'})
 const stats=kit=>{
   const u=resolveUnit(id,{level:26,rank:5,gear:4,evolved:true},assemble(kit,id))
   return ['variant','signature','hp','atk','range','period','cost','cd','speed'].map(key=>u[key])
 }
 for(const [role,skills] of Object.entries(allowedTalents))for(const skill of skills)for(const [mood] of NATURES){
   const base={kind:'cat',hat:'cap',role,skill,mood,color:'orange'}
   const expected=stats(base)
   for(const kind of additions)assert.deepEqual(stats({...base,kind,hat:'straw',lantern:'rainbow',origin:53}),expected)
 }
 const p=newProfile()
 assignForge(p,assemble(parseKit('นกฮูกถือโคมไฟ'),id))
 const config={stage:stage(0,0),team:lineup(p),seed:77},inputs=[[0,0],[15,11]]
 const expected=result(replay(config,inputs))
 assert.ok(expected.stats.deploys>0)
 for(const kind of additions){
   const next=structuredClone(config)
   next.team[0].kind=kind
   delete next.team[0].lantern
   assert.deepEqual(result(replay(next,inputs)),expected)
 }
})

test('contact-like descriptions stay out of the design service',async()=>{
 const {cleanText}=await import('../public/js/forge.js')
 for(const s of ['สุนัข ๐๘๑-๒๓๔-๕๖๗๘','Owl at example@example.invalid','นกสีเขียว 0000000000000','An owl 0xabcdefabcdefabcdefabcdefabcdefabcdefabcd']){
  assert.throws(()=>cleanText(s),/contact/)
 }
 assert.equal(cleanText('นกฮูกมีพลัง 1000000'),'นกฮูกมีพลัง 1000000')
})

test('shelter beats the walking speed of the courier, while explicit treatment still wins',()=>{
 const slow={role:'trick',skill:'pierce',kind:'owl'}
 for(const prompt of ['เต่าสีครามจากภูเก็ต แบกร่มกันลูกเห็บให้เพื่อน เดินช้าแต่กล้าหาญ','Slow-moving turtle with an umbrella to protect the team from hail']){
  const unit=parseKit(prompt,slow)
  assert.equal(unit.role,'guard')
  assert.equal(unit.kind,'turtle')
  assert.ok(safeKit(unit))
 }
 assert.equal(parseKit('ช้างเดินช้ารักษาเพื่อนกลางพายุ',slow).role,'medic')
 assert.equal(parseKit('ช้างทำให้ศัตรูช้าลง',slow).role,'trick')
})
test('a selected role can override a prompt without adding stats, equipment, or out-of-role skills',()=>{
 const source=parseKit('นกเงือกจากตรังใส่หมวกฟางกางร่มรักษาเพื่อน')
 const before=structuredClone(source)
 for(const role of partNames.role){
   const kit=fitRole(source,role)
   assert.equal(kit.role,role)
   assert.ok(allowedTalents[role].includes(kit.skill))
   assert.ok(safeKit(kit))
   assert.deepEqual({...kit,role:source.role,skill:source.skill},before)
   assert.deepEqual(fitRole(kit,role),kit)
   assert.equal(assemble(kit,'fpostaltest').role,role)
 }
 for(const invalid of ['__proto__','constructor','runner,guard','',0,null,{}])assert.deepEqual(fitRole(source,invalid),before)
 assert.deepEqual(source,before)
})

