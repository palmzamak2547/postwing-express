import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {bank} from '../../public/audio/bank.js'
import {sound} from '../../public/js/audio.js'
import {charge,digest,json} from './meter.mjs'
import {specifications} from './cues.mjs'
import {decode,signalMetrics,rate} from './render.mjs'

const root=fileURLToPath(new URL('../../public/',import.meta.url))
const audio=resolve(root,'audio')
const full=process.argv.includes('--full')
const evidence=json(fileURLToPath(new URL('./verification.json',import.meta.url)))
const names=readFileSync(resolve(root,'data/crew.tsv'),'utf8').trim().split(/\r?\n/).slice(1).map(row=>row.split('\t')[1])
const clips=specifications()
assert.equal(names.length,72)
assert.equal(new Set(clips.map(c=>c.id)).size,clips.length)
assert.equal(clips.length,Object.keys(evidence.items).length)
const captures=clips.filter(c=>c.kind==='voice')
assert.equal(captures.length,286)
assert.equal(clips.filter(c=>c.kind==='music').length,15)
assert.equal(clips.filter(c=>c.kind==='effect').length,24)
assert.equal(Object.keys(bank.captions).length,143)
const ink=['lute','flute','drum','khaen','ranat','chime','lotus','tea','silk','parasol','lantern','boat',
  'hornbill','redpanda','elephant','whale','dog','pangolin','buffalo','monkey','betta','crocodile','owl','turtle']
for(const lang of ['th','en']){
  const existing=new Set(captures.filter(s=>s.lang===lang&&!s.name.startsWith('forge-ink-')).map(s=>s.line))
  for(const [i,theme] of ink.entries()){
    const name='forge-ink-'+theme,id=lang+'.'+name
    const line=sound.line(name,lang)
    const item=evidence.items[id]
    assert(line.length>4&&!existing.has(line),id)
    existing.add(line)
    assert(item.duration>=1.5&&item.duration<3.5,id)
    assert(item.asset.startsWith(lang+'-forge-'+(4+Math.floor(i/6))+'-'),id)
    assert.equal(Object.keys(bank.audio[item.asset].map).length,6)
    assert(bank.audio[item.asset].map[id],id)
  }
}
for(const name of [...names,...Array.from({length:18},(_,i)=>'boss-'+i)]){
  for(const lang of ['th','en'])assert(sound.line(name,lang).length>4,name+' '+lang)
}
for(const role of ['guard','runner','medic','area','ace','trick']){
  const variants=new Set()
  for(let variant=0;variant<12;++variant){
    const id=sound.forged(role,variant)
    assert(id.startsWith('forge-'+role))
    variants.add(id)
    for(const lang of ['th','en'])assert(sound.line(id,lang).length>4)
  }
  assert.equal(variants.size,4)
}
for(const spec of clips){
  assert(Number.isFinite(charge(spec)))
  const item=evidence.items[spec.id]
  assert(item,spec.id)
  assert(!spec.lang||sound.line(spec.name,spec.lang)===spec.line,spec.id)
  if(spec.kind==='voice'){
    assert.equal(item.script,spec.line,spec.id)
    assert.equal(typeof item.match,'boolean',spec.id)
    assert(spec.lang==='th'?/[ก-๙]/.test(spec.line):!/[ก-๙]/.test(spec.line))
  }
}
assert.deepEqual(readdirSync(audio).sort(),['bank.js',...Object.keys(evidence.files)].sort())
assert.equal(new Set(Object.values(evidence.files).map(r=>r.sha256)).size,Object.keys(evidence.files).length)
const spans=new Set()
let minRms=1,peak=0,bytes=0,maxSplice=0
for(const [file,metadata] of Object.entries(evidence.files)){
  const path=resolve(audio,file)
  const raw=readFileSync(path)
  bytes+=raw.length
  assert.equal(metadata.bytes,raw.length)
  assert.equal(metadata.sha256,digest(raw))
  assert(file.endsWith('-'+metadata.sha256.slice(0,10)+'.mp3'),file)
  assert(metadata.dbtp<0&&metadata.lufs>-25&&metadata.lufs<-14,file)
  const music=metadata.kind==='music'
  const pcm=full?decode(path,music?2:1):null
  if(full)assert(Math.abs(pcm.length/rate/(music?2:1)-metadata.duration)<.0011)
  if(music){
    const track=Object.keys(bank.tracks).find(id=>bank.tracks[id][0]===file)
    const [,at,duration]=bank.tracks[track]
    const id='music.'+track
    assert.equal(evidence.items[id].asset,file)
    assert(at>.06&&duration>24&&at+duration<metadata.duration-.06)
    assert(evidence.items[id].spliceError<.008)
    maxSplice=Math.max(maxSplice,evidence.items[id].spliceError)
    spans.add(id)
    if(full){
      const signal=signalMetrics(pcm)
      minRms=Math.min(signal.rms,minRms)
      peak=Math.max(peak,signal.peak)
    }
  }else{
    const bundle=bank.audio[file]
    let end=0
    for(const [id,[at,duration]] of Object.entries(bundle.map)){
      assert(!spans.has(id))
      assert.equal(evidence.items[id].asset,file)
      assert(at>end+.025&&at+duration<=bundle.duration&&duration>.07,id)
      spans.add(id)
      end=at+duration
      if(full){
        const signal=signalMetrics(pcm.subarray(Math.round(at*rate),Math.round(end*rate)))
        minRms=Math.min(signal.rms,minRms)
        peak=Math.max(peak,signal.peak)
      }
    }
  }
}
assert.equal(spans.size,clips.length)
assert(peak<=1&&minRms>.003)
const matched=captures.filter(c=>evidence.items[c.id].match).length
const review=captures.filter(c=>!evidence.items[c.id].match).map(c=>c.id)
console.log(JSON.stringify({files:Object.keys(evidence.files).length,bytes,cues:spans.size,voices:captures.length,matched,review,maxSplice,...(full?{minRms,peak}:{})}))
