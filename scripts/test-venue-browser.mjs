import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import jsQR from 'jsqr'
import {eventScore} from '../public/event-score.js'
import {startPractice} from './dev.mjs'
const app=await startPractice()
let browser
try{
 browser=await chromium.launch({channel:process.env.PW_BROWSER||'chrome',args:['--mute-audio']})
 const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,permissions:['clipboard-read','clipboard-write']})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const tap=async id=>page.locator('#'+id).tap({timeout:4500})
 const layout=async()=>assert.deepEqual(await page.evaluate(()=>[document.documentElement.scrollWidth<=innerWidth,[...document.images].every(i=>i.naturalWidth>0)]),[true,true])
 const checkEvent=async r=>{
  assert.deepEqual(r.request().postDataJSON(),{op:'express-book',id:eventScore.id,action:'register',address:eventScore.address,txHash:eventScore.txHash})
  await r.fulfill({json:{receipt:{...eventScore,confirmed:true}}})
 }
 await page.route('**/api/post',checkEvent)
 await page.goto(app.url+'/team.html')
 await page.locator('#proof textarea').last().waitFor()
 assert.equal(await page.locator('#proof textarea').last().inputValue(),eventScore.txHash)
 assert.equal(await page.locator('#mainnet a.primary').getAttribute('href'),'https://kubscan.com/tx/'+eventScore.txHash)
 await page.evaluate(()=>document.fonts.ready)
 for(const width of [320,360]){
  await page.setViewportSize({width,height:740})
  assert.ok(await page.locator('#proof textarea').evaluateAll(nodes=>nodes.every(n=>n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1)))
 }
 await page.unroute('**/api/post',checkEvent)
 await layout()
 const storeFields=await page.locator('#store-copy textarea').evaluateAll(nodes=>nodes.map(n=>n.value))
 assert.equal(storeFields.length,8)
 assert.equal(storeFields[0],'POSTWING Twin Sky Express')
 assert.equal(storeFields[1],'CosQueue')
 assert.equal(storeFields[3].split(',').length,8)
 assert.ok(storeFields[4].length<=160&&storeFields.every(Boolean))
 assert.equal(await page.locator('#store a.primary').getAttribute('href'),'https://www.kubstore.online/developer')
 assert.match(await page.locator('.banner').innerText(),/17:10/)
 await page.locator('#store-copy button').nth(4).tap()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),storeFields[4])
 const values=await page.locator('textarea:not(#proof textarea):not(#store-copy textarea)').evaluateAll(nodes=>nodes.map(n=>n.value.length))
 assert.deepEqual(values.map((n,i)=>n>0&&n<=[60,120,1000,150,150,150,150,400,600,400,44,400][i]),Array(12).fill(true))
 await page.locator('#intro button').first().tap()
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'POSTWING Twin Sky Express')
 assert.equal(await page.locator('#urls textarea').last().inputValue(),'https://drive.google.com/file/d/1_Tvv7BUP3cqG_LJi6vd5TCIdzdHLzhKr/view')
 assert.doesNotMatch((await page.locator('#intro textarea').last().inputValue()),/\\n/)
 assert.equal(await page.locator('#mainnet a[href^="/stamp.html"]').count(),1)
 await page.goto(app.url+'/stamp.html?lang=en')
 await layout()
 assert.equal(await page.locator('h1').innerText(),'The first stamp')
 assert.equal(await page.locator('#receipt').getAttribute('href'),'https://kubscan.com/tx/0xbb85ecfa94ae1f70c89fbe6837c8ad3ef64ba61b74cb29d5fdb02d97a9511875')
 assert.equal(await page.locator('input, form, [data-relay], script[src*="kub"]').count(),0)
 await tap('wallet-language')
 await page.getByText('แสตมป์ดวงแรก',{exact:true}).waitFor()
 await page.locator('summary').tap()
 assert.equal(await page.locator('details code').first().textContent(),'0x5f3A9D5bbb5EFDd05d0aD44feF719FD679F49676')
 await layout()
 await page.goto(app.url+'/watch.html')
 await layout()
 const film=page.locator('video')
 await film.evaluate(video=>{video.muted=true;return video.play()})
 await page.waitForFunction(()=>document.querySelector('video').currentTime>0.08)
 assert.equal(await film.evaluate(video=>Math.round(video.duration)),36)
 await film.evaluate(video=>{video.currentTime=video.duration-.3})
 await page.locator('.finish:not([hidden])').waitFor({timeout:8000})
 assert.equal(await page.locator('.finish .scan').getAttribute('href'),'/?express=1')
 await page.locator('.finish .replay').tap()
 await page.waitForFunction(()=>document.querySelector('.finish').hidden)
 await page.goto(app.url+'/pitch.html')
 // Exercise the off-screen slides too. Artwork below the fold loads on approach.
 for(const slide of ['ai','bonus']){
  const picture=page.locator('#'+slide+' > img')
  await picture.scrollIntoViewIfNeeded()
  await picture.evaluate(img=>img.decode())
 }
 await page.locator('#hook').scrollIntoViewIfNeeded()
 await layout()
 assert.equal(await page.locator('section').count(),6)
 assert.equal(await page.locator('#kub .first').getAttribute('href'),'/stamp.html?lang=th')
 await page.locator('video').evaluate(v=>{v.muted=true;return v.play()})
 await page.waitForFunction(()=>document.querySelector('video').currentTime>0.08)
 // The test clock applies only to the stage preview. No score or wallet calls.
 const pitch=await browser.newPage({viewport:{width:320,height:660},isMobile:true,hasTouch:true})
 const writes=[]
 pitch.on('request',r=>{if(r.method()==='POST')writes.push(r.url())})
 await pitch.clock.setFixedTime(new Date('2026-12-15T08:00:00Z'))
 await pitch.goto(app.url+'/pitch.html#play')
 for(const [second,expected] of [[7,'16.67'],[4,'19.27'],[7,'16.67']]){
  const button=pitch.locator('#timing button[value="'+second+'"]')
  await button.tap()
  await button.locator('b').filter({hasText:expected+' วิ'}).waitFor({timeout:5000})
 }
 const link='https://postwing.vercel.app/?express='+eventScore.id+'&lang=en'
 assert.ok(await pitch.locator('#timing').isVisible())
 const image=await pitch.locator('#challenge img').evaluate(async el=>{
  await el.decode()
  const c=document.createElement('canvas')
  c.width=c.height=328
  const ctx=c.getContext('2d')
  ctx.drawImage(el,0,0)
  return [...ctx.getImageData(0,0,328,328).data]
 })
 assert.equal(jsQR(Uint8ClampedArray.from(image),328,328)?.data,link)
 assert.equal(await pitch.locator('#race-link').getAttribute('href'),link)
 await pitch.clock.setFixedTime(new Date('2027-02-01T08:00:00Z'))
 await pitch.reload()
 assert.equal(await pitch.locator('#challenge').getAttribute('href'),'/?express=1')
 assert.equal(await pitch.locator('#challenge img').getAttribute('src'),'/express.png')
 assert.deepEqual(writes,[])
 await pitch.close()
 assert.equal(await page.locator('#next a.primary').getAttribute('href'),'/business.html')
 await page.goto(app.url+'/business.html')
 const total=page.locator('output')
 await layout()
 assert.match(await total.innerText(),/6,000 บาท[\s\S]*50 บาท/)
 await page.locator('#goal summary').tap()
 const goal=page.locator('#goal-result')
 assert.match(await goal.innerText(),/300 บัญชีเล่นจบ.*ถึงเป้า/)
 await page.locator('#budget').fill('49')
 assert.match(await goal.innerText(),/307 บัญชีเล่นจบ.*อีก 7 บัญชี/)
 await page.locator('#budget').fill('0')
 assert.match(await goal.innerText(),/ตั้งแต่ 1 บาท/)
 await page.locator('#budget').fill('50')
 await page.locator('#players').fill('0')
 assert.match(await total.innerText(),/ยังไม่มีบัญชี/)
 await page.locator('#price').fill('8,000')
 assert.match(await total.innerText(),/ต้นทุนสูงกว่าค่าจ้าง[\s\S]*1,000 บาท/)
 await page.locator('#price').fill('-1')
 assert.match(await total.innerText(),/จำนวนเต็ม/)
 await page.locator('#price').fill('9000')
 await page.locator('#players').fill('300')
 assert.match(await total.innerText(),/0 บาท[\s\S]*30 บาท/)
 await page.locator('details').last().locator('summary').tap()
 await layout()
 assert.equal(await page.locator('script[src*="kub"]').count(),0)
 // Exercise the manual address form without any cached registration from a previous test.
 const fresh=async r=>{
  const response=await r.fetch()
  const data=await response.json()
  await r.fulfill({response,json:{...data,saved:null}})
 }
 await page.route('**/api/post',fresh)
 await page.goto(app.url+'/book.html')
 await page.locator('#flight').waitFor({timeout:5000})
 await page.unroute('**/api/post',fresh)
 assert.match(await page.locator('#score').innerText(),/2,902/)
 await tap('check')
 assert.match(await page.locator('#notice').innerText(),/0x/)
 await page.locator('#new summary').tap()
 await tap('prepare-deploy')
 assert.match(await page.locator('#notice').innerText(),/MetaMask/)
 await page.evaluate(()=>{
  window.walletCalls=[];window.chain=1;window.balance='0x0'
  window.ethereum={request:async({method,params})=>{
   window.walletCalls.push(method)
   switch(method){
    case 'eth_chainId':return '0x'+window.chain.toString(16)
    case 'eth_accounts':case 'eth_requestAccounts':return ['0x'+'a'.repeat(40)]
    case 'eth_gasPrice':return '0x6fc23ac00'
    case 'eth_estimateGas':window.transaction=params[0];return '0x94cca'
    case 'eth_getBalance':return window.balance
    default:throw Error('Unexpected wallet request')
   }
  }}
 })
 await tap('prepare-deploy')
 assert.match(await page.locator('#notice').innerText(),/96/)
 await page.evaluate(()=>{window.chain=96})
 await tap('prepare-deploy')
 assert.equal(await page.locator('#confirm').isDisabled(),true)
 await tap('cancel')
 await page.evaluate(()=>{window.balance='0xDE0B6B3A7640000'})
 await tap('prepare-deploy')
 assert.equal(await page.locator('#confirm').isEnabled(),true)
 const tx=await page.evaluate(()=>window.transaction)
 assert.equal(tx.value,'0x0')
 assert.equal(tx.chainId,'0x60')
 assert.equal(tx.type,'0x0')
 assert.equal(tx.to,undefined)
 assert.ok(tx.data.length>4000&&BigInt(tx.gasPrice)>0n)
 await tap('cancel')
 await layout()
 assert.equal(await page.evaluate(()=>window.walletCalls.includes('eth_sendTransaction')),false)
 // A player who submits a different flight must never get the event sample by accident.
 const id='CNHDUF369REUMEV6YM'
 const address='0x'+'a'.repeat(40),txHash='0x'+'e'.repeat(64)
 const requests=[]
 await page.route('**/api/post',async r=>{
  const payload=r.request().postDataJSON()
  if(payload.op!=='express-book')return r.continue()
  requests.push(payload)
  const response=payload.action==='prepare'?{flight:{score:2902},saved:{address,txHash}}:
   payload.action==='status'?{status:{valid:true,recorded:true,address,score:2902,url:'https://kubscan.com/'}}:
   {receipt:{confirmed:true,address,txHash,score:2902,blockNumber:1,url:'https://kubscan.com/'}}
  return r.fulfill({json:response})
 })
 await page.goto(app.url+'/book.html?id='+id)
 await page.locator('#verified').waitFor({timeout:5000})
 await page.locator('header a[href^="/team.html"]').tap()
 await page.locator('#proof textarea').last().waitFor({timeout:5000})
 assert.equal(await page.locator('#proof textarea').last().inputValue(),txHash)
 assert.ok((await page.locator('#mainnet a.primary').getAttribute('href')).includes('id='+id))
 assert.deepEqual(requests.map(r=>[r.action,r.id]),['prepare','status','register','register'].map(action=>[action,id]))
 assert.deepEqual(errors,[])
 console.log('PASS mobile form limits, clipboard, artwork, pitch video, timing replay, event QR and expiry, pricing, signed score, wallet missing, wrong chain, insufficient balance and cancel without sending')
}finally{await browser?.close();await app.close()}
