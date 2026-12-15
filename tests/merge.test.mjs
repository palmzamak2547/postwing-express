import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,randomBytes} from 'node:crypto'
import {newProfile,change,assignForge,configFor,recheck,validateTeam,syncDay} from '../public/js/progress.js'
import {ROSTER,fromBook} from '../public/js/roster.js'
import {assemble,parseKit,safeKit} from '../public/js/forge.js'
import {defaultPair,MERGE_LIMIT,FORGE_LIMIT} from '../public/js/merge.js'
import {calendar,dayNumber} from '../public/js/events.js'
import {createBattle,act,step,result} from '../public/js/battle.js'
import {testFlight} from '../public/js/race.js'
import {mergeCourier,forgeParent,pinIdentities} from '../server/merge.js'
import {startPractice} from '../scripts/dev.mjs'
import {loadPlayer,commitPlayer,proof} from '../scripts/dev-store.mjs'

test('existing family references and pinned IDs survive a new session secret',()=>{
 const p=newProfile(),left='0x'+'2'.repeat(64),right='0x'+'1'.repeat(64)
 p.merges={prior:{parents:[0,1],left,right}}
 pinIdentities(p,'A',()=> '3'.repeat(64))
 assert.equal(p._identities[0],left)
 assert.equal(p._identities[1],right)
 const previous=structuredClone(p._identities)
 pinIdentities(p,'A',()=> '4'.repeat(64))
 assert.deepEqual(p._identities,previous)
})

const key=randomBytes(32)
const mac=(scope,value)=>createHmac('sha256',key).update(scope+'|'+value).digest('hex')
const merge=(p,ids,owner='A',lookup=async()=>null)=>mergeCourier(p,owner,{type:'merge',ids},mac,lookup)
const word=/^0x[0-9a-f]{64}$/

