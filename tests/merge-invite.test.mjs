import test from 'node:test'
import assert from 'node:assert/strict'
import {startPractice} from '../scripts/dev.mjs'
import {loadPlayer} from '../scripts/dev-store.mjs'
import {validateTeam} from '../public/js/progress.js'
import {parseKit} from '../public/js/forge.js'

const session=url=>{
 let cookie=''
 return async body=>{
  const response=await fetch(url+'/api/post',{method:'POST',headers:{'content-type':'application/json','x-postwing':'1',cookie},body:JSON.stringify(body)})
  if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0]
  const packet=await response.json()
  for(const k of ['_genes','_leaderRev','_recent'])assert.equal(packet.p?.[k],undefined)
  return packet
 }
}
const change=(rev,cmd)=>({op:'do',key:rev.toString(16).padStart(32,'0'),rev,cmd})
const preview=invite=>({op:'merge-preview',invite})
const inviteFor=id=>({op:'merge-invite',id})
const identity=id=>({op:'courier-id',id})

test('owned public IDs are personal, match later lineage and never expose genes or previews',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const a=session(app.url),b=session(app.url)
 assert.equal((await a(identity(0))).error,'guest')
 const self=await a({op:'open'}),friend=await b({op:'open'})
 const first=await a(identity(0))
 assert.deepEqual(Object.keys(first).sort(),['hash','id'])
 assert.equal(first.id,0)
 assert.match(first.hash,/^0x[a-f0-9]{64}$/)
 assert.notEqual(first.hash,(await b(identity(0))).hash)
 assert.deepEqual(await a(identity(0)),first)
 assert.equal((await a({...identity(0),owner:friend.id})).error,'input')
 assert.equal((await a({op:'courier-id',unit:0})).error,'input')
 for(const id of ['0',5,null,{},[0],'__proto__','funknown']){
  assert.equal((await a(identity(id))).error,'unit')
 }
 assert.equal((await loadPlayer(self.id)).rev,0)
 const kit=parseKit('pink elephant medic')
 const forge=(rev,id)=>change(rev,{type:'forge',kit,id})
 await a(forge(0,'fcopy1'))
 await a(forge(1,'fcopy2'))
 await b(forge(0,'fcopy1'))
 const sameLook=await a(identity('fcopy1'))
 assert.notEqual(sameLook.hash,(await a(identity('fcopy2'))).hash)
 assert.notEqual(sameLook.hash,(await b(identity('fcopy1'))).hash)
 const child=await a(change(2,{type:'merge',ids:['fcopy1',0]}))
 const record=child.p.merges[child.info.id]
 assert.equal(record.left,first.hash)
 assert.equal(record.right,sameLook.hash)
 assert.deepEqual(await a(identity('fcopy1')),sameLook)
 const childID=await a(identity(child.info.id))
 assert.deepEqual(childID,{id:child.info.id,hash:record.child})
 const next=await a(change(3,{type:'merge',ids:[child.info.id,1]}))
 assert.equal(next.p.merges[next.info.id].right,childID.hash)
 assert.deepEqual(await a(identity(child.info.id)),childID)
 // Two ID reads by b so far. The account limit must not block a.
 for(let i=2;i<60;i++)assert.ok((await b(identity(0))).hash)
 assert.equal((await b(identity(0))).error,'rate')
 assert.deepEqual(await a(identity(0)),first)
})

