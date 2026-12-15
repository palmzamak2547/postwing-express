/**
 * Offline asset pipeline. No npm dependencies. This file is never served to browsers.
 * The pre-flight ledger admits only explicitly selected ElevenLabs generation calls.
 */
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync, statfsSync} from 'node:fs'
import {resolve} from 'node:path'

export const digest = value => createHash('sha256').update(value).digest('hex')
export const json = (path, fallback) => existsSync(path) ? JSON.parse(readFileSync(path,'utf8')) : fallback
export function save(path, data) {
  const next = path+'.next-'+process.pid
  writeFileSync(next, typeof data === 'string' || Buffer.isBuffer(data) ? data : JSON.stringify(data,null,2)+'\n')
  renameSync(next,path)
}
const api = 'https://api.elevenlabs.io'
export const models = {
  voice:'eleven_v4', effect:'eleven_text_to_sound_v3', music:'music_v2_5', check:'scribe_v3'
}
const positive = n=>Number.isSafeInteger(n) && n>0
const valid = n=>Number.isSafeInteger(n) && n>=0
const limit = 12*1024*1024
const purposeId = /^[a-zA-Z0-9._-]{1,85}$/
const safeVoiceId = /^[a-zA-Z0-9_-]{8,40}$/
const langCodes = ['th','en']

function origin(key) {
  return async (path, options={})=>{
    if (!key?.trim()) throw new Error('No active audio provider')
    const url=new URL(path,api)
    if(url.origin!==api || url.username || url.password || url.hash) throw new Error('Bad service URL')
    const {body,timeout=10_000}=options
    const headers={'xi-api-key':key}
    if(body && !(body instanceof FormData)) headers['Content-Type']='application/json'
    let response
    try {
      response=await fetch(url,{method:body?'POST':'GET',headers,body,redirect:'error',signal:AbortSignal.timeout(timeout)})
    } catch (e) { throw new Error(e.name==='TimeoutError'?'Provider timeout':'Provider network failure') }
    if (!response.ok) {
      let code = String(response.status)
      try {
        const payload=await response.json(), status=payload?.detail?.status ?? payload?.detail?.[0]?.type
        if (typeof status==='string' && /^[a-z_0-9.-]{1,80}$/i.test(status)) code+=' '+status
      } catch {}
      throw new Error('Provider HTTP '+code)
    }
    return response
  }
}
export async function subscription(key) {
  const sub=await (await origin(key)('/v1/user/subscription')).json()
  if (sub.status!=='active'||!positive(sub.character_limit)||!valid(sub.character_count)||sub.can_extend_character_limit || sub.max_character_limit_extension!==0) throw new Error('Unconfirmed prepaid-only plan')
  return {limit:sub.character_limit,used:sub.character_count,remaining:sub.character_limit-sub.character_count}
}
export async function actorMap(key) {
  const {voices,has_more}=await (await origin(key)('/v2/voices?page_size=100')).json()
  if (has_more) throw new Error('Check ElevenLabs voice pagination')
  const actor=new Map()
  for (const {category,voice_id,name} of voices) {
    if(category==='premade' && safeVoiceId.test(voice_id)) actor.set(name.split(' - ')[0],voice_id)
  }
  return actor
}
export const charge=(spec)=>{
  if(spec.kind==='voice' && langCodes.includes(spec.lang) && typeof spec.say==='string' && spec.say.length>1 && spec.say.length<=300) return spec.say.length
  if(spec.kind==='effect' && spec.duration>=.5 && spec.duration<=30) return Math.max(40,Math.ceil(spec.duration*40))
  if(spec.kind==='music' && spec.duration>=3 && spec.duration<=80) return Math.ceil(spec.duration*50)
  if(spec.kind==='check' && spec.audio?.length && spec.duration>.1 && spec.duration<15 && langCodes.includes(spec.lang)) return Math.max(30,Math.ceil(spec.duration*10))
  throw new Error('Invalid generation parameters')
}
function request(spec,actors) {
  const {kind,actor,say,lang,prompt,duration,source,seed}=spec
  const model_id=models[kind]
  const format='?output_format=mp3_44100_128'
  if(kind==='voice') {
    const voiceId=actors.get(actor)
    if(typeof voiceId!=='string'||!safeVoiceId.test(voiceId)) throw new Error('No premade actor named '+actor)
    return {path:'/v1/text-to-speech/'+voiceId+format, body:JSON.stringify({model_id,text:say,language_code:lang,seed})}
  }
  if(kind==='effect'||kind==='music') {
    if(typeof prompt!=='string'||prompt.length<5||prompt.length>1200) throw new Error('Unsafe prompt length')
    return kind==='effect'
      ?{path:'/v1/sound-generation'+format,body:JSON.stringify({model_id,text:prompt,duration_seconds:duration,loop:false,prompt_influence:.68})}
      :{path:'/v1/music?output_format=mp3_48000_192',body:JSON.stringify({model_id,prompt,music_length_ms:Math.round(duration*1000),force_instrumental:true}),timeout:200_000}
  }
  if(kind!=='check'||!Buffer.isBuffer(spec.audio)||spec.audio.length>1_000_000||!purposeId.test(source)) throw new Error('Unrecognized service request')
  const body=new FormData()
  body.set('model_id',model_id);body.set('language_code',lang)
  body.set('tag_audio_events','false')
  body.set('file',new Blob([spec.audio],{type:'audio/mpeg'}),'cue.mp3')
  return {path:'/v1/speech-to-text',body,timeout:75_000}
}
async function getBytes(response) {
  if (!response.body||Number(response.headers.get('content-length'))>limit) {
    await response.body?.cancel()
    throw new Error('Invalid audio response')
  }
  const reader=response.body.getReader()
  let n=0
  const chunks=[]
  try {
    while (true) {
      const {value,done}=await reader.read()
      if(done) break
      n+=value.byteLength
      if(n>limit){await reader.cancel();throw new Error('Oversized audio response')}
      chunks.push(value)
    }
  } finally {reader.releaseLock()}
  return Buffer.concat(chunks,n)
}
export function signature(spec){
  const {kind,actor,say,prompt,duration,lang,seed,audio,take}=spec
  return digest(JSON.stringify({version:1,kind,model:models[kind],actor,say,prompt,duration,lang,seed,hash:audio&&digest(audio),take}))
}