test('selection works offline but neither a device nor the judge demo can open a letter',async()=>{
 const p=newProfile()
 p.team=[1]
 assert.deepEqual(defaultPair(p),[1,0])
 assert.deepEqual(defaultPair(p,1,1),[1,0])
 assert.deepEqual(defaultPair(p,1,4),[1,0])
 assert.deepEqual(defaultPair(p,2,1),[2,1])
 assert.throws(()=>change(p,{type:'merge',ids:[0,1]}),/offline/)
 await assert.rejects(merge(newProfile(true),[0,1]),/guest/)
 assert.equal(p.merges,undefined)
})
test('server picks the ID, canonical pair and odds, preserves both parents and cannot reroll',async()=>{
 const p=newProfile(),before=structuredClone(p)
 const {info:{id},record}=await merge(p,[1,0])
 assert.match(id,/^fm[0-9a-f]{16}$/)
 assert.equal(p.team[0],id)
 assert.deepEqual(validateTeam(p,p.team),p.team)
 const r=p.merges[id]
 assert.deepEqual(r.parents,[0,1])
 for(const field of ['left','right','child','recipe','discoverer'])assert.match(r[field],word)
 assert.notEqual(r.left,r.right)
 assert.equal(record.id,'family.v1.'+r.recipe+'.'+r.variant)
 assert.equal(record.data.discoverer,r.discoverer)
 assert.equal(fromBook(p,id).level,1)
 for(const k of ['coin','stamp','thread','plume'])assert.equal(p[k],before[k])
 for(const k of [0,1])assert.deepEqual(p.units[k],before.units[k])
 const restored=JSON.parse(JSON.stringify(p))
 await assert.rejects(merge(restored,[0,1]),/used/)
 assert.deepEqual(restored,p)
 Object.assign(before.units[0],{level:30,rank:7,gear:5,evolved:true})
 const {info:{id:second}}=await merge(before,[0,1])
 assert.notEqual(second,id)
 assert.deepEqual({...before.merges[second],child:r.child},r)
 assert.notEqual(before.merges[second].child,r.child)
})
test('rejects forged outcomes and invalid parents without spending a slot',async()=>{
 const p=newProfile(),before=structuredClone(p)
 for(const ids of [null,[],[0],[0,1,2],[0,0],[1,4],['0',1],[0,'funknown'],[0,'__proto__'],[0,{}],[0,NaN]]){
  await assert.rejects(merge(p,ids),/unit/)
 }
 for(const field of ['account','spec','variant','share','id','day','child','discoverer','recipe']){
  await assert.rejects(mergeCourier(p,'A',{type:'merge',ids:[0,1],[field]:1},mac,()=>null),/input/)
 }
 await assert.rejects(merge(p,[0,1],'A',async()=>({kind:'family',data:{discoverer:'bad'}})),/proof/)
 const kit=parseKit('blue cat')
 for(const id of ['fm0123456789abcdef','fm0123456789abcdefx'])assert.throws(()=>forgeParent(p,{id,kit}),/unit/)
 assert.deepEqual(p,before)
 for(let i=0;i<40;i++)assignForge(p,assemble(kit,'fbase'+i,p.forged))
 const full=structuredClone(p)
 await assert.rejects(merge(p,[0,1]),/limit/)
 assert.deepEqual(p,full)
})
test('five actual stat profiles and five hats can emerge for the same species pair',async()=>{
 const stats=new Set(),hats=new Set(),recipes=new Set()
 for(let i=0;i<5;i++){
  const p=newProfile()
  const draw=(scope,value)=>scope==='mix.v1'?i.toString().padStart(8,'0')+'00000014'.padEnd(56,'0'):mac(scope,value)
  const {info:{id}}=await mergeCourier(p,'A',{type:'merge',ids:[0,1]},draw,()=>null)
  assert.equal(p.merges[id].variant,i+1)
  assert.equal(p.merges[id].share,50)
  stats.add(p.forged[id].variant);hats.add(p.forged[id].hat);recipes.add(p.merges[id].recipe)
 }
 assert.deepEqual([stats.size,hats.size,recipes.size],[5,5,1])
})
test('every collectible pairing yields a bounded, replayable build for any selected type',async()=>{
 const p=newProfile()
 for(const u of ROSTER)p.units[u.id]={...p.units[0]}
 for(const a of ROSTER)for(const b of ROSTER.slice(a.id+1)){
  const session={...p,units:{...p.units},forged:{},team:[...p.team]}
  const {info:{id}}=await merge(session,[a.id,b.id])
  const {share,parents,variant}=session.merges[id],spec=session.forged[id]
  assert.ok(share>=30&&share<=70&&variant>=1&&variant<=5)
  const [left,right]=parents.map(key=>ROSTER[key])
  assert.equal(spec.role,(share>=50?left:right).role)
  assert.equal(spec.kind,(share>=50?right:left).kind)
  assert.ok(safeKit(spec))
  assert.deepEqual(assemble(spec,id),spec)
 }
})
test('separate server quotas reset at Bangkok midnight, including after an offline forge',async()=>{
 const day=dayNumber(Date.parse('2026-12-15T16:59:59Z')),p=newProfile(false,day)
 const kit=parseKit('pink elephant medic')
 for(let i=0;i<FORGE_LIMIT;i++)forgeParent(p,{id:'ftest'+i,kit})
 assert.throws(()=>forgeParent(p,{id:'ftest9',kit}),/limit/)
 for(let i=0;i<MERGE_LIMIT;i++)await merge(p,[0,'ftest'+i])
 await assert.rejects(merge(p,[0,1]),/limit/)
 assert.deepEqual(p.mergeDay,{day,count:5})
 syncDay(p,dayNumber(Date.parse('2026-12-15T17:00:00Z')))
 forgeParent(p,{id:'ftest9',kit})
 await merge(p,[0,1])
 assert.deepEqual(p.mergeDay,{day:day+1,count:1})
 assert.deepEqual(p.forgeDay,{day:day+1,count:1})
})
test('forged parent has a random internal identity, hybrid ancestry connects and grandchild replays',async()=>{
 const p=newProfile(),other=newProfile()
 const cmd={kit:parseKit('pink elephant medic'),id:'fagent42'}
 const {id}=forgeParent(p,cmd)
 forgeParent(other,cmd)
 assert.notEqual(p._genes[id],other._genes[id])
 const {info:{id:child}}=await merge(p,[0,id])
 const {info:{id:grandchild}}=await merge(p,[child,1])
 assert.equal(p.merges[grandchild].right,p.merges[child].child)
 assert.equal(p.team[0],grandchild)
 assert.deepEqual(assemble(p.forged[grandchild],grandchild),p.forged[grandchild])
 assert.deepEqual(testFlight(fromBook(p,grandchild),13).team[0],fromBook(p,grandchild))
 const cal=calendar(p.day),req={id:0,mode:'campaign',tier:0,seq:p.seq,ids:p.team}
 const g=createBattle(configFor(p,req,cal))
 act(g,0);act(g,1);act(g,11);step(g,5000)
 assert.ok(g.total[0]>0)
 const proof={req,inputs:g.inputs,digest:result(g).digest}
 assert.equal(recheck(p,proof,cal).config.team[0].id,grandchild)
 assert.throws(()=>recheck(p,{...proof,digest:'different'},cal),/conflict/)
})
test('local API keeps genes private, credits first discoverer across accounts and rejects repeated draws',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const guest=()=>{
  let cookie=''
  return async body=>{
   const res=await fetch(app.url+'/api/post',{method:'POST',headers:{'Content-Type':'application/json','X-Postwing':'1',cookie},body:JSON.stringify(body)})
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
   const packet=await res.json()
   assert.equal(packet.p?._genes,undefined)
   return packet
  }
 }
 const cmd=(rev,n,data)=>({op:'do',rev,key:n.toString(16).padStart(32,'0'),cmd:data})
 const pick={type:'merge',ids:[0,1]}
 assert.equal((await guest()(cmd(0,1,pick))).error,'guest')
 const first=new Map()
 let repeats=0,recipe
 for(let i=0;i<6;i++){
  const call=guest(),start=await call({op:'open'})
  assert.equal(start.p.merges,undefined)
  assert.equal((await call(cmd(0,1,{...pick,share:99}))).error,'input')
  const now=await call(cmd(0,1,pick))
  assert.equal(now.rev,1)
  const row=now.p.merges[now.info.id]
  recipe??=row.recipe
  assert.equal(row.recipe,recipe)
  if(first.has(row.variant)){
   assert.equal(row.discoverer,first.get(row.variant));repeats++
  }else first.set(row.variant,row.discoverer)
  const pid='family.v1.'+row.recipe+'.'+row.variant
  assert.equal((await call({op:'proof',pid})).error,'proof')
  if(i===0){
   // Simulate another account holding a stale "first" claim. A primary-key
   // conflict must roll back the account update as well as the discovery.
   const rival=await guest()({op:'open'})
   const saved=await loadPlayer(rival.id),evidence=await proof(pid)
   assert.equal(evidence.data.discoverer,row.discoverer)
   await assert.rejects(commitPlayer(rival.id,0,now.p,saved.card,evidence),/conflict/)
   assert.deepEqual(await loadPlayer(rival.id),saved)
   assert.deepEqual(await proof(pid),evidence)
  }
  const retry=await call(cmd(0,1,pick))
  assert.equal(retry.info.duplicate,true)
  assert.deepEqual(retry.p.merges,now.p.merges)
  assert.equal((await call(cmd(1,2,{...pick,ids:[1,0]}))).error,'used')
  const created=await call(cmd(1,3,{type:'forge',kit:parseKit('blue cat'),id:'fblue1'}))
  assert.equal(created.rev,2)
  const next=await call(cmd(2,4,{type:'merge',ids:['fblue1',0]}))
  assert.equal(next.rev,3)
  assert.equal((await call({op:'open'})).p.mergeDay.count,2)
 }
 assert.ok(repeats>0)
})
