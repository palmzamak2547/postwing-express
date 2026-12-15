import assert from 'node:assert/strict'
import test from 'node:test'
import {registerHooks} from 'node:module'
import {safeKit} from '../public/js/forge.js'

const production=new URL('../server/store.js',import.meta.url).href
const hook=registerHooks({resolve(specifier,context,next){
 const result=next(specifier,context)
 return result.url===production?{...result,url:new URL('../scripts/dev-store.mjs',import.meta.url).href}:result
}})
const {forge}=await import('../server/ai.js')
hook.deregister()
process.env.OPENAI_API_KEY='test-value-only'
delete process.env.PW_NO_MODEL
const courier={kind:'owl',color:'purple',role:'medic',mood:'kind',skill:'lumi',hat:'nurse'}
const response=(data,finish_reason='stop',refusal=null)=>Response.json({choices:[{finish_reason,message:{content:JSON.stringify(data),refusal}}]})

test('OpenAI only receives a normalized description and allowed traits, with cached reuse',async t=>{
 const call=t.mock.method(globalThis,'fetch',async()=>response(courier))
 const args=['  Night   Owl  ','player-code','network-code','openai']
 const fresh=await forge(...args)
 assert.equal(fresh.engine,'model')
 assert.equal(fresh.kit.role,'medic')
 assert.equal(fresh.kit.kind,'owl')
 assert(safeKit(fresh.kit))
 const [url,opt]=call.mock.calls[0].arguments
 assert.equal(url,'https://api.openai.com/v1/chat/completions')
 assert.equal(opt.redirect,'error')
 assert.equal(opt.headers.Authorization,'Bearer test-value-only')
 const body=JSON.parse(opt.body)
 assert.equal(body.store,false)
 assert.deepEqual(JSON.parse(body.messages.at(-1).content),{description:'night owl'})
 assert.doesNotMatch(opt.body,/player-code|network-code|test-value-only/)
 assert.equal(body.response_format.json_schema.strict,true)
 assert.equal(body.response_format.json_schema.schema.additionalProperties,false)
 assert.equal((await forge('night owl',...args.slice(1))).engine,'cache')
 assert.equal((await forge('night owl',args[1],args[2])).engine,'local')
 assert.equal(call.mock.callCount(),1)
})

test('refusal, invalid traits, extra stats, truncation and transport errors fall back without caching',async t=>{
 const fixtures=[()=>response(courier,'stop','refused'),()=>response({...courier,skill:'thorn'}),
  ()=>response({...courier,damage:999}),()=>response(courier,'length'),()=>new Response('bad'),
  ()=>new Response(null,{status:429}),()=>{throw Error('network')},()=>response(courier)]
 t.mock.method(globalThis,'fetch',async()=>fixtures.shift()())
 const ask=()=>forge('นกฮูกคอยพันแผลให้เพื่อน','player-b','network-code','openai')
 while(fixtures.length>1){
  const result=await ask()
  assert.equal(result.engine,'local')
  assert(safeKit(result.kit))
 }
 assert.equal((await ask()).engine,'model')
})

test('legacy clients, private details, disabled provider and missing key make no model calls',async t=>{
 const call=t.mock.method(globalThis,'fetch',async()=>{throw Error()})
 const ask=(text,provider)=>forge(text,'player-c','network-code',provider)
 await assert.rejects(ask('owl person@example.org','openai'),/contact/)
 assert.equal((await ask('calm fox')).engine,'local')
 process.env.PW_NO_MODEL='1'
 assert.equal((await ask('calm fox','openai')).engine,'local')
 delete process.env.PW_NO_MODEL
 delete process.env.OPENAI_API_KEY
 assert.equal((await ask('kind cat','openai')).engine,'local')
 assert.equal(call.mock.callCount(),0)
})
