// No wallet extensions, external RPC calls or money. The browser requests are
// intercepted before the local API; the smart-contract path runs in Anvil tests.
import jsQR from 'jsqr'
import sharp from 'sharp'
import {stampPreview} from '../server/stamp-preview.js'
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {startPractice} from './dev.mjs'
import {plan} from '../server/mobile-plan.js'
import {familyPlan} from '../server/family-contract.js'
import {familyArtifact} from '../server/family-artifact.js'
import {encodeFunctionData} from 'viem'
import {bookRegister} from '../server/express-book.js'
import ticket from '../docs/evidence/express-2026-12-15.json' with {type:'json'}
const {record,seal}=ticket
const reg=await bookRegister(record,seal)
const app=await startPractice()
let browser
try{
 browser=await chromium.launch({channel:process.env.PW_BROWSER||'chrome',args:['--mute-audio']})
 const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true})
 page.setDefaultTimeout(7000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const $=q=>page.locator('#'+q),tap=()=>$('next').tap(),wait=t=>$('next').getByText(t).or(page.getByRole('button',{name:t,exact:true})).first().waitFor()
 const calls=[],hash='0x'+'b'.repeat(64),wallet='0x'+'1'.repeat(40)
 let stage='deploy',balance='0',invalid=false
 const postcard=async (button,url)=>{
  const n=await page.evaluate(()=>window.confirmed.length)
  await $(button).tap();await $('postcard').waitFor()
  const grab=page.waitForEvent('download')
  await $('download').tap()
  const dl=await grab
  const {data,info}=await sharp(await dl.path()).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height],[1200,1500])
  assert.equal(jsQR(new Uint8ClampedArray(data),info.width,info.height)?.data,url)
  assert.equal(await page.evaluate(()=>window.confirmed.length),n)
  await $('dismiss').tap();await $('postcard').waitFor({state:'hidden'})
 }
 const fixture=()=>{
  const deploy=stage==='deploy',gas=deploy?619214:96000
  return {stage,address:plan.address,factory:plan.factory,balance,price:'30000000000',gas,fee:String(BigInt(gas)*30000000000n),
    flight:{id:record.id,digest:seal.digest,score:reg.score},
    tx:{to:deploy?plan.factory:plan.address,data:deploy?plan.data:reg.data,value:invalid?'0x1':'0x0'},
    receipt:stage==='recorded'?{kind:'register',address:plan.address,txHash:hash,score:2902,blockNumber:10,confirmations:3,confirmed:true}:null}
 }
 await page.route('**/api/post',r=>{
  const b=r.request().postDataJSON()
  assert.equal(b.id,record.id);assert.equal(b.action,'mobile')
  return r.fulfill({json:{mobile:fixture()}})
 })
 await page.addInitScript(({wallet,hash})=>{
  window.confirmed=[]
  window.mode='cancel'
  const provider={request:async req=>{
   if(req.method==='eth_accounts'||req.method==='eth_requestAccounts')return [wallet]
   if(req.method==='eth_chainId')return '0x60'
   if(req.method==='eth_sendTransaction'){
    window.confirmed.push(req.params[0])
    if(window.mode==='cancel')throw Object.assign(Error('cancel'),{code:4001})
    return hash
   }
   throw Error(req.method)
  }}
  window.ethereum={request(){throw Error('incorrect wallet')}}
  window.addEventListener('eip6963:requestProvider',()=>window.dispatchEvent(new CustomEvent('eip6963:announceProvider',
   {detail:{info:{rdns:'com.kubwallet'},provider}})))
 },{wallet,hash})
 const snap=async label=>{
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  if(process.env.MOBILE_QA_DIR)await page.screenshot({path:process.env.MOBILE_QA_DIR+'/'+label+'.jpg'})
 }
 await page.goto(app.url+'/kub.html?to=0xbad&value=0xffff')
 await wait('Connect KUB Wallet')
 assert.equal(await page.locator('html').getAttribute('lang'),'en')
 await page.locator('#wallet-language').tap()
 await wait('เชื่อม KUB Wallet');await snap('kub-start')
 await tap();await wait('ตรวจยอดอีกครั้ง')
 assert.equal((await page.evaluate(()=>window.confirmed)).length,0)
 balance='1000000000000000000'
 await tap();await wait('เซ็นสร้างสัญญา');await snap('kub-sign')
 invalid=true;await tap();await wait('ตรวจอีกครั้ง')
 assert.equal((await page.evaluate(()=>window.confirmed)).length,0)
 invalid=false;await tap();await wait('เซ็นสร้างสัญญา')
 await tap();await wait('ตรวจอีกครั้ง')
 assert.match(await $('message').innerText(),/ยกเลิก/)
 await page.evaluate(()=>window.mode='ok')
 await tap();await wait('เซ็นสร้างสัญญา');await tap();await wait('ตรวจสถานะ')
 calls.push(...await page.evaluate(()=>window.confirmed))
 assert.equal(calls.length,2)
 assert.ok(calls.every(r=>r.to===plan.factory&&r.value==='0x0'&&r.data===plan.data&&r.from===wallet))
 await page.reload();await wait('ตรวจสถานะ')
 assert.equal((await page.evaluate(()=>window.confirmed)).length,0)
 stage='register'
 await tap();await wait('เชื่อม KUB Wallet');await tap();await wait('เซ็นบันทึกคะแนน')
 await page.evaluate(()=>window.mode='ok')
 await tap();await wait('ตรวจสถานะ')
 const [tx]=await page.evaluate(()=>window.confirmed)
 assert.equal(tx.to,plan.address);assert.equal(tx.data,reg.data);assert.equal(tx.value,'0x0')
 stage='recorded'
 await tap();await $('proof').waitFor()
 assert.equal(await $('address').textContent(),plan.address)
 assert.equal(await $('hash').textContent(),hash)
 assert.ok((await $('finish').getAttribute('href')).includes('tx='+hash))
 await snap('kub-end')
 await postcard('proof-card','https://postwing.vercel.app/?express='+record.id)
 await page.reload();await $('proof').waitFor()
 assert.equal(await $('next').isVisible(),false)
 const kid='fm'+'d'.repeat(16)
 const [left,right,digest,recipe,discoverer]='12345'.split('').map(d=>'0x'+d.repeat(64))
 const f={id:kid,left,right,digest,recipe,discoverer,share:37,variant:2}
 f.image=stampPreview({...f,child:digest})
 const data=encodeFunctionData({abi:familyArtifact.abi,functionName:'register',
  args:[left,right,digest,recipe,f.variant,f.share,discoverer,wallet,'0x'+'ab'.repeat(65)]})
 stage='deploy'
 let broken=false
 await page.unroute('**/api/post')
 await page.route('**/api/post',r=>{
  const b=r.request().postDataJSON()
  assert.equal(b.op,'family');assert.equal(b.id,kid);assert.equal(b.action,'mobile')
  const deploy=stage==='deploy'
  const m={...fixture(),address:familyPlan.address,flight:f,
   tx:{to:deploy?plan.factory:familyPlan.address,value:'0x0',
    data:deploy?familyPlan.data:broken?data.replace(digest.slice(2),'8'.repeat(64)):data}}
  if(!b.from&&stage==='register')return r.fulfill({json:{mobile:{address:familyPlan.address,factory:plan.factory,flight:f,stage:'connect'}}})
  if(m.receipt)m.receipt={...m.receipt,address:familyPlan.address,first:discoverer,child:digest,owner:wallet,recipient:wallet}
  return r.fulfill({json:{mobile:m}})
 })
 await page.goto(app.url+'/kub.html?family='+kid+'&id='+record.id)
 await wait('เชื่อม KUB Wallet');await snap('family-prep')
 assert.equal(await $('preview-img').getAttribute('src'),f.image)
 const thumb=await $('preview-img').evaluate(e=>e.width)
 await $('preview').click()
 assert.ok(await $('preview-img').evaluate(e=>e.width)>thumb)
 await $('preview').click()
 assert.match(await $('ticket').innerText(),/37%.*63%/)
 await tap();await wait('เซ็นสร้างสัญญา')
 await page.evaluate(()=>window.mode='ok')
 await tap();await wait('ตรวจสถานะ')
 assert.equal((await page.evaluate(()=>window.confirmed))[0].data,familyPlan.data)
 stage='register';broken=true
 await tap();await $('message').and(page.locator('.error')).waitFor()
 assert.equal((await page.evaluate(()=>window.confirmed)).length,1)
 broken=false;await tap();await wait('สร้าง NFT ในกระเป๋าฉัน')
 assert.ok(await $('message').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
 await snap('mint-recipient')
 await tap();await wait('ตรวจสถานะ')
 const last=(await page.evaluate(()=>window.confirmed))[1]
 assert.equal(last.data,data);assert.equal(last.value,'0x0');assert.equal(last.to,familyPlan.address)
 stage='recorded';await tap();await $('proof').waitFor()
 assert.equal(await $('finish').getAttribute('href'),'/?merge=1')
 assert.equal(await $('address').textContent(),familyPlan.address)
 await snap('family-sealed')
 const cardLink='https://postwing.vercel.app/kub.html?s='+digest.slice(2)
 await postcard('proof-card',cardLink)
 const link=await $('view-stamp').getAttribute('href')
 assert.equal(link,'/kub.html?stamp='+digest)
 stage='register'
 await page.reload()
 await wait('เชื่อม KUB Wallet')
 assert.equal(await $('cost').isVisible(),false)
 await tap();await wait('สร้าง NFT ในกระเป๋าฉัน')
 assert.equal(await page.evaluate(()=>window.confirmed.length),0)
 await page.unroute('**/api/post')
 const friend='0x'+'a'.repeat(40)
 const issue={kind:'transfer',id:digest,address:familyPlan.address,from:wallet,to:friend,txHash:hash,confirmed:true,blockNumber:110,confirmations:3}
 let recipient=wallet,sent=false,changed=false
 const encodeTransfer=to=>encodeFunctionData({abi:familyArtifact.abi,functionName:'safeTransferFrom',args:[wallet,to,BigInt(digest)]})
 await page.route('**/api/post',r=>{
  const body=r.request().postDataJSON()
  assert.equal(body.op,'stamp');assert.equal(body.id,digest)
  if(body.action==='view')return r.fulfill({json:{stamp:{...f,recipient:wallet,id:digest,owner:recipient,address:familyPlan.address,
   image:f.image}}})
  assert.equal(body.from,wallet);assert.equal(body.to,friend)
  if(body.action==='check'){
   assert.equal(body.txHash,hash)
   return r.fulfill({json:{receipt:sent?issue:null}})
  }
  assert.equal(body.action,'quote')
  return r.fulfill({json:{mobile:{...fixture(),id:digest,address:familyPlan.address,from:wallet,to:friend,head:109,stage:'transfer',
   tx:{value:'0x0',to:familyPlan.address,data:encodeTransfer(changed?'0x'+'c'.repeat(40):friend)}}}})
 })
 await page.goto(app.url+new URL(cardLink).pathname+new URL(cardLink).search+'&lang=en')
 await wait('Connect wallet')
 await $('stamp-zoom').tap()
 assert.equal(await $('stamp-zoom').getAttribute('aria-expanded'),'true')
 await $('stamp-zoom').tap()
 await postcard('stamp-card-save',cardLink)
 await page.goto(app.url+link+'&to='+friend+'&lang=en')
 await wait('Connect wallet');await tap();await wait('Review transfer')
 assert.equal(await $('recipient').inputValue(),'')
 await $('recipient').fill(wallet);await tap()
 await $('message').and(page.locator('.error')).waitFor()
 assert.equal(await page.evaluate(()=>window.confirmed.length),0)
 await $('recipient').fill(friend);await tap()
 await wait('Sign to send NFT')
 assert.equal(await $('destination').innerText(),friend)
 await snap('nft-review')
 changed=true;await tap();await wait('Try again')
 assert.equal(await page.evaluate(()=>window.confirmed.length),0)
 changed=false;await tap();await wait('Review transfer')
 await tap();await wait('Sign to send NFT')
 await $('change-recipient').tap();await wait('Review transfer')
 await tap();await wait('Sign to send NFT')
 await page.evaluate(()=>window.mode='ok')
 await tap();await wait('Check status')
 const sentRequest=await page.evaluate(()=>window.confirmed)
 assert.equal(sentRequest.length,1);assert.equal(sentRequest[0].data,encodeTransfer(friend))
 assert.equal(sentRequest[0].value,'0x0');assert.equal(sentRequest[0].to,familyPlan.address)
 await page.reload();await wait('Check status')
 sent=true;recipient=friend
 await tap();await $('proof').waitFor()
 assert.equal(await $('step').innerText(),'NFT sent')
 assert.equal(await page.evaluate(()=>window.confirmed.length),0)
 await $('finish').tap();await wait('Connect wallet')
 await tap();await wait('Check owner again')
 assert.equal(await $('recipient-edit').isVisible(),false)
 assert.equal(await $('stamp-owner').textContent(),friend)
 // Run the real pairing adapter against a local fake SignClient. No external pairing or sends.
 const phone=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,userAgent:'Android Chrome'})
 phone.setDefaultTimeout(6500)
 phone.on('pageerror',e=>errors.push(e.message))
 await phone.route('**/kub.html*',r=>r.fulfill({contentType:'text/html',body:readFileSync('public/kub.html','utf8').replace('data-relay=""','data-relay="'+'a'.repeat(32)+'"')}))
 const stub=`
 const events=new Map()
 const s={topic:'fake',expiry:9999999999,namespaces:{eip155:{accounts:['eip155:96:${wallet}'],methods:['eth_sendTransaction']}}}
 window.intents=[]
 const click=HTMLAnchorElement.prototype.click
 HTMLAnchorElement.prototype.click=function(){
  if(this.protocol==='intent:'){window.intents.push(this.href);return}
  return click.call(this)
 }
 const SignClient={init:async()=>({
  on(k,fn){events.set(k,fn)},off(k){events.delete(k)},
  session:{getAll(){return localStorage.demo==='expired'?[{...s,expiry:1}]:localStorage.demo?[s]:[]},get(){return s}},
  async connect(){
   localStorage.pairs=+(localStorage.pairs||0)+1
   return {uri:'wc:'+'b'.repeat(64)+'@2?symKey=fake',approval:()=>new Promise(done=>{window.accept=()=>{localStorage.demo='yes';done(s)}})}
  },
  async request(e){
   localStorage.sends=+(localStorage.sends||0)+1
   events.get('session_request_sent')({...e,topic:'other'})
   events.get('session_request_sent')(e)
   return new Promise(done=>{window.signNow=()=>done('${hash}')})
  }
 })}
 `
 await phone.route('**/kub-relay.js',r=>r.fulfill({contentType:'text/javascript',body:readFileSync('scripts/kub-relay.js','utf8').replace("import {SignClient} from '@walletconnect/sign-client'",stub)}))
 stage='register'
 let hideReceipt=false
 await phone.route('**/api/post',r=>{
  const mobile=fixture()
  if(hideReceipt)delete mobile.receipt
  return r.fulfill({json:{mobile}})
 })
 const next=phone.locator('#next')
 const open=()=>phone.goto(app.url+'/kub.html')
 const ready=()=>phone.getByRole('button',{name:'Sign to save score'}).waitFor()
 const connected=async()=>{
  await phone.getByRole('button',{name:'Connect KUB Wallet'}).tap()
  await phone.locator('#pair').waitFor()
  assert.match(await phone.evaluate(()=>window.intents[0]),/^intent:\/\/applink\.kubwallet\.com\/wc\?uri=wc%3A.*package=com\.bbt\.bitkubnext;end$/)
  await phone.evaluate(()=>window.accept())
  await ready()
 }
 await open();await connected()
 await open();await ready()
 assert.deepEqual(await phone.evaluate(()=>[localStorage.pairs,localStorage.sends,window.intents.length]),['1',undefined,0])
 await phone.evaluate(()=>{localStorage.demo='expired'})
 await open()
 await phone.getByRole('button',{name:'Connect KUB Wallet'}).waitFor()
 assert.equal(await phone.evaluate(()=>localStorage.pairs),'1')
 await connected()
 await next.tap();await phone.locator('#resume').waitFor()
 assert.deepEqual(await phone.evaluate(()=>window.intents.slice(1)),['intent://applink.kubwallet.com/#Intent;scheme=https;package=com.bbt.bitkubnext;end'])
 assert.equal(await phone.locator('#recheck').isVisible(),true)
 await phone.evaluate(()=>window.signNow())
 await phone.locator('#pending').waitFor()
 stage='recorded'
 await phone.locator('#proof').waitFor({timeout:5000})
 assert.equal(await phone.evaluate(()=>localStorage.sends),'1')
 await phone.reload()
 await phone.locator('#proof').waitFor()
 assert.equal(await phone.evaluate(()=>localStorage.sends),'1')
 // Simulate returning from the app without a WalletConnect callback.
 stage='register'
 await open();await ready()
 await next.tap();await phone.locator('#resume').waitFor()
 stage='recorded'
 await phone.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await phone.locator('#proof').waitFor({timeout:4000})
 await phone.evaluate(()=>window.signNow())
 assert.equal(await phone.evaluate(()=>localStorage.sends),'2')
 assert.equal(await phone.locator('#next').isVisible(),false)
 assert.equal(await phone.evaluate(id=>localStorage.getItem('pw.kub.96.'+id),record.id),null)
 // A wallet may time out even though the state is updated and the log lookup is still pending.
 stage='register'
 await open();await ready()
 await next.tap();await phone.locator('#resume').waitFor()
 stage='recorded';hideReceipt=true
 await phone.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
 await phone.locator('#recovery').waitFor({timeout:4000})
 assert.equal(await phone.locator('#proof').isVisible(),false)
 assert.equal(await phone.locator('#resume').isVisible(),false)
 hideReceipt=false
 await phone.locator('#proof').waitFor({timeout:5000})
 assert.equal(await phone.evaluate(()=>localStorage.sends),'3')
 await phone.close()
 assert.deepEqual(errors,[])
 console.log('PASS KUB Wallet discovery, balance, rejection, resume, score and family, tamper guards, proof and reload')
}finally{await browser?.close();await app.close()}
