import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {serve} from '../local.mjs'
import {adaptive,builds,teamAt} from '../bots/players.mjs'
import {stage} from '../../public/js/stages.js'

// Browser checks use the public modules, a fresh local origin and no API.
// The CLI accepts Playwright from the host's NODE_PATH without installing it here.
async function inspectCels(){
 const [{ROSTER,resolveUnit},{BOSSES,ENEMIES},{paintCourier,pose,blendPose},{paintInk}]=await Promise.all([
  import('/js/roster.js'),import('/js/battle/world.js'),import('/js/courier.js'),import('/js/inklings.js')
 ])
 const couriers=ROSTER.flatMap(row=>[false,true].map(evolved=>({...resolveUnit(row.id,{evolved}),courier:true})))
 const cast=[...couriers,...ENEMIES,...BOSSES.map(row=>({...row,boss:true}))]
 const samples=[['idle',.15,0],['spawn',.14,0],['move',.16,.07],['move',.34,.29],
  ['move',.57,.53],['move',.68,.82],['attack',.15,.9],['attack',.36,.9],
  ['talent',.37,.9],['hit',.09,.9],['victory',.3,.9],['ko',.27,.9]]
 const signatures=new Set(),w=140,h=144,batch=6
 const atlas=document.createElement('canvas')
 atlas.width=w*samples.length;atlas.height=h*batch
 const c=atlas.getContext('2d')
 let joins=0
 for(let first=0;first<cast.length;first+=batch){
  const actors=cast.slice(first,first+batch)
  c.clearRect(0,0,atlas.width,atlas.height)
  for(const [row,u] of actors.entries()){
   let last,prior
   for(const [col,[state,seconds,phase]] of samples.entries()){
    const time=seconds+1
    const pic=pose(state,seconds,phase,time,.72,!!u.evolved)
    if(last&&state!==prior){
     const start=blendPose(last,{...pic},0)
     if(Object.keys(pic).some(k=>k!=='mood'&&start[k]!==last[k]))throw Error('pose discontinuity')
     joins++
    }
    last=pic;prior=state
    c.save();c.translate(w*(col+.5),h*(row+1)-18)
    if(u.courier)paintCourier(c,u,pic,phase,time,{size:.62})
    else paintInk(c,u,pic,phase,time,{size:u.boss?.38:.71,dir:-1,phase:state==='talent'?2:1,warning:state==='talent'?.9:0})
    c.restore()
   }
  }
  const pixels=new Uint32Array(c.getImageData(0,0,atlas.width,h*actors.length).data.buffer)
  for(let row=0;row<actors.length;row++){
   const hashes=[]
   for(let col=0;col<samples.length;col++){
    let hash=5381,occupied=0
    for(let y=0;y<h;y++){
     const base=(row*h+y)*atlas.width+col*w
     for(let x=0;x<w;x++){
      const pixel=pixels[base+x]
      if((pixel>>>24)>20){
       occupied++
       if(!x||!y||x===w-1||y===h-1)throw Error('outside test tile '+[first+row,col])
      }
      hash=Math.imul(hash^pixel,16777619)
     }
    }
    if(occupied<200)throw Error('empty pose '+[first+row,col])
    hashes.push(hash)
   }
   if(new Set(hashes).size!==samples.length)throw Error('unchanged samples '+(first+row))
   signatures.add(hashes.join('/'))
  }
  await new Promise(resolve=>requestAnimationFrame(resolve))
 }
 return {couriers:couriers.length,foes:ENEMIES.length,bosses:BOSSES.length,unique:signatures.size,frames:cast.length*samples.length,joins}
}

export async function inspectOutlines(){
 const [{ROSTER},{head,stampFace},{pen,makeCanvas}]=await Promise.all([
  import('/js/roster.js'),import('/js/portrait.js'),import('/js/ink.js')
 ])
 let samples=0,clipped=0,missing=0
 for(const scale of [1.5,3]){
  const w=128*scale,h=120*scale
  const direct=makeCanvas(w,h).getContext('2d'),cached=makeCanvas(w,h).getContext('2d')
  for(const c of [direct,cached]){c.scale(scale,scale);c.translate(64,72)}
  for(const row of ROSTER.filter(u=>u.kind==='sheep'))for(const evolved of [false,true]){
   for(let mood=0;mood<6;mood++){
    const u={...row,evolved}
    direct.clearRect(-64,-72,128,120);cached.clearRect(-64,-72,128,120)
    head(pen(direct),u,mood)
    stampFace(cached,u,mood,scale===3?2:1)
    const a=direct.getImageData(0,0,w,h).data,b=cached.getImageData(0,0,w,h).data
    let mismatch=0
    for(let i=3;i<a.length;i+=4)if(a[i]-b[i]>8)mismatch++
    samples++;missing+=mismatch
    if(mismatch)clipped++
   }
  }
 }
 return {samples,clipped,missing}
}

