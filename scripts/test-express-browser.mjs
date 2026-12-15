// Real taps, isolated storage. Force the offline path without changing RPC config.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {startPractice} from './dev.mjs'
import {rehearsal} from '../public/js/express-archive.js'
import {eventScore} from '../public/event-score.js'
const app=await startPractice()
const {flightPass}=await import('../server/express.js')
let browser
try{
 browser=await chromium.launch({channel:process.env.PW_BROWSER||'chrome',args:['--mute-audio']})
 const page=await browser.newPage({viewport:{width:320,height:580},hasTouch:true,isMobile:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const tap=async cmd=>page.locator((await page.locator('dialog[open]').count()?'dialog[open] ':'')+'[data-do="'+cmd+'"]').first().tap({timeout:5000})
 await page.route('**/api/post',route=>route.request().postDataJSON().op==='express'
   ?route.fulfill({json:{error:'offline'}}):route.continue())
 await page.goto(app.url+'/?lang=th')
 await tap('takeoff:express')
 await page.locator('.ex-card').waitFor()
 assert.equal(await page.locator('.ex-card').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1),true)
 assert.doesNotMatch(await page.locator('.ex-card').innerText(),/[\u00b7\u2022\u2219\u22c5]/)
 await tap('ex-info:0')
 assert.match(await page.locator('.ex-rules').innerText(),/กางโล่/)
 await tap('ex-info:4')
 await tap('ex-info:1')
 assert.match(await page.locator('#popup').innerText(),/37876272/)
 await tap('ex-info:2')
 assert.match(await page.locator('#popup').innerText(),/481484566/)
 await tap('ex-info:3')
 assert.match(await page.locator('#popup').innerText(),/37879893/)
 await tap('close')
 await tap('language:en')
 assert.equal(new URL(page.url()).searchParams.get('lang'),'en')
 await tap('ex-leg:1')
 await tap('ex-fly:guide')
 await tap('speed')
 await tap('speed')
 for(let n=0;n<7;n++){
  const next=page.locator('[data-do].teach:enabled')
  await next.waitFor({timeout:16000})
  const key=await next.getAttribute('id')
  const label=key==='deploy-11'?'Auto':await next.locator('span:nth-child(2)').innerText()
  const cue=await page.locator('#battle-guide :is(#alert:not([hidden]) #alert-label,#signal):visible').first().innerText()
  assert.ok(cue.startsWith('Tap '+label),cue+' does not match '+label)
  if(key==='deploy-5')assert.match(cue,/for free/)
  assert.equal(await page.locator('#battle-title').innerText(),'Step '+(n+1)+'/7')
  await next.tap({timeout:16000})
 }
 await page.waitForSelector('#ex-status',{timeout:16000})
 assert.match(await page.locator('#ex-status').innerText(),/^Practice scores won’t be saved\.$/)
 assert.equal(await page.locator('[data-do="ex-wallet"]').count(),0)
 assert.equal(await page.locator('.ex-card').evaluate(el=>el.scrollHeight<=el.clientHeight+1),true)
 await tap('ex-watch')
 await page.locator('.watching').waitFor()
 await tap('pause')
 await tap('leave')
 await page.locator('#ex-status').waitFor()
 await tap('ex-next')
 await tap('ex-fly:free')
 await tap('act:5')
 // A spent Assist is marked aria-disabled. A real second touch should explain why.
 const box=await page.locator('#deploy-5').boundingBox()
 await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
 assert.match(await page.locator('#signal').innerText(),/Assist already used/)
 await tap('pause')
 await tap('leave')
 await page.locator('.ex-card').waitFor()
 // A lost guest cookie must recover in place without asking the player to
 // replay the course. Use our memory store, with no deployment signing key.
 await page.unroute('**/api/post')
 let opens=0,finishes=0
 await page.route('**/api/post',route=>{
   const data=route.request().postDataJSON()
   if(data.op==='express')return route.fulfill({json:{board:{...rehearsal,pass:flightPass(rehearsal)}}})
   if(data.op==='open')opens++
   if(data.op==='express-finish')finishes++
   return route.continue()
 })
 await tap('ex-refresh')
 await page.locator('.ex-card').waitFor()
 await page.context().clearCookies()
 await tap('ex-fly:guide')
 for(let i=0;i<6;i++)await page.locator('[data-do].teach:enabled').tap({timeout:18000})
 await page.getByText('Score checked. Try again to get your certificate.').waitFor({timeout:18000})
 assert.equal(opens,1)
 assert.equal(finishes,2)
 // Only a local provider stub is present. Refuse every call outside the preview.
 const {default:ticket}=await import('../docs/evidence/express-2026-12-15.json',{with:{type:'json'}})
 let stalled=false
 await page.route('**/api/post',route=>{
  if(route.request().postDataJSON().op!=='express-check')return route.continue()
  const stamp=stalled?{address:'0x'+'a'.repeat(40),txHash:'0x'+'c'.repeat(64),status:'offline',confirmed:false,url:'https://kubscan.com/'}:null
  return route.fulfill({json:{...ticket,stamp}})
 })
 await page.addInitScript(()=>{
  const replies={eth_chainId:'0x60',eth_requestAccounts:['0x'+'a'.repeat(40)],
    eth_estimateGas:'0x5600',eth_gasPrice:'0x6fc23ac00',eth_getCode:'0x'}
  window.walletCalls=[]
  window.ethereum={request:async({method,params})=>{
   window.walletCalls.push(method)
   if(method==='eth_estimateGas')window.preview=params[0]
   if(!(method in replies))throw Error('Unexpected request')
   return replies[method]
  }}
 })
 await page.goto(app.url+'/?lang=en&express='+ticket.record.id)
 await page.locator('[data-do=ex-race]').waitFor()
 assert.equal(await page.locator('.ex-land h1').innerText(),'Time to beat')
 const goal=(ticket.record.replay.result.ticks/30).toFixed(2)+'s'
 await tap('ex-share')
 assert.ok((await page.locator('#popup').innerText()).includes(goal))
 await tap('close')
 await tap('ex-race')
 assert.equal(await page.locator('.ex-goal span').innerText(),'Beat '+goal)
 await tap('ex-leg:1')
 assert.doesNotMatch(await page.locator('.ex-goal span').innerText(),/^Beat /)
 await tap('ex-leg:0')
 assert.equal(await page.locator('.ex-goal span').innerText(),'Beat '+goal)
 await page.reload()
 await tap('ex-wallet')
 await tap('ex-estimate')
 await page.locator('[data-do="ex-send"]').waitFor({timeout:6000})
 const tx=await page.evaluate(()=>window.preview)
 assert.equal(tx.from,tx.to)
 assert.equal(tx.data,'0x50575331'+ticket.seal.digest.slice(2))
 assert.equal(tx.value,'0x0')
 await tap('close')
 assert.equal(await page.evaluate(()=>window.walletCalls.includes('eth_sendTransaction')),false)
 stalled=true
 await page.reload()
 await tap('ex-wallet')
 await page.locator('[data-do="ex-confirm"]').waitFor()
 assert.equal(await page.locator('[data-do="ex-estimate"]').count(),0)
 await tap('close')
 // Keep browser QA offline from KUB. The API tests verify the signed row,
 // paging, root resolution and receipt. Exercise the route and real taps here.
 stalled=false
 let available=false,holdRank,rankRequests=0,partial=false
 const venue=ticket.record.kub.day
 const {leg,course,guided,assisted,result}=ticket.record.replay
 const row={leg,course,guided,assisted,helper:9,ticks:result.ticks,rank:1,
  id:ticket.record.id,score:result.score,txHash:eventScore.txHash}
 await page.route('**/api/post',async route=>{
  const {op,day=venue}=route.request().postDataJSON()
  if(op!=='express-ranks')return route.fallback()
  rankRequests++
  if(holdRank)await holdRank
  const ranks={day,venue,today:'2026-12-16',status:available?partial?'partial':'ready':'unavailable',
   through:eventScore.blockNumber,rows:day===venue?[row]:[]}
  return route.fulfill({json:{ranks}})
 })
 await tap('ex-ranks')
 await page.getByText('KUB ranks unavailable').waitFor()
 assert.equal(await page.locator('.ex-division').count(),0)
 available=true
 await tap('ex-ranks-refresh')
 await page.locator('.ex-division').waitFor()
 await tap('ex-ranks-back')
 assert.equal(await page.locator('.ex-land h1').innerText(),'Time to beat')
 await page.goto(app.url+'/?express=1&ranks=1&lang=en')
 await page.locator('.ex-division').waitFor()
 assert.match(await page.locator('.ex-division').innerText(),/2,902/)
 assert.equal(await page.locator('.ex-division .ex-jump').getAttribute('href'),'https://kubscan.com/tx/'+eventScore.txHash)
 assert.ok(await page.locator('.ex-rank-card').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 assert.equal(await page.locator('.ex-assist-tag .face').count(),1)
 const before=rankRequests
 let resume
 holdRank=new Promise(resolve=>{resume=resolve})
 available=false
 await tap('ex-ranks-refresh')
 await page.locator('.ex-rank-meta button[aria-busy=true]').waitFor()
 assert.match(await page.locator('.ex-division').innerText(),/2,902/)
 await tap('language:th')
 assert.match(await page.locator('.ex-division').innerText(),/2,902/)
 resume()
 await page.getByText('อัปเดตไม่ได้ แสดงอันดับที่ตรวจไว้ก่อนหน้า').waitFor()
 assert.equal(rankRequests,before+1)
 assert.match(await page.locator('.ex-division').innerText(),/2,902/)
 assert.ok(await page.locator('.ex-rank-card').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 available=true
 partial=true
 await tap('language:en')
 await tap('ex-ranks-refresh')
 await page.getByText('Check more',{exact:true}).waitFor()
 partial=false
 await tap('ex-ranks-refresh')
 await page.getByText('Refresh',{exact:true}).waitFor()
 assert.equal(await page.locator('.ex-rank-stale').count(),0)
 await tap('ex-ranks-leg:1')
 await page.getByText('No ranked flights yet').waitFor()
 await tap('ex-ranks-leg:0')
 await page.locator('#ex-rank-day').selectOption('2026-12-16')
 await page.getByText('No ranked flights yet').waitFor()
 await page.locator('#ex-rank-day').selectOption(venue)
 await page.locator('.ex-division').waitFor()
 await tap('language:th')
 assert.match(await page.locator('.ex-division').innerText(),/มีคำแนะนำ/)
 assert.doesNotMatch(await page.locator('.ex-rank-card').innerText(),/[\u00b7\u2022\u2219\u22c5]/)
 await tap('go:express:'+ticket.record.id)
 await page.locator('[data-do=ex-race]').waitFor()
 await tap('ex-race')
 assert.match(await page.locator('.ex-goal span').innerText(),/17\.73/)
 await tap('ex-ranks')
 await page.locator('.ex-division').waitFor()
 await tap('ex-ranks-back')
 assert.match(await page.locator('.ex-goal span').innerText(),/17\.73/)
 assert.deepEqual(errors,[])
 console.log('PASS offline 320px, 3 sources, Thai → English, guided return, unsigned, replay, free assist, exit, guest retry, stamp review, daily ranks, race and RPC outage')
}finally{await browser?.close();await app.close()}
