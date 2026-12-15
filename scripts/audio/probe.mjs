/**
 * Exercise the actual browser mixer without emitting host audio.
 * Usage: Set PLAYWRIGHT_MODULE to an installed playwright's index.mjs when needed.
 * Optionally pass an HTTPS production origin to fetch real deployed audio files.
 */
import assert from 'node:assert/strict'
import {readFile,stat} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {bank} from '../../public/audio/bank.js'

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright')
const origin=process.argv.find(x=>/^https:\/\//.test(x))
const host=origin?new URL(origin).origin:'https://postwing.audio.test'
const home=fileURLToPath(new URL('../../public/',import.meta.url))
async function checkForge(page,requested) {
  const lines=[]
  for(const [asset,pack] of Object.entries(bank.audio)){
    for(const [id,[start,length]] of Object.entries(pack.map)){
      const [lang,name]=id.split('.')
      if(!name.startsWith('forge-ink-'))continue
      lines.push({asset,lang,name,start,length,duration:pack.duration,text:bank.captions[name][lang==='th'?0:1]})
    }
  }
  assert.equal(lines.length,48)
  const result=await page.evaluate(async lines=>{
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
    const muted=m.motif('lute')
    m.configure({effects:.92,music:0})
    await wait(500)
    const invalid=m.motif('missing')
    let voicePeak=1,motifPeak=1
    for(const row of lines) {
      const before=sources.length
      if(m.line(row.name,row.lang)!==row.text||!await m.voice(row.name,{lang:row.lang,force:true}))throw Error('Missing '+row.lang+'.'+row.name)
      const source=sources[before]
      // The mixer compensates for the padding in some browser decoders.
      const drift=source?.duration-row.duration
      const lead=drift>.015?Math.min(drift,.025):0
      if(!source||source.loop||Math.abs(drift)>.055||Math.abs(source.start-row.start-lead)>.001||source.len!==row.length)throw Error('Wrong sprite '+row.lang+'.'+row.name)
      await wait(310)
      const level=peak()
      if(level<.002)throw Error('Silent voice '+row.lang+'.'+row.name)
      voicePeak=Math.min(voicePeak,level)
    }
    m.configure({effects:0})
    m.configure({effects:.92})
    await wait(400)
    const quiet=peak()
    const motifs=['lute','flute','drum','khaen','ranat','chime']
    for(const id of motifs){
      if(!m.motif(id)||m.motif(id))throw Error('Motif throttle '+id)
      await wait(160)
      const level=peak()
      if(level<.002)throw Error('Silent motif '+id)
      motifPeak=Math.min(motifPeak,level)
      await wait(630)
    }
    m.configure({effects:0,music:.2})
    return {voices:lines.length,voicePeak,motifs:motifs.length,motifPeak,muted,invalid,quiet}
  },lines)
  assert(!result.muted&&!result.invalid&&result.quiet<.0005)
  const assets=new Set(lines.map(row=>'audio/'+row.asset))
  assert.equal(assets.size,8)
  for(const asset of assets)assert(requested.includes(asset),asset)
  return {...result,files:assets.size}
}
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),
  args:['--mute-audio','--disable-sync','--disable-background-networking','--disable-gpu']})