export async function inspectField(){
 const [{Field},{createBattle,act},{stage},{resolveUnit},{enemy}]=await Promise.all([
  import('/js/field.js'),import('/js/battle.js'),import('/js/stages.js'),import('/js/roster.js'),import('/js/battle/actors.js')
 ])
 const el=document.querySelector('canvas'),c=el.getContext('2d')
 const original={ellipse:c.ellipse,translate:c.translate,drawImage:c.drawImage}
 // Observe the rendered ankle transforms in lane coordinates, independent of
 // pixel density, reflection, camera pan and boss-specific body scaling.
 let bridge,shadow,measureHeight,frame
 c.ellipse=function(x,y,w,h,...rest){
  if(x===0&&y===-1&&(w===34||w===65)){shadow=c.getTransform();measureHeight=true}
  if(x===1&&y===0&&(h===5||h===6.5)){
   const m=c.getTransform()
   frame.feet.push([(m.e-bridge.e)/bridge.a,(m.f-shadow.f)/bridge.d])
  }
  original.ellipse.call(c,x,y,w,h,...rest)
 }
 c.translate=function(x,y){
  if(measureHeight){frame.height=-y;measureHeight=false}
  original.translate.call(c,x,y)
 }
 c.drawImage=function(img,x,...rest){
  if(x===-260)bridge=c.getTransform()
  // Opaque boots now use the costume atlas or the enemy sole canvas.
  // Read the same ankle pivot as the vector ellipse in translucent poses.
  const [dx,dy,w,h]=[x,...rest].slice(-4)
  if((dx===-16&&dy===-12&&w===32&&h===24)||(dx===-12&&dy===-9&&w===24&&h===18)){
   const m=c.getTransform()
   frame.feet.push([(m.e-bridge.e)/bridge.a,(m.f-shadow.f)/bridge.d])
  }
  original.drawImage.call(c,img,x,...rest)
 }
 function capture({courier=false,id=0,boss=false,walk=0,jump=0,air=0,speed=1,calm=false,offset=0}){
  const team=[0,1,2,3,4].map(i=>resolveUnit(i))
  const g=createBattle({stage:stage(0),team})
  if(courier)act(g,0)
  else enemy(g,id,false,boss,500)
  const u=g.units[0],field=new Field(el,g,{numbers:false,calm})
  field.focus=500;field.locked=20
  const end=4+(jump||air||walk),ground=courier?-7:boss?-6*1.83*1.03:-6
  let last,ankle=0,slip=0,vertical=0,peak=0,landing,contacts=0
  for(let t=offset;t<=end+8;t+=speed*.5){
   const tick=Math.floor(t),sub=t-tick,active=tick>=4
   const state=!active?'idle':walk&&tick<end?'move':walk?'attack':'idle'
   const steps=walk?Math.max(0,Math.min(walk,tick-3)):0
   g.tick=tick+1
   Object.assign(u,{state,walk:steps*4,x:500+u.side*steps*4,prevX:500+u.side*(state==='move'?steps-1:steps)*4,
    sinceTick:state==='attack'?end:active?4:0,jump:active?Math.max(0,jump-tick+4):0,airTimer:active?Math.max(0,air-tick+4):0})
   u.fly=!!u.airTimer
   frame={feet:[]}
   field.draw(sub,1/60)
   if(!Number.isFinite(frame.height)||walk&&frame.feet.length!==2)throw Error('missing actor transform')
   if(t===end)landing=frame.height
   peak=Math.max(peak,frame.height)
   if(last){
    vertical=Math.max(vertical,Math.abs(frame.height-last.height))
    if(walk)for(let k=0;k<2;k++){
     const [x,y]=frame.feet[k],[px,py]=last.feet[k],dx=Math.abs(x-px)
     ankle=Math.max(ankle,dx)
     if(Math.abs(y-ground)<1e-5&&Math.abs(py-ground)<1e-5){
      slip=Math.max(slip,dx)
      contacts++
     }
    }
   }
   last=frame
  }
  field.dispose()
  return {ankle,slip,vertical,peak,landing,contacts}
 }
 try{
  return {
   courier:capture({courier:true,walk:20}),enemy:capture({id:8,walk:20}),boss:capture({id:6,boss:true,walk:20}),
   fractional:capture({courier:true,walk:20,offset:.37}),slowWalk:capture({id:1,walk:20,offset:.15,speed:.5}),
   fastWalk:capture({id:6,boss:true,walk:20,offset:.19,speed:2}),
   leap:capture({id:8,jump:16}),nova:capture({courier:true,jump:15}),chilly:capture({id:6,boss:true,jump:14}),
   gravity:capture({id:16,boss:true,air:95}),fast:capture({id:16,boss:true,air:95,speed:2}),
   calm:capture({id:16,boss:true,air:95,calm:true})
  }
 }finally{Object.assign(c,original)}
}

