import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright'
import {newProfile} from '../public/js/progress.js'
import {mergeCourier} from '../server/merge.js'
import {startPractice} from './dev.mjs'

const wallet='0x'+'22'.repeat(20),injected='0x'+'33'.repeat(20)
const seller='PLAYERABCD',p=newProfile()
const digest=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex')
const {info:{id}}=await mergeCourier(p,seller,{type:'merge',ids:[0,1]},digest,async()=>null)
const {variant,share}=p.merges[id]
const now=Math.floor(Date.now()/1000)
// This player's offer has fallen off the public board. It still belongs in Mine.
p.wallet=wallet
p.market={[id]:{price:125,at:now-500,wallet}}
const account={id:seller,p,rev:1,live:{}}
const publicRows=Array.from({length:120},(_,i)=>{
 const child='0x'+digest(i),key='fm'+child.slice(2,18)
 return {seller:'MARKETAB'+String.fromCharCode(65+Math.floor(i/26),65+i%26),id:key,child,
  at:now-i,price:200+i,wallet:'0x'+'44'.repeat(20),unit:{...p.forged[id],id:key},variant,share,mine:false}
})
const app=await startPractice()
let browser
try{
 browser=await chromium.launch({channel:process.env.PW_BROWSER||'chrome',args:['--mute-audio']})
 const page=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,serviceWorkers:'block'})
 page.setDefaultTimeout(12000)
 const errors=[],details=[],writes=[]
 let rows=publicRows.slice(0,41),reads=0,stampReads=0,expired=false
 const check=Promise.withResolvers()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.addInitScript(address=>{
  window.ethereum={request:async({method})=>{
   if(method!=='eth_requestAccounts')throw Error('Unexpected wallet request')
   return [address]
  }}
 },injected)
 await page.route('**/*',async route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin!==app.url){errors.push('Unexpected network request to '+url.origin);return route.abort()}
  if(url.pathname!=='/api/post')return route.continue()
  const {op,cmd,child,seller}=req.postDataJSON()
  const reply=json=>route.fulfill({json})
  if(op==='status')return reply({status:{}})
  if(op==='open'){
   // Force a cold profile link to render before the account arrives.
   await new Promise(resolve=>setTimeout(resolve,200))
   return reply(account)
  }
  if(op==='market'){
   if(!child){reads++;return reply({listings:rows})}
   details.push({child,seller})
   const row=rows.find(r=>r.child===child&&r.seller===seller)
   if(!row||expired)return reply({error:'expired'})
   await check.promise
   return reply({listing:{...row,owner:row.wallet,block:100}})
  }
  if(op==='stamp'){stampReads++;return reply({error:'offline'})}
  if(op==='do'){
   writes.push(cmd)
   if(cmd.type==='list'&&cmd.id===id){
    p.market[id].price=cmd.price
    account.rev++
    return reply({...account,info:{listed:1}})
   }
   if(cmd.type==='unlist'&&cmd.id===id){
    delete p.market[id]
    account.rev++
    return reply({...account,info:{listed:0}})
   }
  }
  errors.push('Unexpected operation '+op)
  return reply({error:'input'})
 })
 const tap=cmd=>page.locator('[data-do="'+cmd+'"]').first().tap()
 const count=n=>page.waitForFunction(n=>document.querySelectorAll('.market-card').length===n,n)
 const fits=async selector=>{
  const [content,available]=await page.locator(selector).first().evaluate(el=>[el.scrollWidth,el.clientWidth])
  if(content>available+1)errors.push(selector+' overflow '+content+'/'+available)
 }
 const profile=async(lang,width)=>{
  await page.setViewportSize({width,height:width*2})
  await page.goto(app.url+'/?profile=1&lang='+lang)
  await page.locator('#wallet-shown').waitFor()
  assert.equal(await page.locator('#wallet-shown').getAttribute('title'),wallet)
  assert.equal((await page.locator('#my-id').innerText()).replace(/\s/g,''),seller)
  assert.equal(await page.locator('html').getAttribute('lang'),lang)
  await page.evaluate(()=>document.fonts.ready)
  await page.locator('.screen').evaluate(el=>Promise.all(el.getAnimations().filter(a=>a.animationName==='enter').map(a=>a.finished)))
  const tabs=await page.locator('.tab-dock button').evaluateAll(nodes=>nodes.map(el=>{
   const b=el.getBoundingClientRect()
   return b.width>=44&&b.height>=44&&b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight+1
  }))
  assert.equal(tabs.length,6)
  assert.ok(tabs.every(Boolean),'All six controls must fit at '+width+'px')
 }
 await profile('en',320)
 await tap('wallet-edit')
 await tap('wallet-detect')
 await page.waitForFunction(value=>document.querySelector('#wallet-address')?.value===value,injected)
 for(const action of ['wallet-save','wallet-clear']){
  await tap(action)
  await page.locator('[data-do="confirm-wallet-change"]').waitFor()
  await page.locator('.dialog-body [data-do="close"]').tap()
  assert.equal(await page.locator('#wallet-shown').getAttribute('title'),wallet)
  assert.deepEqual(writes,[],'Cancellation must preserve the wallet and all offers')
 }
 await tap('go:market')
 await count(41)
 await fits('.market-content')
 await page.locator('#market-search').fill(publicRows[40].seller.toLowerCase())
 await count(1)
 assert.equal(await page.locator('.market-card').getAttribute('data-do'),'market-open:40')
 await page.locator('#market-search').fill('')
 await count(41)
 assert.equal(stampReads,0)
 assert.deepEqual(details,[],'Browsing should not look up each stamp separately')
 const first=publicRows[0]
 const checking=page.waitForRequest(req=>req.url()===app.url+'/api/post'&&req.postDataJSON()?.child===first.child)
 await tap('market-open:0')
 await checking
 assert.equal(await page.locator('#popup a[href*="stamp="],#market-seller').count(),0,'Wait for the server to confirm ownership')
 check.resolve()
 await page.locator('#popup a[href="/kub.html?stamp='+first.child+'"]').waitFor()
 assert.equal(await page.locator('#market-seller').innerText(),first.seller)
 assert.equal(await page.locator('#popup .market-wallet').innerText(),first.wallet)
 await fits('#popup .dialog-body')
 assert.deepEqual(details,[{child:first.child,seller:first.seller}])
 await tap('close')
 expired=true
 await tap('market-open:0')
 await page.locator('#popup [data-do="market-reload"]').waitFor()
 assert.equal(details.length,2,'Reopen must check the listing again')
 assert.equal(await page.locator('#popup a[href*="stamp="],#market-seller').count(),0)
 await count(40)
 await tap('close')
 const before=reads
 rows=publicRows
 await tap('go:home')
 await tap('go:market')
 await count(120)
 assert.ok(reads>before,'Re-entering the board must fetch fresh offers')
 await tap('market-flag:mine')
 await tap('market-open:0')
 await tap('market-reprice:'+id)
 const price=page.locator('#market-price')
 assert.equal(await price.inputValue(),'1.25')
 await price.fill('2.005')
 await tap('market-list:'+id)
 await page.locator('#popup #toast.show').waitFor()
 assert.deepEqual(writes,[],'Reject extra decimal places rather than rounding the asking price')
 await price.fill('2.05')
 await tap('market-list:'+id)
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pw.bag'))?.rev===2)
 await count(1)
 assert.equal(await page.locator('.market-price').innerText(),'2.05 KUB')
 await tap('market-open:0')
 await tap('market-unlist:'+id)
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pw.bag'))?.rev===3)
 await page.locator('#market-grid .market-empty').waitFor()
 assert.deepEqual(writes,[{type:'list',id,price:205},{type:'unlist',id}])
 assert.equal(stampReads,0,'Withdrawing an offer must work without an NFT lookup')
 rows=publicRows.slice(-1)
 await profile('th',360)
 await tap('go:market')
 await count(1)
 await fits('.market-content')
 assert.deepEqual(errors,[])
 console.log('PASS delayed profile, wallet detection, 320/360px navigation, 41 and 120 offers, holder checks, stale listing and withdrawal')
}finally{await browser?.close();await app.close()}
