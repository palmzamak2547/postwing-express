import {bank} from '../audio/bank.js'
import {gesture,hasMotif} from './melody.js'

// One mixer for menu, battle, and replays. Audio never advances the battle clock.
const cues=new Map()
for(const [asset,{map}] of Object.entries(bank.audio)){
  for(const [name,[start,duration]] of Object.entries(map))cues.set(name,{asset,start,duration})
}
const clipURL=name=>new URL('../audio/'+name,import.meta.url).href
const memoryLimit=38*1024*1024
const limits=(n,min=0,max=1)=>Math.max(min,Math.min(max,n))
const key='postwing.sound.1'
const now=()=>globalThis.performance?.now?.()??Date.now()
const option=(n,base)=>typeof n==='boolean'?(n?1:0):Number.isFinite(n)?limits(n):base
const normalId=id=>String(id??'').toLowerCase()
const settings={lang:'th',music:.78,effects:.92}
try{
  const saved=JSON.parse(globalThis.localStorage?.getItem(key)||'{}')
  settings.music=option(saved.music,settings.music)
  settings.effects=option(saved.effects,settings.effects)
}catch{}
let ctx,master,bgm,fx,speech,duck,previousSong,speaking
let unlocked=false,manualPause=false,hidden=Boolean(globalThis.document?.hidden)
let target=null,requestId=0,voiceToken=0,clock=0,bytes=0,turn=0
const cache=new Map(),pending=new Map(),unavailable=new Map(),voices=new Map(),taps=new Map()
const subs=new Set(),html=new Set()
const aliases={send:'deploy',skill:'burst',gust:'burst',miss:'fail',win:'victory',lose:'defeat',
  delivery:'post',deliver:'post',confirm:'tap',click:'tap',open:'letter',flip:'switch',
  guard:'shield',parry:'perfect',boss:'phase',cast:'burst',upgrade:'boost',mint:'perfect',
  summon:'summon',charge:'boost',hurt:'tower',coin:'reward',attack:'hit',danger:'warning'}
const frequencies={tap:820,switch:615,letter:490,fail:220,deploy:510,hit:142,hit2:165,hit3:189,
  heal:670,shield:530,perfect:1050,warning:324,victory:780,defeat:335,summon:740,evolve:895,
  forge:600,reward:990,post:875,boost:645,burst:218,bell:1144,phase:185,tower:102}
const paused=()=>manualPause||hidden
function fade(param,to,duration=.05) {
  const t=ctx.currentTime
  if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t)
  else {param.cancelScheduledValues(t);param.setValueAtTime(param.value,t)}
  param.linearRampToValueAtTime(to,t+duration)
}
function route(to,value=1) {
  const g=ctx.createGain()
  g.gain.value=value
  g.connect(to)
  return g
}
function setup(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!Audio)return
  try{
    ctx=new Audio({latencyHint:'interactive'})
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-8
    limiter.ratio.value=8
    limiter.knee.value=8
    limiter.attack.value=.004
    limiter.release.value=.15
    limiter.connect(ctx.destination)
    master=route(limiter,.86)
    bgm=route(master,settings.music)
    duck=route(bgm)
    fx=route(master,settings.effects)
    speech=route(master,settings.effects)
  }catch{
    try{ctx?.close()?.catch(()=>{})}catch{}
    ctx=null
  }
}
function evict(){
  if(bytes<=memoryLimit)return
  for(const [id,b] of cache){
    if(previousSong?.asset===id||speaking?.asset===id||id.startsWith('effects-'))continue
    bytes-=b.length*b.numberOfChannels*4
    cache.delete(id)
    if(bytes<=memoryLimit) break
  }
}
function load(asset) {
  if(!asset||!ctx)return Promise.resolve(null)
  if(cache.has(asset)){
    const buffer=cache.get(asset)
    cache.delete(asset)
    cache.set(asset,buffer)
    return Promise.resolve(buffer)
  }
  if(pending.has(asset))return pending.get(asset)
  if((unavailable.get(asset)||0)>now())return Promise.resolve(null)
  const task=(async()=>{
    const control=new AbortController()
    const timeout=setTimeout(()=>control.abort(),9500)
    try{
      const response=await fetch(clipURL(asset),{cache:'force-cache',signal:control.signal})
      if(!response.ok)throw new Error()
      const data=await response.arrayBuffer()
      if(!data.byteLength||data.byteLength>2_500_000)throw new Error()
      const buffer=await ctx.decodeAudioData(data)
      if(!buffer?.length)throw new Error()
      cache.set(asset,buffer)
      bytes+=buffer.length*buffer.numberOfChannels*4
      evict()
      return buffer
    }catch{
      unavailable.set(asset,now()+8000)
      return null
    }finally{clearTimeout(timeout);pending.delete(asset)}
  })()
  pending.set(asset,task)
  return task
}
function preload(ids=[]){
  if(!ctx||!settings.effects)return Promise.resolve([])
  const selected=Array.isArray(ids)?ids:[ids]
  const packs=new Set([cues.get('effect.tap')?.asset])
  for(const id of selected){
    const item=cues.get(settings.lang+'.'+normalId(id))
    if(item)packs.add(item.asset)
    if(packs.size>=5)break
  }
  return Promise.all([...packs].filter(Boolean).map(asset=>load(asset).then(Boolean)))
}