try{
  for(const type of ['normal','unavailable','unsupported','legacy']){
    const context=await browser.newContext({isMobile:true,hasTouch:true,viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'})
    try {
      const page=await context.newPage()
      const failures=[],requested=[]
      const validAudio=new Set([...Object.keys(bank.audio),...Object.values(bank.tracks).map(v=>v[0])])
      page.on('pageerror',e=>failures.push(e.message))
      page.on('console',m=>{if(m.type()==='error')failures.push(m.text())})
      await page.route('**/*',async (route)=>{
        const url=new URL(route.request().url())
        if(url.origin!==host)return route.abort()
        if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<button>Start</button><script type=module>import {sound} from "/js/audio.js";window.m=sound;document.querySelector("button").onclick=()=>{ window.played=m.unlock();m.fx("tap") }</script>'})
        if(url.pathname==='/favicon.ico')return route.fulfill({status:204})
        const file=url.pathname.slice(1)
        if(!['js/audio.js','js/melody.js','audio/bank.js'].includes(file)&&!validAudio.has(file.split('/').pop()))return route.abort()
        requested.push(file)
        if(file.endsWith('.mp3')&&type==='unavailable')return route.fulfill({contentType:'audio/mpeg',body:''})
        // The release embeds these JS modules in shared chunks. Test those
        // sources locally and fetch only the matching published MP3s here.
        if(origin && type==='normal' && file.endsWith('.mp3'))return route.continue()
        const path=join(home,file)
        const {size}=await stat(path)
        const body=await readFile(path)
        const match=route.request().headers().range?.match(/^bytes=(\d+)-(\d*)$/)
        const start=match?Number(match[1]):0,end=match?.[2]?Number(match[2]):size-1
        return route.fulfill({status:match?206:200,contentType:file.endsWith('.mp3')?'audio/mpeg':'text/javascript',
          headers:{'accept-ranges':'bytes',...(match?{'content-range':'bytes '+start+'-'+end+'/'+size}:{})},
          body:body.subarray(start,end+1)})
      })
      await page.addInitScript(mode=>{
        if(['legacy','unsupported'].includes(mode)){
          window.AudioContext=window.webkitAudioContext=undefined
          if(mode==='unsupported')window.Audio=undefined
          else {
            const BaseAudio=window.Audio
            window.elements=[]
            window.Audio=class extends BaseAudio{
              constructor(url){super(url);window.elements.push(this)}
            }
          }
          return
        }
        const base=AudioContext.prototype.createDynamicsCompressor
        window.sources=[]
        const source=AudioContext.prototype.createBufferSource
        AudioContext.prototype.createBufferSource=function(){
          const s=source.call(this)
          const play=s.start.bind(s)
          s.start=(when,start=0,len)=>{if(s.buffer?.length>1)window.sources.push({duration:s.buffer.duration,loop:s.loop,start,len});return play(when,start,len)}
          return s
        }
        AudioContext.prototype.createDynamicsCompressor=function(){
          const out=base.call(this)
          window.context=this
          const a=this.createAnalyser()
          a.fftSize=8192
          const sink=this.createGain()
          sink.gain.value=0
          out.connect(a);a.connect(sink);sink.connect(this.destination)
          const values=new Float32Array(a.fftSize)
          window.peak=()=>{
            a.getFloatTimeDomainData(values)
            let maximum=0
            for(const v of values)maximum=Math.max(maximum,Math.abs(v))
            return maximum
          }
          return out
        }
      },type)
      await page.goto(host+'/')
      await page.waitForFunction(()=>window.m)
      const initial=await page.evaluate(async()=>({config:m.configure(),launched:await m.voice('pip'),hit:m.fx('hit'),pip:m.line('pip','th'),boss:m.line('boss-17','en')}))
      assert.equal(initial.pip,bank.captions.pip[0])
      assert.equal(initial.boss,bank.captions['boss-17'][1])
      assert(!initial.launched&&!initial.hit)
      assert(!requested.some(r=>r.endsWith('.mp3')))
      await page.getByRole('button',{name:'Start'}).tap()
      assert.equal(await page.evaluate(()=>played),type!=='unsupported')
      if(type==='normal'||type==='unavailable'){
        const metrics=await page.evaluate(async()=>{
          const wait=t=>new Promise(r=>setTimeout(r,t))
          const out={rate:context.sampleRate}
          out.preload=await m.preload(['pip','moss'])
          out.music=await m.music(0)
          await wait(500)
          out.musicPeak=peak()
          m.configure({music:0})
          await wait(550)
          out.mutedPeak=peak()
          out.fx=m.fx('perfect')
          out.throttle=m.fx('perfect')
          await wait(125)
          out.fxPeak=peak()
          out.speech=await m.voice('pip',{force:true})
          await wait(400)
          out.speechPeak=peak()
          m.pause(true)
          await wait(100)
          out.background=context.state
          out.paused=m.fx('hit')
          m.pause(false)
          await wait(140)
          out.foreground=context.state
          m.configure({music:.2,effects:0,lang:'en'})
          out.silentSpeech=await m.voice('pip',{force:true})
          out.silentFx=m.fx('hit')
          out.english=m.line('pip')
          await wait(400)
          out.sources=sources
          return out
        })
        assert(metrics.music&&metrics.fx&&!metrics.throttle)
        assert(metrics.musicPeak>.003&&metrics.fxPeak>.002&&metrics.mutedPeak<.0005)
        assert.equal(metrics.background,'suspended')
        assert.equal(metrics.foreground,'running')
        assert(!metrics.paused&&!metrics.silentFx&&!metrics.silentSpeech)
        assert.equal(metrics.english,bank.captions.pip[1])
        if(type==='normal'){
          assert(metrics.preload.every(Boolean))
          assert(metrics.speech&&metrics.speechPeak>.01)
          assert(metrics.sources.some(s=>s.loop&&s.duration>10))
          assert(metrics.sources.filter(s=>!s.loop).length>=2)
          metrics.ink=await checkForge(page,requested)
        } else {
          assert(!metrics.preload.some(Boolean))
          assert(!metrics.speech)
        }
        console.log(JSON.stringify({type,metrics,requests:requested.length}))
        await page.reload()
        await page.waitForFunction(()=>window.m)
        const config=await page.evaluate(()=>m.configure())
        assert.equal(config.music,.2)
        assert.equal(config.effects,0)
      } else {
        const observed=await page.evaluate(async()=>({music:await m.music(0),voice:await m.voice('pip',{force:true}),effect:m.fx('perfect')}))
        assert(Object.values(observed).every(v=>v===(type==='legacy')))
        if(type==='legacy'){
          await page.waitForFunction(()=>window.elements.some(e=>e.currentTime>.2&&!e.paused))
          await page.evaluate(()=>m.pause(true))
          assert(await page.evaluate(()=>elements.every(e=>e.paused)))
        }
        console.log(JSON.stringify({type,observed}))
      }
      assert.deepEqual(failures,[])
    }finally{await context.close()}
  }
}finally{await browser.close()}
