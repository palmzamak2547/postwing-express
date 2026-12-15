import test from 'node:test'
import assert from 'node:assert/strict'
import {encodeFunctionResult,toHex} from 'viem'
import {familyArtifact} from '../server/family-artifact.js'
import {createPlayer,loadPlayer,commitPlayer} from '../scripts/dev-store.mjs'
import {startPractice} from '../scripts/dev.mjs'

function session(url){
 let cookie=''
 return async body=>{
   const res=await fetch(url+'/api/post',{method:'POST',headers:{cookie,'content-type':'application/json','x-postwing':'1'},body:JSON.stringify(body)})
   if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
   return res.json()
 }
}
const act=(rev,cmd)=>({op:'do',key:rev.toString(16).padStart(32,'0'),rev,cmd})
const board={op:'market'}

test('the API refuses an offer it cannot confirm on KUB, and saves and removes a linked wallet',async t=>{
 // No test may reach a real network. Every chain lookup fails fast here.
 const real=globalThis.fetch
 globalThis.fetch=(url,...rest)=>String(url).startsWith('http://127.0.0.1:')?real(url,...rest):Promise.reject(Error('no network in tests'))
 const app=await startPractice()
 t.after(()=>{globalThis.fetch=real;return app.close()})
 const a=session(app.url),b=session(app.url)
 const seller=await a({op:'open'}),buyer=await b({op:'open'})
 assert.deepEqual(await b(board),{listings:[]})
 assert.deepEqual(await b({...board,seller:seller.id}),{error:'input'})
 const merged=await a(act(0,{type:'merge',ids:[0,1]})),id=merged.info.id
 let rev=merged.rev
 for(const cmd of [{type:'list',id:0,price:100},{type:'list',id,price:0},{type:'list',id,price:1.5},
   {type:'list',id,price:100000001},{type:'list',id},{type:'list',id,price:100,to:buyer.id},{type:'unlist',id},
   {type:'list',id,price:150}]){
   const refused=await a(act(rev,cmd))
   assert.ok(refused.error,JSON.stringify(cmd))
 }
 assert.ok((await b(act(buyer.rev,{type:'list',id,price:100}))).error)
 assert.deepEqual(await b(board),{listings:[]})

 for(const address of ['0x123','0x'+'0'.repeat(40),'not an address',42]){
   assert.ok((await a(act(rev,{type:'wallet',address}))).error)
 }
 const linked=await a(act(rev,{type:'wallet',address:'0xAbCdEf0123456789aBcDeF0123456789AbCdEf01'}))
 assert.equal(linked.p.wallet,'0xabcdef0123456789abcdef0123456789abcdef01')
 assert.deepEqual(await a(act(linked.rev,{type:'list',id,price:150})),{error:'offline'})
 const unlinked=await a(act(linked.rev,{type:'wallet',address:null}))
 assert.equal(unlinked.p.wallet,undefined)
})


const wallet='0x'+'ab'.repeat(20),other='0x'+'cd'.repeat(20)
const link=address=>({type:'wallet',address})
const list=(id,price=150)=>({type:'list',id,price})

// Exercise the real API, including its FamilyBook decoding, with local RPC
// responses. No external request or real signing account is needed.
test('two players see the same committed offer and details recheck the original holder',async t=>{
 const app=await startPractice(),real=globalThis.fetch
 t.after(()=>{globalThis.fetch=real;return app.close()})
 let entry,owner=wallet,asked
 globalThis.fetch=async(url,opts)=>{
   if(String(url).startsWith(app.url+'/'))return real(url,opts)
   const packets=JSON.parse(opts.body)
   const response=packets.map(({method,id,params})=>{
     let result
     switch(method){
       case 'eth_chainId':result='0x60';break
       case 'eth_getBlockByNumber':result={number:'0x0',hash:'0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'};break
       case 'eth_blockNumber':result='0x64';break
       case 'eth_getCode':result='0x'+familyArtifact.data.slice(-10555*2);break
       case 'eth_call':
         asked='0x'+params[0].data.slice(-64)
         result=entry?encodeFunctionResult({abi:familyArtifact.abi,functionName:'entries',result:[entry,owner]}):'0x'+'0'.repeat(512)
         break
       default:throw Error('no remote requests')
     }
     return {jsonrpc:'2.0',id,result}
   })
   return Response.json(response)
 }
 const a=session(app.url),b=session(app.url)
 const seller=await a({op:'open'}),buyer=await b({op:'open'})
 const merged=await a(act(0,{type:'merge',ids:[0,1]})),id=merged.info.id
 const {child,left,right,variant,recipe,share,discoverer}=merged.p.merges[id]
 const detail={...board,seller:seller.id,child}
 assert.deepEqual(await a(act(merged.rev,list(id))),{error:'account'})
 const linked=await a(act(merged.rev,link(wallet)))
 assert.deepEqual(await a(act(linked.rev,list(id))),{error:'stamp'})
 assert.equal(asked,child)
 entry={left,right,variant,recipe,share,discoverer,recipient:wallet}
 const posted=await a(act(linked.rev,list(id)))
 assert.equal(posted.p.market[id].wallet,wallet)
 const {listings:[row]}=await b(board)
 assert.deepEqual(Object.keys(row).sort(),['at','child','id','mine','price','seller','share','unit','variant','wallet'])
 assert.deepEqual([row.seller,row.mine,row.price,row.child,row.unit.id,row.wallet],[seller.id,false,150,child,id,wallet])
 assert.doesNotMatch(JSON.stringify(row),/_genes|_identities|hash|secret|"left"|"right"|recipe|discoverer|parents/)
 assert.equal((await a(board)).listings[0].mine,true)
 assert.deepEqual(await b({...detail,seller:buyer.id}),{error:'expired'})
 assert.deepEqual(await b({...detail,price:1}),{error:'input'})
 assert.deepEqual(await b({...detail,child:'abc'}),{error:'input'})
 const updated=await a(act(posted.rev,list(id,275)))
 const {listing}=await b(detail)
 assert.equal(listing.owner.toLowerCase(),wallet)
 assert.equal(listing.block,98)
 assert.equal(listing.price,275)
 assert.deepEqual(await b({...board,child}),{listing})
 owner=other
 assert.deepEqual(await b(detail),{error:'account'})
 assert.deepEqual(await a(act(updated.rev,list(id))),{error:'account'})
 const relinked=await a(act(updated.rev,link(other)))
 assert.equal(relinked.p.market,undefined)
 assert.deepEqual(await b(board),{listings:[]})
 assert.deepEqual(await b(detail),{error:'expired'})
 // The original player cannot list a transferred stamp by typing the new holder's address.
 assert.deepEqual(await a(act(relinked.rev,list(id))),{error:'account'})
})