function halt(node,duration=.035) {
  if(!node||node.ending)return
  node.ending=true
  if(node.element){node.element.pause();node.end();return}
  try{fade(node.gain.gain,0,duration);node.source.stop(ctx.currentTime+duration+.005)}catch{}
}
function make(buffer,item,dest,volume,pitch=1,pan=0,loop=false) {
  const source=ctx.createBufferSource(),gain=route(dest,volume)
  let stereo
  source.buffer=buffer
  source.playbackRate.value=pitch
  if(pan&&ctx.createStereoPanner) {
    stereo=ctx.createStereoPanner()
    stereo.pan.value=limits(pan,-.64,.64)
    source.connect(stereo);stereo.connect(gain)
  }else source.connect(gain)
  const node={source,gain,asset:item.asset}
  source.onended=()=>{
    source.disconnect();stereo?.disconnect();gain.disconnect()
    subs.delete(node)
    if(node===speaking){speaking=null;fade(duck.gain,1,.32)}
    if(node===previousSong)previousSong=null
  }
  if(loop){
    source.loop=true
    source.loopStart=item.start
    source.loopEnd=item.start+item.duration
    source.start(0,item.start)
  }else{
    const sampleDrift=buffer.duration-(bank.audio[item.asset]?.duration??buffer.duration)
    const lead=sampleDrift>.015?Math.min(sampleDrift,.025):0
    source.start(0,item.start+lead,item.duration)
  }
  return node
}
function fallbackHtml(item,type,volume=1) {
  if(!unlocked||!globalThis.Audio||paused()||html.size>7)return null
  let element
  try{element=new globalThis.Audio(clipURL(item.asset))}catch{return null}
  let stop
  const node={element,type,volume,asset:item.asset,end(){
    clearTimeout(stop)
    html.delete(node)
    if(speaking===node)speaking=null
    if(previousSong===node)previousSong=null
    element.onerror=element.onplaying=element.ontimeupdate=element.onended=null
  }}
  element.onerror=element.onended=node.end
  element.volume=limits(volume*(type==='music'?settings.music:settings.effects))
  element.preload='auto'
  const boundary=()=>{
    if(type==='music'){
      if(element.currentTime>=item.start+item.duration)element.currentTime=item.start
      return
    }
    clearTimeout(stop)
    const left=item.start+item.duration-element.currentTime
    if(left<=.008){halt(node);return}
    stop=setTimeout(boundary,Math.max(20,left*1000))
  }
  element.onplaying=boundary
  element.ontimeupdate=boundary
  try{
    element.currentTime=item.start
    html.add(node)
    element.play()?.catch(()=>node.end())
  }catch{node.end();return null}
  return node
}

