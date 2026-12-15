import test from 'node:test'
import assert from 'node:assert/strict'
import {startPractice} from '../scripts/dev.mjs'
import {commitPlayer,loadPlayer} from '../scripts/dev-store.mjs'

const book={op:'discoveries'}
function session(url){
 let cookie=''
 return async(body=book)=>{
   const res=await fetch(url+'/api/post',{method:'POST',headers:{cookie,'content-type':'application/json','x-postwing':'1'},body:JSON.stringify(body)})
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
   assert.match(res.headers.get('cache-control'),/no-store/)
   return res.json()
 }
}
const merge=(rev,ids)=>({op:'do',key:rev.toString(16).padStart(32,'0'),rev,cmd:{type:'merge',ids}})

test('the community book hides private IDs, species and portraits until a personal match',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const a=session(app.url),b=session(app.url)
 assert.deepEqual(await a(),{error:'guest'})
 const owner=await a({op:'open'}),reader=await b({op:'open'})
 assert.deepEqual(await a(),{discoveries:[]})
 for(const extra of [{player:reader.id},{limit:500},{variant:5},{recipe:'unknown'}]){
   assert.deepEqual(await a({...book,...extra}),{error:'input'})
 }
 const first=await a(merge(0,[0,1])),id=first.info.id,entry=first.p.merges[id]
 const {discoveries:[row]}=await b()
 assert.deepEqual(Object.keys(row).sort(),['pair','player','variant'])
 assert.equal(row.variant,entry.variant)
 for(const alias of [row.pair,row.player])assert.match(alias,/^[0-9A-F]{10}$/)
 assert.notEqual(row.pair,entry.recipe.slice(2,12).toUpperCase())
 assert.notEqual(row.player,entry.discoverer.slice(2,12).toUpperCase())
 for(const value of [id,owner.id,reader.id,entry.recipe,entry.discoverer,entry.child,entry.left,entry.right]){
   assert.ok(!JSON.stringify(row).includes(value))
 }
 assert.deepEqual(await a(),{discoveries:[{...row,match:id}]})
 const second=await a(merge(1,[0,2]))
 const {discoveries}=await b()
 assert.equal(discoveries.length,2)
 assert.deepEqual(discoveries[1],row)
 assert.notEqual(discoveries[0].pair,row.pair)
 assert.equal(discoveries[0].player,row.player)
 assert.equal(discoveries[0].variant,second.p.merges[second.info.id].variant)
 assert.equal((await loadPlayer(reader.id)).rev,0)
 assert.equal((await loadPlayer(owner.id)).rev,2)
})

test('six players opening one species pair credit each of at most five types only once',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const reader=session(app.url),first=new Map()
 await reader({op:'open'})
 for(let i=0;i<6;i++){
   const post=session(app.url)
   await post({op:'open'})
   const created=await post(merge(0,i%2?[1,0]:[0,1])),id=created.info.id
   const {variant,first:mine}=created.p.merges[id]
   assert.equal(mine,!first.has(variant))
   const {discoveries}=await reader()
   const row=discoveries.find(x=>x.variant===variant)
   if(mine)first.set(variant,row)
   assert.deepEqual(row,first.get(variant))
   assert.deepEqual(discoveries,[...first.values()].reverse())
   assert.equal(new Set(discoveries.map(x=>x.pair)).size,1)
   assert.equal(new Set(discoveries.map(x=>x.player)).size,first.size)
   const matches=(await post()).discoveries.filter(x=>x.match)
   assert.deepEqual(matches,[{...row,match:id}])
 }
 assert.ok(first.size<=5)
})

test('only the latest 100 family entries are read, malformed evidence fails closed and reads are rate limited',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const post=session(app.url),visitor=session(app.url)
 const {id}=await post({op:'open'})
 await visitor({op:'open'})
 const {state,card}=await loadPlayer(id)
 const hash=n=>'0x'+n.toString(16).padStart(64,'0')
 const insert=(rev,discoverer,kind='family')=>commitPlayer(id,rev,state,card,{
   id:'family.v1.'+hash(rev)+'.'+(1+rev%5),kind,data:{discoverer,extra:'private'}
 })
 for(let i=0;i<101;i++)await insert(i,hash(i))
 await insert(101,'ignored','other')
 const {discoveries}=await post()
 assert.equal(discoveries.length,100)
 assert.equal(discoveries[0].variant,1)
 assert.equal(discoveries.at(-1).variant,2)
 assert.ok(!JSON.stringify(discoveries).includes('private'))
 await insert(102,'invalid')
 assert.deepEqual(await visitor(),{error:'proof'})
 for(let i=1;i<30;i++)assert.deepEqual(await post(),{error:'proof'})
 assert.deepEqual(await post(),{error:'rate'})
 assert.deepEqual(await visitor(),{error:'proof'})
})