test('a seller can still open and withdraw an older offer outside the latest 120',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const {listCourier,saveWallet,marketRequest}=await import('../server/market.js')
 const id='fm0123456789abcdef',seller='SELLERAAAA',buyer='BUYERBBBBB'
 const child=toHex(1,{size:32}),detail={...board,seller,child}
 const read=async key=>({id:key,owner:wallet,recipient:wallet,block:500})
 const player=(n)=>({
   wallet,units:{[id]:{}},forged:{[id]:{id,kind:'cat',role:'runner',name:{th:'ก',en:'A'},secret:'private'}},
   merges:{[id]:{recipe:'0x'+'cd'.repeat(32),child:toHex(n,{size:32}),variant:2,share:50}},
   market:{[id]:{price:150,at:n,wallet}}
 })
 await createPlayer({id:seller,state:player(1),card:{}})
 for(let n=2;n<=121;n++)await createPlayer({id:'PLAYER'+String(n).padStart(4,'0'),state:player(n),card:{}})
 const {listings}=await marketRequest(board,buyer,'net')
 assert.equal(listings.length,120)
 assert.equal(listings[0].at,121)
 assert.equal(listings.some(r=>r.seller===seller),false)
 assert.doesNotMatch(JSON.stringify(listings),/secret|private/)
 const {listing}=await marketRequest(detail,buyer,'net',read)
 assert.equal(listing.child,child)
 const {state:p,rev}=await loadPlayer(seller)
 assert.equal(p.market[id].price,150)
 saveWallet(p,link(wallet))
 assert.equal(p.market[id].price,150)
 await assert.rejects(marketRequest(detail,buyer,'net',async key=>{
   await listCourier(p,{type:'unlist',id},()=>{throw Error('withdraw must not need the chain')})
   await commitPlayer(seller,rev,p,{})
   return read(key)
 }),/expired/)
 assert.equal((await loadPlayer(seller)).state.market,undefined)
 const q=player(1)
 saveWallet(q,link(null))
 assert.equal(q.market,undefined)
 assert.equal(q.wallet,undefined)
})

test('eight active offers per seller, with room to reprice or withdraw when full',async t=>{
 const app=await startPractice()
 t.after(()=>app.close())
 const {listCourier}=await import('../server/market.js')
 const p={units:{},forged:{},merges:{},wallet}
 const read=async child=>({id:child,owner:wallet,recipient:wallet,block:10})
 const ids=Array.from({length:9},(_,i)=>'fm'+(i+1).toString(16).padStart(16,'0'))
 for(const [i,id] of ids.entries()){
   p.units[id]={}
   p.forged[id]={id}
   p.merges[id]={recipe:'0x'+'cd'.repeat(32),child:toHex(i+1,{size:32})}
 }
 for(const id of ids.slice(0,8))await listCourier(p,list(id,1),read)
 await assert.rejects(listCourier(p,list(ids[8]),read),/limit/)
 await listCourier(p,list(ids[0],100_000_000),read)
 assert.equal(p.market[ids[0]].price,100_000_000)
 await listCourier(p,{type:'unlist',id:ids[0]})
 await assert.rejects(listCourier(p,list(ids[8]),()=>read(p.merges[ids[0]].child)),/proof/)
 assert.equal(p.market[ids[8]],undefined)
 await listCourier(p,list(ids[8]),read)
 assert.equal(Object.keys(p.market).length,8)
})