// Short synthesized confirmations cover the first tap and a missing effects pack.
function chime(name,volume) {
  if(!ctx||!fx||!frequencies[name])return
  const t=ctx.currentTime
  const ping=ctx.createOscillator(),env=route(fx,0)
  const hit=name.startsWith('hit')||name==='tower'||name==='burst'
  const f=frequencies[name]
  const end=hit?.085:name==='tap'?.065:.17
  ping.type=hit?'triangle':'sine'
  ping.frequency.setValueAtTime(f,t)
  ping.frequency.exponentialRampToValueAtTime(f*(hit||name==='fail'||name==='defeat'?.58:1.38),t+end*.84)
  env.gain.setValueAtTime(0,t)
  env.gain.linearRampToValueAtTime((hit?.17:.088)*volume,t+.004)
  env.gain.exponentialRampToValueAtTime(.0001,t+end)
  ping.connect(env)
  ping.onended=()=>{ping.disconnect();env.disconnect()}
  ping.start(t);ping.stop(t+end+.01)
}
function effect(id,params={}) {
  if(!unlocked||paused()||!settings.effects)return false
  const label=normalId(id),base=aliases[label]??label,t=now()
  if(!Object.hasOwn(frequencies,base))return false
  const wait=base==='hit'?68:base==='deploy'?73:base==='warning'?420:base==='tower'?230:35
  if(t-(taps.get(base)??-Infinity)<wait)return false
  taps.set(base,t)
  const name=base==='hit'?['hit','hit2','hit3'][(turn++)%3]:base
  const volume=typeof params==='number'?limits(params,0,1.5):option(params?.volume,1)
  const item=cues.get('effect.'+name)
  if(!ctx)return item?!!fallbackHtml(item,'fx',volume):false
  const buffer=item&&cache.get(item.asset)
  if(!buffer){
    if(item)void load(item.asset)
    chime(name,volume)
    return true
  }
  if(subs.size>=13){
    const oldest=subs.values().next().value
    subs.delete(oldest)
    halt(oldest,.018)
  }
  const tone=base==='hit'?[.95,1.05,1.02,.99][turn%4]:1
  const pan=Number.isFinite(params?.pan)?params.pan:0
  const pitch=Number.isFinite(params?.pitch)?limits(params.pitch,.6,1.5):tone
  const output=base==='hit'&&subs.size>4?volume*.62:volume
  subs.add(make(buffer,item,fx,output,pitch,pan))
  return true
}
function motif(id,volume=.082) {
  if(!unlocked||!ctx||paused()||!settings.effects||!hasMotif(id))return false
  const t=now()
  if(t-(taps.get('motif')??-Infinity)<750)return false
  taps.set('motif',t)
  return gesture(ctx,fx,id,volume)
}
function line(id,lang=settings.lang){
  return bank.captions[normalId(id)]?.[lang==='en'?1:0]??''
}
function forged(role,variant=0) {
  const base='forge-'+normalId(role)
  const index=Math.abs(Math.trunc(variant))%4
  return index && cues.has(settings.lang+'.'+base+'-'+index)?base+'-'+index:base
}
async function voice(id,options={}) {
  if(!unlocked||paused()||!settings.effects)return false
  const label=normalId(id)
  const lang=options.lang==='en'||options.lang==='th'?options.lang:settings.lang
  const item=cues.get(lang+'.'+label)
  if(!item)return false
  const t=now(),force=options.force===true
  const emphasis=/^(boss-|commander-|forge-)/.test(label)
  const priority=force?3:emphasis?2:1
  if(!force){
    if(t-(voices.get(label)??-Infinity)<(emphasis?3900:12000))return false
    if((speaking&&speaking.priority>=priority)||(!emphasis&&t<clock))return false
  }
  if(!force&&!emphasis&&ctx&&!cache.has(item.asset)&&pending.size>=5)return false
  const token=++voiceToken
  clock=t+(emphasis?2400:3300)
  if(ctx){
    const buffer=await load(item.asset)
    if(token!==voiceToken||!settings.effects||paused()||(!force&&now()-t>2000))return false
    if(!buffer)return false
    halt(speaking,.06)
    fade(duck.gain,.5,.065)
    const pitch=Number.isFinite(options.pitch)?limits(options.pitch,.86,1.16):1
    speaking=make(buffer,item,speech,1,pitch)
  }else{
    halt(speaking)
    speaking=fallbackHtml(item,'voice')
    if(!speaking)return false
  }
  speaking.priority=priority
  voices.set(label,now())
  return true
}