test('only the owner can issue a captain invitation and every actual merge checks active consent',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const owner=session(app.url),player=session(app.url),stranger=session(app.url)
 const source=await owner({op:'open'}),target=await player({op:'open'})
 const merged=await owner(change(0,{type:'merge',ids:[0,1]})),captain=merged.info.id
 const original=await loadPlayer(source.id)
 const publicCaptain=await owner(identity(captain)),publicPlayer=await player(identity(0))
 assert.equal((await player(identity(captain))).error,'unit')
 assert.equal(merged.p.merges[captain].first,true)
 assert.equal((await stranger(inviteFor(captain))).error,'guest')
 assert.equal((await player(inviteFor(captain))).error,'unit')
 assert.equal((await owner(inviteFor(0))).error,'unit')
 assert.equal((await owner({...inviteFor(captain),owner:target.id})).error,'input')
 const {invite}=await owner(inviteFor(captain))
 assert.match(invite,/^[A-Z2-9]{10}\.fm[a-f0-9]{16}\.\d{10}\.[a-f0-9]{64}$/)
 assert.equal((await owner(preview(invite))).error,'friend')
 assert.equal((await stranger(preview(invite))).error,'guest')
 const info=await player(preview(invite))
 assert.deepEqual(Object.keys(info).sort(),['hero','owner'])
 assert.equal(info.owner,source.id)
 assert.equal(info.hero.id,captain)
 for(const k of ['fingerprint','guest','invite','merges','share','recipe','child','units','owner'])assert.equal(info.hero[k],undefined)
 const loan=(rev=0,id=0,token=invite)=>change(rev,{type:'merge',ids:[id,captain],invite:token})
 const wrong=invite.slice(0,-1)+(invite.endsWith('0')?'1':'0')
 for(const token of [wrong,null,'',{},invite.replace(source.id,target.id),invite.replace(captain,'fm1111111111111111')]){
   assert.equal((await player(preview(token))).error,'expired')
   assert.equal((await player(loan(0,0,token))).error,'expired')
 }
 assert.equal((await owner(loan(1))).error,'friend')
 assert.equal((await player(change(0,{type:'merge',ids:[0,captain]}))).error,'unit')
 assert.equal((await player(change(0,{type:'merge',ids:[0,1],invite}))).error,'unit')
 assert.equal((await player(change(0,{type:'merge',ids:[captain,0],invite}))).error,'unit')
 assert.equal((await player(change(0,{type:'merge',ids:[0,captain],invite,hero:info.hero}))).error,'input')
 const fresh=await player({op:'open'})
 assert.equal(fresh.rev,0)
 assert.equal(fresh.p.mergeDay,undefined)
 const result=await player(loan())
 const child=result.info.id,discovery=result.p.merges[child]
 assert.deepEqual(discovery.parents,[0,captain])
 assert.deepEqual(discovery.guest,{id:captain,name:info.hero.name,owner:source.id})
 assert.equal(discovery.right,merged.p.merges[captain].child)
 assert.equal(discovery.left,publicPlayer.hash)
 assert.equal(discovery.right,publicCaptain.hash)
 assert.equal((await player(identity(captain))).error,'unit')
 assert.equal((await player(identity(child))).hash,discovery.child)
 assert.equal(result.p.team[0],child)
 assert.deepEqual(validateTeam(result.p,result.p.team),result.p.team)
 assert.equal(result.p.units[captain],undefined)
 assert.equal(result.p.forged[captain],undefined)
 assert.equal(result.p.merges[captain],undefined)
 assert.ok(!JSON.stringify(result).includes(invite))
 assert.equal((await player(loan(1))).error,'used')
 assert.equal((await player(change(1,{type:'team',ids:[captain,0,1,2,3]}))).error,'unit')
 for(const [i,parent] of [1,2,3,16].entries()){
  const next=await player(loan(i+1,parent))
  assert.equal(next.p.mergeDay.count,i+2)
 }
 assert.equal((await player(loan(5,17))).error,'limit')
 assert.deepEqual(await loadPlayer(source.id),original)
 // Revocation is immediate on the next request, even after prior preview,
 // and re-equipping the same hybrid cannot reactivate an old link.
 await stranger({op:'open'})
 assert.equal((await stranger(preview(invite))).owner,source.id)
 assert.equal((await owner(change(1,{type:'team',ids:source.p.team}))).rev,2)
 assert.equal((await owner(inviteFor(captain))).error,'unit')
 assert.equal((await stranger(loan())).error,'expired')
 assert.equal((await owner(change(2,{type:'team',ids:merged.p.team}))).rev,3)
 assert.equal((await stranger(preview(invite))).error,'expired')
 assert.equal((await stranger(loan())).error,'expired')
 const renewed=(await owner(inviteFor(captain))).invite
 assert.notEqual(renewed,invite)
 assert.equal((await stranger(preview(renewed))).hero.id,captain)
 // The player session lasts longer than a day, the invitation does not.
 t.mock.timers.enable({apis:['Date'],now:Date.now()})
 t.mock.timers.tick(86400_000)
 assert.equal((await stranger(preview(renewed))).error,'expired')
 assert.equal((await stranger(loan(0,0,renewed))).error,'expired')
})
