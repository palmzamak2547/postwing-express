/** Assemble just the selected takes for private source storage. No API calls. */
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {crc32,deflateRawSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import {specifications} from './cues.mjs'
import {digest,signature,json,save} from './meter.mjs'

const scratch=resolve(process.env.POSTWING_AUDIO_WORK||fileURLToPath(new URL('../../.postwing/audio/',import.meta.url)))
const file=resolve(scratch,'postwing-masters.zip')
const ledger=json(resolve(scratch,'meter.json'))
const renders=json(resolve(scratch,'renders.json'))
const keep={version:1,calls:[]},selected={},paths=[]
if(existsSync(resolve(scratch,'meter.json.lock')))throw new Error('Finish generation first')
function add(spec){
  const stamp=signature(spec)
  const entry=ledger.calls.find(c=>c.stamp===stamp)
  if(!entry?.digest||!['reported','bounded'].includes(entry.status))throw new Error('Unchecked take '+spec.id)
  const name='takes/'+stamp+(spec.kind==='check'?'.txt':'.mp3')
  if(digest(readFileSync(resolve(scratch,name)))!==entry.digest)throw new Error('Bad hash '+spec.id)
  const {cue,hold,debit,status}=entry
  keep.calls.push({cue,hold,debit,status,stamp,digest:entry.digest})
  paths.push(name)
}
for(const spec of specifications()){
  const cue=renders[spec.id]
  if(!cue||cue.stamp!==signature(spec))throw new Error('Stale cue '+spec.id)
  add(spec)
  selected[spec.id]=cue
  if(spec.kind==='voice'){
    const audio=readFileSync(resolve(scratch,spec.id+'.mp3'))
    add({id:'check.'+spec.id,kind:'check',lang:spec.lang,duration:cue.duration,audio,take:spec.take})
  }
}
if(new Set(paths).size!==paths.length)throw new Error('Unintentional identical takes')
// Deterministic ZIP32, ASCII paths and the DOS epoch. No absolute paths or local account data.
const bodies=[],index=[]
let offset=0
function zip(path,bytes){
  const name=Buffer.from(path)
  const compression=path.endsWith('.mp3')?0:8
  const data=compression?deflateRawSync(bytes):bytes
  const local=Buffer.alloc(30),central=Buffer.alloc(46)
  local.writeUInt32LE(0x04034b50)
  local.writeUInt16LE(20,4)
  local.writeUInt16LE(compression,8)
  local.writeUInt16LE(33,12)
  local.writeUInt32LE(crc32(bytes),14)
  local.writeUInt32LE(data.length,18)
  local.writeUInt32LE(bytes.length,22)
  local.writeUInt16LE(name.length,26)
  central.writeUInt32LE(0x02014b50)
  central.writeUInt16LE(20,4)
  local.copy(central,6,4)
  central.writeUInt32LE(offset,42)
  index.push(central,name)
  bodies.push(local,name,data)
  offset+=local.length+name.length+data.length
}
for(const path of paths)zip(path,readFileSync(resolve(scratch,path)))
zip('meter.json',Buffer.from(JSON.stringify(keep)))
zip('renders.json',Buffer.from(JSON.stringify(selected)))
const trailer=Buffer.alloc(22),directory=Buffer.concat(index)
trailer.writeUInt32LE(0x06054b50)
trailer.writeUInt16LE(index.length/2,8)
trailer.writeUInt16LE(index.length/2,10)
trailer.writeUInt32LE(directory.length,12)
trailer.writeUInt32LE(offset,16)
const bytes=Buffer.concat([...bodies,directory,trailer])
save(file,bytes)
console.log(JSON.stringify({archive:'postwing-masters.zip',sources:paths.length,assets:Object.keys(selected).length,bytes:bytes.length,sha256:digest(bytes)}))