function localLoop(){
  const sr=22050,len=sr*8
  const buffer=ctx.createBuffer(1,len,sr)
  const mono=buffer.getChannelData(0)
  const notes=[64,67,69,71,74,0,71,0,69,67,64,0,62,0,59,0,64,67,69,71,74,0,76,0,74,71,69,0,67,0,64,0]
  const tau=2*Math.PI
  for(let n=0;n<notes.length;++n){
    if(!notes[n])continue
    const start=Math.round(sr*n*.25),hz=440*2**((notes[n]-69)/12)
    for(let j=0;j<sr*.45;++j){
      const t=j/sr,phase=tau*hz*t
      mono[(start+j)%len]+=Math.min(1,t*150)*Math.exp(-10*t)*(.097*Math.sin(phase)+.025*Math.sin(2*phase))
    }
  }
  return buffer
}
async function music(id=target) {
  target=id
  const token=++requestId
  if(id==null||!settings.music){
    halt(previousSong,.2);previousSong=null
    return false
  }
  if(!unlocked||paused())return false
  const track=bank.tracks[id]||bank.tracks[0]
  const item=track?{asset:track[0],start:track[1],duration:track[2]}:null
  if(previousSong&&previousSong.asset===item?.asset&&!previousSong.ending)return true
  if(!ctx){
    halt(previousSong)
    previousSong=item?fallbackHtml(item,'music'):null
    return !!previousSong
  }
  const buffer=await load(item?.asset)
  if(token!==requestId||paused()||!settings.music)return false
  halt(previousSong,.28)
  previousSong=buffer
    ?make(buffer,item,duck,0,1,0,true)
    :make(localLoop(),{asset:'local',start:0,duration:8},duck,0,1,0,true)
  fade(previousSong.gain.gain,1,.28)
  return true
}
function configure(values={}) {
  const prior={...settings}
  if(['th','en'].includes(values.lang))settings.lang=values.lang
  settings.music=option(values.music,settings.music)
  settings.effects=option(values.effects,settings.effects)
  if(prior.effects!==settings.effects||prior.music!==settings.music){
    try{globalThis.localStorage?.setItem(key,JSON.stringify({music:settings.music,effects:settings.effects}))}catch{}
    if(ctx){fade(bgm.gain,settings.music);fade(fx.gain,settings.effects);fade(speech.gain,settings.effects)}
    for(const node of html)node.element.volume=limits(node.volume*(node.type==='music'?settings.music:settings.effects))
    if(!prior.music!==!settings.music)void music(target)
  }
  if(prior.lang!==settings.lang||!settings.effects){
    ++voiceToken
    halt(speaking)
    voices.clear()
    clock=0
  }
  if((!prior.effects&&settings.effects)||prior.lang!==settings.lang)void preload(['pip'])
  return {...settings}
}
function sync(){
  if(!unlocked)return
  if(paused()){
    ++voiceToken
    ++requestId
    if(ctx&&ctx.state==='running')ctx.suspend().catch(()=>{})
    for(const node of html)node.element.pause()
  }else{
    if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{})
    for(const node of html)node.element.play()?.catch(()=>node.end())
    if(target!=null&&!previousSong)void music(target)
  }
}
function pause(value=true) {
  manualPause=!!value
  sync()
}
function unlock() {
  if(unlocked){
    if(ctx&&!paused()&&ctx.state!=='running')ctx.resume().catch(()=>{})
    return !!ctx||!!globalThis.Audio
  }
  unlocked=true
  setup()
  if(ctx){
    const primer=ctx.createBufferSource()
    primer.buffer=ctx.createBuffer(1,1,ctx.sampleRate)
    primer.connect(ctx.destination)
    primer.onended=()=>primer.disconnect()
    primer.start()
    void preload(['pip'])
  }
  sync()
  return !!ctx||!!globalThis.Audio
}
globalThis.document?.addEventListener('visibilitychange',()=>{
  hidden=globalThis.document.hidden
  sync()
})
globalThis.addEventListener?.('online',()=>{
  unavailable.clear()
  if(!unlocked)return
  void preload(['pip'])
  if(previousSong?.asset==='local')void music(target)
})
export const sound=Object.freeze({unlock,configure,music,fx:effect,voice,motif,line,forged,preload,pause})