async function inspectMatches(matches){
 const [{Field},{createBattle,act,step,drain,replay,result}]=await Promise.all([import('/js/field.js'),import('/js/battle.js')])
 const sample=(await (await fetch('/data/sample.json')).json()).match
 matches.push({config:sample.config,inputs:sample.inputs,expected:sample.result.digest})
 const checked=[]
 for(const {config,inputs,expected} of matches){
  const g=createBattle(config),field=new Field(document.querySelector('canvas'),g,{numbers:true,calm:false})
  field.zoom=field.goal=1
  let index=0,frames=0
  const jumps=new Set()
  while(g.outcome==='playing'){
   while(index<inputs.length&&inputs[index][0]===g.tick)if(!act(g,inputs[index++][1]))throw Error('input rejected')
   step(g)
   for(const e of drain(g))field.feed(e)
   for(const u of g.units)if(u.jump||u.airTimer)jumps.add(u.uid)
   // Render the main takeoff window at 60 samples/s and spot-check other
   // sections. Every simulation tick and input still reaches the terminal state.
   const full=config.stage.mode==='raid'&&g.tick>=141&&g.tick<=244
   if(full||g.tick%36===0||g.outcome!=='playing'){
    if(full)field.draw(.5,1/60)
    field.draw(1,full?1/60:1/30)
    frames+=full?2:1
   }
   if(g.tick%180===0)await new Promise(requestAnimationFrame)
  }
  field.dispose()
  const a=result(g),b=result(replay(config,inputs))
  if(a.digest!==b.digest||expected&&expected!==a.digest||index!==inputs.length)throw Error('replay mismatch')
  if(config.stage.mode==='raid'&&!jumps.size)throw Error('airborne case not reached')
  checked.push({mode:config.stage.mode,boss:config.stage.boss,ticks:g.tick,digest:a.digest,frames,airborne:jumps.size})
 }
 return checked
}

async function measure({config,inputs}){
 const [{Field},{createBattle,act,step,drain}]=await Promise.all([import('/js/field.js'),import('/js/battle.js')])
 const g=createBattle(config),field=new Field(document.querySelector('canvas'),g,{numbers:true,calm:false})
 field.zoom=field.goal=1
 let index=0,paths=0,last,units=0
 function advance(show){
  while(index<inputs.length&&inputs[index][0]===g.tick)act(g,inputs[index++][1])
  step(g)
  for(const e of drain(g))if(show)field.feed(e)
 }
 const native=window.Path2D
 window.Path2D=new Proxy(native,{construct(target,args){paths++;return Reflect.construct(target,args)}})
 const times=[],draw=[]
 try{
  while(g.tick<990&&g.outcome==='playing')advance(false)
  for(let i=-36;i<300;i++){
   if(g.outcome!=='playing')throw Error('benchmark section no longer available')
   const now=await new Promise(requestAnimationFrame)
   if(i%2===0)advance(true)
   const start=performance.now()
   field.draw((i&1)*.5,1/60)
   if(i>=0){times.push(now-last);draw.push(performance.now()-start);units+=g.units.length}
   if(i===-1)paths=0
   last=now
  }
 }finally{window.Path2D=native;field.dispose()}
 const metrics=rows=>{
  rows.sort((a,b)=>a-b)
  const n=rows.length
  return {mean:rows.reduce((a,b)=>a+b,0)/n,p95:rows[Math.floor(.95*n)],p99:rows[Math.floor(.99*n)],max:rows[n-1]}
 }
 const frame=metrics(times)
 return {frames:times.length,units:units/times.length,paths,fps:1000/frame.mean,frame,draw:metrics(draw),over33:times.filter(t=>t>=33).length}
}

function cases(){
 const s=stage(179),seed=20261215
 const played=adaptive(s,'break','tempo',{seed,level:60,verify:true})
 const campaign={config:{stage:s,team:teamAt(s,played.ids,60),seed},inputs:played.log,expected:played.digest}
 const raids=[[104,6],[164,10],[149,16],[29,1],[179,11]].map(([id,boss])=>{
  const stageData=stage(id,0,'raid',boss)
  return {config:{stage:stageData,team:teamAt(stageData,builds.break,55),seed:85},inputs:[[0,11]]}
 })
 return [campaign,...raids]
}

