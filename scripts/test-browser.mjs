import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {startPractice} from './dev.mjs'

const app=await startPractice()
let browser
try{
  browser=await chromium.launch({channel:process.env.PW_BROWSER||'chrome',headless:true,args:['--mute-audio']})
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'th-TH'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const tap=action=>page.locator('[data-do="'+action+'"]').first().tap({timeout:10000})
  const bag=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pw.bag')))
  await page.goto(app.url)
  await page.locator('#takeoff').waitFor()
  const language=()=>page.locator('html').getAttribute('lang')
  assert.equal(await language(),'en')
  assert.equal((await page.locator('#takeoff').innerText()).trim(),'Play')
  await tap('language:th')
  await page.reload()
  await page.locator('#takeoff').waitFor()
  assert.equal(await language(),'th')
  assert.equal((await page.locator('#takeoff').innerText()).trim(),'เริ่มเล่น')
  await tap('takeoff:start')
  for(const slot of [1,0,7]){
    await page.locator('#deploy-'+slot+'.teach').waitFor({timeout:25000})
    if(slot<5){
      const label=page.locator('#deploy-'+slot+' .slot-caption>span')
      assert.equal(await label.isVisible(),true)
      assert.ok((await page.locator('#signal').innerText()).includes(await label.innerText()))
    }
    await tap('act:'+slot)
  }
  await page.locator('.result-view').waitFor({timeout:30000})
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('pw.bag'))?.p.totals.wins===1)
  const before=await bag()
  assert.equal(before.rev,1)
  assert.equal(before.queue.length,0)
  await page.reload()
  await tap('takeoff:forge')
  await page.locator('#create-action').waitFor()
  assert.equal(await page.locator('#create-action').innerText(),'สร้างตัวนี้')
  await page.fill('#dream','แมวสีส้มชอบกินข้าวเหนียวมะม่วง คอยรักษาเพื่อนที่บาดเจ็บ')
  assert.equal(await page.locator('#create-action').innerText(),'สร้างตัวละคร')
  await tap('create')
  await page.locator('.reveal').waitFor({timeout:15000})
  const after=await bag()
  assert.equal(after.id,before.id)
  const unit=after.p.forged[after.p.team[0]]
  assert.deepEqual([unit.kind,unit.color,unit.role],['cat','orange','medic'])
  assert.equal(after.rev,2)
  await page.goto(app.url+'/?judge=1')
  await page.waitForFunction(async()=> (await import('/js/ui.js')).S.id==='DEMO')
  assert.equal((await bag()).id,before.id)
  assert.deepEqual(errors,[])
  console.log('PASS · touch tutorial, saved win, reload, orange medic, isolated judge profile')
}finally{await browser?.close();app.close()}
