// No wallet extensions, external RPC calls or money. The browser requests are
// intercepted before the local API; the smart-contract path runs in Anvil tests.
import {chromium} from 'playwright'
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
 await page.reload();await $('proof').waitFor()
 assert.equal(await $('next').isVisible(),false)
 const kid='fm'+'d'.repeat(16)
 const [left,right,digest,recipe,discoverer]='12345'.split('').map(d=>'0x'+d.repeat(64))
 const f={id:kid,left,right,digest,recipe,discoverer,share:37,variant:2}
 const data=encodeFunctionData({abi:familyArtifact.abi,functionName:'register',
  args:[left,right,digest,recipe,f.variant,f.share,discoverer,'0x'+'ab'.repeat(65)]})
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
  if(m.receipt)m.receipt={...m.receipt,address:familyPlan.address,first:discoverer,child:digest}
  return r.fulfill({json:{mobile:m}})
 })
 await page.goto(app.url+'/kub.html?family='+kid+'&id='+record.id)
 await wait('เชื่อม KUB Wallet');await snap('family-prep')
 assert.match(await $('ticket').innerText(),/37%.*63%/)
 await tap();await wait('เซ็นสร้างสัญญา')
 await page.evaluate(()=>window.mode='ok')
 await tap();await wait('ตรวจสถานะ')
 assert.equal((await page.evaluate(()=>window.confirmed))[0].data,familyPlan.data)
 stage='register';broken=true
 await tap();await $('message').and(page.locator('.error')).waitFor()
 assert.equal((await page.evaluate(()=>window.confirmed)).length,1)
 broken=false;await tap();await wait('เซ็นประทับตรา')
 await tap();await wait('ตรวจสถานะ')
 const last=(await page.evaluate(()=>window.confirmed))[1]
 assert.equal(last.data,data);assert.equal(last.value,'0x0');assert.equal(last.to,familyPlan.address)
 stage='recorded';await tap();await $('proof').waitFor()
 assert.equal(await $('finish').getAttribute('href'),'/?merge=1')
 assert.equal(await $('address').textContent(),familyPlan.address)
 await snap('family-sealed')
 assert.deepEqual(errors,[])
 console.log('PASS KUB Wallet discovery, balance, rejection, resume, score and family, tamper guards, proof and reload')
}finally{await browser?.close();await app.close()}
