import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {Meter,charge,digest,json,models,save,signature} from './meter.mjs'
import {oneShot,mp3,theme} from './render.mjs'
import {specifications} from './cues.mjs'

export const scratch=resolve(process.env.POSTWING_AUDIO_WORK||fileURLToPath(new URL('../../.postwing/audio/',import.meta.url)))
export const out=fileURLToPath(new URL('../../public/audio/',import.meta.url))
const args=process.argv.slice(2)
const selected=args.find(x=>x.startsWith('--only='))?.slice(7)
const takeChecks=!args.includes('--no-check')
const names=selected?.split(',')??[]
const plan=specifications().filter(s=>!selected||names.includes(s.id)||names.includes(s.kind)||
  (s.kind==='voice'&&names.includes(s.name.includes('-')?s.name.split('-')[0]:'crew')))
const order=s=>s.kind==='effect'?0:s.name?.startsWith('forge-')?1:s.name?.startsWith('commander-')?2:s.name?.startsWith('boss-')?3:4
plan.sort((a,b)=>order(a)-order(b))
const meter=new Meter(scratch,{key:process.env.ELEVENLABS_API_KEY,cap:Number(process.env.POSTWING_CREDIT_CAP),enabled:args.includes('--generate')})
const clean=x=>x.normalize('NFC').replace(/[\p{P}\p{S}\s]/gu,'').toLowerCase()
const cues={}
async function render(spec) {
  const {data,stamp}=await meter.take(spec)
  if(spec.kind==='music'){
    const {file,play,cut,meter:analysis,seam}=theme(data,spec,scratch)
    const asset='theme-'+spec.track+'-'+digest(file).slice(0,10)+'.mp3'
    cues[spec.id]={asset,play,cut,analysis,seam,stamp}
    save(resolve(out,asset),file)
    return {id:spec.id,bytes:file.length,cut,dbtp:analysis.dbtp,lufs:analysis.lufs,seam:seam.difference}
  }
  const produced=oneShot(data,spec)
  const rendered=mp3(produced.data,scratch,spec.kind)
  const cue={duration:produced.duration,analysis:produced.meter,stamp}
  if(spec.kind==='voice'&&takeChecks) {
    const verified=await meter.take({id:'check.'+spec.id,source:spec.id,kind:'check',lang:spec.lang,duration:produced.duration,audio:rendered.file,take:spec.take})
    cue.transcript=verified.data.toString('utf8')
    cue.matches=clean(cue.transcript)===clean(spec.line)
  }
  cues[spec.id]=cue
  save(resolve(scratch,spec.id+'.mp3'),rendered.file)
  return {id:spec.id,duration:cue.duration,bytes:rendered.file.length,...(spec.kind==='voice'?{line:spec.line,heard:cue.transcript,matches:cue.matches}:{})}
}
async function main() {
  if(!plan.length)throw new Error('Select at least one valid cue')
  if(args.includes('--estimate')) {
    const estimate=plan.reduce((n,s)=>n+charge(s)+(takeChecks&&s.kind==='voice'?40:0),0)
    console.log(JSON.stringify({count:plan.length,estimate,models,report:meter.report()}))
    return
  }
  meter.lock()
  try {
    const path=resolve(scratch,'renders.json')
    const previous=json(path,{})
    let n=0
    for(const spec of plan) {
      if(args.includes('--fresh') && previous[spec.id]?.stamp===signature(spec))continue
      const done=await render(spec)
      save(path,{...previous,...cues})
      ++n
      if(!args.includes('--quiet')||done.matches===false||n%12===0)console.log(JSON.stringify(done))
    }
  } finally { meter.release();console.log(JSON.stringify(meter.report())) }
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