export async function verifyTouch({page,url,errors}){
 const p=await page(844,390,{deviceScaleFactor:1.5,serviceWorkers:'block'})
 try{
  await p.route('**/*',route=>{
   const href=route.request().url()
   if(href.startsWith(url+'/')&&!href.startsWith(url+'/api/'))return route.continue()
   errors.push('unexpected network request')
   return route.abort()
  })
  await p.addInitScript(()=>{
   Object.defineProperty(navigator,'onLine',{get:()=>false})
   localStorage.setItem('pw.settings',JSON.stringify({muted:true}))
  })
  await p.goto(url)
  await p.evaluate(async()=>{
   const {S}=await import('/js/ui.js')
   window.seen=[new Set(),new Set()]
   const sample=()=>{
    const flight=S.flying
    if(flight)for(const a of flight.g.units)seen[+!!flight.watch].add(a.state)
    requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
  })
  const tap=key=>p.locator('[data-do="'+key+'"]').first().tap({timeout:7000})
  await tap('takeoff:start')
  await p.locator('#deploy-1.teach').waitFor()
  await tap('act:1');await tap('act:0');await tap('act:7')
  await p.locator('#deploy-7.teach').waitFor({timeout:22000})
  await tap('act:7')
  await p.locator('.result-view').waitFor({timeout:26000})
  const result=await p.evaluate(()=>JSON.parse(localStorage.getItem('pw.lastReplay')).result)
  await tap('watch:last')
  await p.locator('.watch-tag').waitFor({timeout:7000})
  await p.keyboard.press('x');await p.keyboard.press('x')
  await p.locator('[data-do="replay-back"]').waitFor({timeout:35000})
  const text=await p.locator('#popup').textContent()
  assert.ok(text.includes(result.digest)&&text.includes('ผลตรงกับบันทึก'))
  assert.equal(result.stars,3)
  const states=await p.evaluate(()=>seen.map(set=>[...set].sort()))
  for(const list of states)assert.deepEqual(list,['attack','hit','idle','ko','move','spawn','talent','victory'])
  assert.deepEqual(errors,[])
  return {digest:result.digest,ticks:result.ticks,stars:result.stars,states}
 }finally{await p.close()}
}

export async function verify({page,url,errors},bench=false,touch=false){
 const open=async()=>{
  const p=await page(844,390,{deviceScaleFactor:1.5,serviceWorkers:'block'})
  await p.route('**/*',route=>{
   const path=route.request().url()
   if(path===url+'/_motion')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,"><body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas>'})
   if(path.startsWith(url+'/js/')||path===url+'/data/sample.json')return route.continue()
   errors.push('unexpected network request')
   return route.abort()
  })
  await p.goto(url+'/_motion')
  return p
 }
 const data=cases(),p=await open()
 const cels=await p.evaluate(inspectCels)
 assert.deepEqual([cels.couriers,cels.foes,cels.bosses,cels.unique],[144,60,18,222])
 const outlines=await p.evaluate(inspectOutlines)
 assert.deepEqual(outlines,{samples:72,clipped:0,missing:0})
 const motion=await p.evaluate(inspectField)
 for(const key of ['courier','enemy','boss','fractional','slowWalk','fastWalk']){
  const m=motion[key]
  // At fractional positions Chrome's canvas transform can round x by 1 / 32768.
  assert.ok(m.contacts>10&&m.slip<1e-4&&m.ankle<(key==='fastWalk'?14:7),key+' foot contact '+JSON.stringify(m))
 }
 for(const key of ['leap','nova','chilly','gravity','fast','calm']){
  const m=motion[key],jump=['leap','nova','chilly'].includes(key)
  assert.ok(m.landing===0&&m.peak>=(jump?39:80)&&m.vertical<(jump?6:key==='fast'?18:10),key+' flight')
 }
 const matches=await p.evaluate(inspectMatches,data)
 await p.close()
 const report={cels,outlines,motion,matches}
 if(bench){
  const perf=await open()
  report.benchmark=await perf.evaluate(measure,data[0])
  await perf.close()
 }
 if(touch)report.touch=await verifyTouch({page,url,errors})
 assert.deepEqual(errors,[])
 console.log(JSON.stringify(report,(_k,v)=>typeof v==='number'?+v.toFixed(5):v,2))
 return report
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {chromium}=createRequire(import.meta.url)('playwright')
 const local=await serve(),errors=[]
 let browser
 try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disable-background-networking','--disable-component-update','--no-first-run']})
  const page=async(width,height,options)=>{
   const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:'th-TH',...options})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   return p
  }
  await verify({page,url:local.url,errors},process.argv.includes('--bench'),process.argv.includes('--touch'))
 }finally{await browser?.close();local.close()}
}
