import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs'
import {dirname} from 'node:path'
import {gunzipSync} from 'node:zlib'
const md=b=>createHash('sha256').update(b).digest('hex')
const remote=existsSync('client.gz')
// Run the production path checks during packaging too, without writing to public/.
const validateOnly=process.argv[2]==='--check-client'
if(remote||validateOnly){
  const files=JSON.parse(gunzipSync(readFileSync(validateOnly?0:'client.gz')).toString('utf8'))
  for(const [key,value] of Object.entries(files)){
   const card=/^art\/(workshop|postcard|crew1-small|deck-battle|deck-market)\.webp$/.test(key)
   if(!card&&key!=='project.schema.json'&&!/^[a-zA-Z0-9_/-]+\.(html|css|js|svg|webmanifest|json|txt)$/.test(key))throw Error('file '+key)
   if(validateOnly)continue
   const path='public/'+key
   mkdirSync(dirname(path),{recursive:true})
   writeFileSync(path,value,card?'base64':'utf8')
  }
}
if(validateOnly)process.exit(0)
const map=JSON.parse(readFileSync('media.json','utf8'))
// Only the streamed trailer is pulled for publishing. The high resolution master
// stays in pitch/ and neither video is part of the offline game's asset list.
if(remote)map['trailer.mp4']='media/269fbab63dc60b78c81bd1c9e0d339d03d1d3d32a9e3b7fb71edc00ebcb5b7e4.mp4'
// Fixed public showcase files live in pitch/. Fail closed on any changed bytes.
// Copy to the hosted bundle only. Downloads stay out of the offline game cache.
const showcase=[
 ['deck-demo.mp4','deck-demo.mp4','822a040234e40d99f1f105afbb56c4c6ebd525502dd5bf0ccedc1ed36c433f85'],
 [
  "flight.mp4",
  "POSTWING-First-Flight-720.mp4",
  "e7e0d9117b589a95bcef6921ebf937255d38ad28eb5cb081500cd093e0e71054"
 ],
 [
  "submission/cover.jpg",
  "submission/cover.jpg",
  "e3aafb015c73ee416e31bb8b638e78a96dae68b00072ffc30186907bfcc6825f"
 ],
 [
  "submission/1.jpg",
  "submission/1.jpg",
  "705a6990eac66fcd8e7fcc1ca30bf2789cefae86e84ff26fa914d1dbe0080221"
 ],
 [
  "submission/2.jpg",
  "submission/2.jpg",
  "abfb38fdbfe1fff9bda7cef39a3bfa8b04be17764c209c27b60b8d24deb27aaa"
 ],
 [
  "submission/3.jpg",
  "submission/3.jpg",
  "d0cbc20998f35b6aea512d99eb965fc3991e78b8d202cbf438cd3a1ff4dd816e"
 ],
 [
  "express.mp4",
  "POSTWING-Express.mp4",
  "f8a962a59143947e40191a81ff0fe5de0c0fd395a94a8d85df4321628c20d253"
 ],
 [
  "express.png",
  "POSTWING-Express.png",
  "d67a417c885e6f10992486028c8b6d8df8a48ceef5577d7eef3aec873bcb1089"
 ]
]
if(remote){
 await Promise.all(showcase.map(async([key,file,digest])=>{
  const path='public/'+key
  mkdirSync(dirname(path),{recursive:true})
  for(let i=0;i<3;i++){
   try{
    const r=await fetch('https://raw.githubusercontent.com/palmzamak2547/postwing-express/main/pitch/'+file,{signal:AbortSignal.timeout(28000)})
    if(!r.ok)throw Error(file+' '+r.status)
    const bytes=Buffer.from(await r.arrayBuffer())
    if(md(bytes)!==digest)throw Error(file+' checksum')
    writeFileSync(path,bytes);return
   }catch(e){if(i===2)throw e}
  }
 }))
}else{
 for(const [,file,digest] of showcase)if(md(readFileSync('pitch/'+file))!==digest)throw Error('pitch/'+file+' checksum')
}
const jobs=Object.entries(map)
async function validate(){
 while(jobs.length){
  const [key,cdn]=jobs.shift()
  if(!/^[a-z0-9_/-]+\.(webp|woff2|png|mp3|mp4)$/i.test(key)||!/^media\/[a-f0-9]{64}\.[a-z0-9]+$/.test(cdn))throw Error('Unexpected media path '+key)
  const path='public/'+key
  if(!existsSync(path)&&remote){
   mkdirSync(dirname(path),{recursive:true})
   for(let a=0;a<4;a++){
    try{
     const r=await fetch('https://postwing-vault.palmzamak2547.workers.dev/'+cdn,{signal:AbortSignal.timeout(22000)})
     if(!r.ok)throw Error(String(r.status))
     const b=Buffer.from(await r.arrayBuffer())
     if(md(b)!==cdn.slice(6,70))throw Error('checksum')
     writeFileSync(path,b);break
    }catch(e){if(a===3)throw Error(key+': '+e.message)}
   }
  }
  if(md(readFileSync(path))!==cdn.slice(6,70))throw Error('Unexpected contents of '+key)
 }
}
await Promise.all(Array.from({length:8},validate))
const files=readdirSync('public',{recursive:true}).map(k=>k.replaceAll('\\','/')).filter(k=>/\.(js|css|html|svg|webmanifest|woff2|png|mp3|webp|json)$/.test(k)&&k!=='sw.js'&&k!=='express.png'&&k!=='watch.html'&&k!=='watch.js').sort()
// Never cache pairing code or the signing page in the offline game.
const cached=files.filter(f=>!f.startsWith('art/deck-')&&!f.startsWith('evidence/')&&!/^(project(\.schema)?|verification)\.json$/.test(f)&&!/^(?:kub(?:-relay)?|stamp-view)\.(js|html|css)$/.test(f))
const exists=key=>files.includes(key)
for(const item of ['js/main.js','index.html','art/wordmark.svg','app.webmanifest','art/sky.webp','art/port.webp','art/summon.webp','art/forge.webp','art/dispatch.webp',...Array.from({length:12},(_,i)=>'art/isle'+i+'.webp'),...Array.from({length:8},(_,i)=>'art/crew'+i+'.webp')])if(!exists(item))throw Error('Missing '+item)
const html=readFileSync('public/index.html','utf8')
for(const ref of html.matchAll(/(?:href|src|srcset|content)="\/([^"?#]+)"/g))if(!exists(ref[1]))throw Error('Missing '+ref[1])
const sw=readFileSync('scripts/sw.js','utf8')
const checksum=md(files.map(k=>k+':'+md(readFileSync('public/'+k))).join('\n')+sw).slice(0,18)
writeFileSync('public/sw.js','const VERSION="'+checksum+'",FILES='+JSON.stringify(cached.map(k=>'/'+k))+'\n'+sw)
console.log('POSTWING',remote?'production':'local',checksum,files.length,'paths,',Object.keys(map).length,'verified media')