export class Meter {
  constructor(directory,{key,cap=0,enabled=false}={}){
    this.raw=resolve(directory,'takes')
    this.ledger=resolve(directory,'meter.json')
    this.key=key;this.enabled=enabled
    this.cap=positive(cap)?Math.min(cap,50000):0
    mkdirSync(this.raw,{recursive:true})
    this.book=json(this.ledger,{calls:[],version:1})
    if(this.book.version!==1|| !Array.isArray(this.book.calls) || this.book.calls.some(c=>!positive(c.hold)||!valid(c.debit)||!purposeId.test(c.cue))) throw new Error('Corrupt credit ledger')
    this.hits=0
    this.requests=0
  }
  lock() {
    writeFileSync(this.ledger+'.lock',String(process.pid),{flag:'wx'})
    const current=json(this.ledger,null)
    if(current && JSON.stringify(current)!==JSON.stringify(this.book)){
      this.release()
      throw new Error('Credit ledger changed before lock')
    }
  }
  release(){ unlinkSync(this.ledger+'.lock') }
  report() {
    const calls=this.book.calls
    return {calls:calls.length,requests:this.requests,cacheHits:this.hits,
      reported:calls.filter(c=>c.status==='reported').reduce((n,c)=>n+c.debit,0),
      conservative:calls.reduce((n,c)=>n+c.debit,0),
      uncertain:calls.filter(c=>!['reported','bounded'].includes(c.status)).length}
  }
  async take(spec) {
    const hold=charge(spec)
    if(!purposeId.test(spec.id))throw new Error('Bad cue name')
    const stamp=signature(spec)
    const file=resolve(this.raw,stamp+(spec.kind==='check'?'.txt':'.mp3'))
    const prior=this.book.calls.find(c=>c.stamp===stamp)
    if(prior){
      if (!prior.digest || !existsSync(file)) throw new Error('Missing or unconfirmed take for '+spec.id+'. Inspect the meter before selecting a new take.')
      const data=readFileSync(file)
      if(digest(data)!==prior.digest)throw new Error('Damaged take '+spec.id)
      this.hits++
      return {data,stamp}
    }
    if(!this.enabled||!this.cap||!this.key)throw new Error('No cached take for '+spec.id)
    if(this.book.blocked)throw new Error('Provider charge exceeded its reservation')
    if(this.report().conservative+hold>this.cap)throw new Error('Audio generation cap reached')
    if(!this.quota || this.requests%12===0) {
      this.quota=await subscription(this.key)
      this.book.initial??={...this.quota}
      this.book.initial.remaining=this.book.initial.limit-this.book.initial.used
    }
    if(this.quota.remaining-hold<Math.max(10000,Math.ceil(this.quota.limit*.15)))throw new Error('Protecting remaining subscription credits')
    const space=statfsSync(this.raw)
    if(space.bavail*space.bsize<600_000_000)throw new Error('Low disk space')
    if(spec.kind==='voice'&&!this.actors)this.actors=await actorMap(this.key)
    const {path,body,timeout}=request(spec,this.actors)
    const entry={cue:spec.id,stamp,at:new Date().toISOString(),hold,debit:hold,status:'reserved'}
    this.book.calls.push(entry)
    save(this.ledger,this.book)
    this.requests++
    this.quota.remaining-=hold
    try{
      const res=await origin(this.key)(path,{body,timeout:timeout||50_000})
      const cost=res.headers.get('character-cost')
      if(cost && /^\d+$/.test(cost)&&valid(+cost)) {
        entry.debit=+cost
        entry.status='reported'
        if(entry.debit>hold)this.book.blocked=true
      } else entry.status='bounded'
      let data=await getBytes(res)
      if(spec.kind==='check') {
        const text=JSON.parse(data.toString('utf8'))?.text
        if(typeof text!=='string'||text.length>1000)throw new Error('Invalid transcript')
        data=Buffer.from(text.trim())
      } else if(!res.headers.get('content-type')?.startsWith('audio/')|| data.length<420)throw new Error('Invalid clip')
      entry.digest=digest(data)
      save(file,data)
      save(this.ledger,this.book)
      return {data,stamp}
    } catch(e) {
      if(!entry.digest)entry.status='failed'
      save(this.ledger,this.book)
      throw e
    }
  }
}
