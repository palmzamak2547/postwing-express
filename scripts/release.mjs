// One in-memory compilation. A minimal allowlist keeps server-only sources,
// test material, environment files and source artwork out of the release.
import {build} from 'esbuild'
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {relative} from 'node:path'
const client={}
const opts={bundle:true,write:false,charset:'utf8',minify:true,format:'esm',legalComments:'none'}
const bundle=await build({...opts,entryPoints:['public/js/main.js','public/js/rethink.js'],target:'es2021',outdir:'public/js',splitting:true,metafile:true,chunkNames:'part-[hash]'})
for(const f of bundle.outputFiles)client[relative('public',f.path).replaceAll('\\','/')]=f.text
for(const f of readdirSync('public',{recursive:true}).map(k=>k.replaceAll('\\','/')).filter(k=>/\.(html|svg|css|webmanifest|json|txt)$/.test(k)))client[f]=readFileSync('public/'+f,'utf8')
// Only the two published event files. Never mirror a directory of saved runs.
for(const file of ['express-2026-12-15.json','express-sol-2026-12-15.json']){
 const path='evidence/'+file
 client[path]=readFileSync('docs/'+path,'utf8')
}
// Worker URLs are resolved by the browser, independently of dynamic imports.
for(const [file,source] of Object.entries(client)){
 if(!file.endsWith('.js'))continue
 for(const ref of source.matchAll(/new Worker\(new URL\(["'](\.\/[^"']+)["'],import\.meta\.url\)/g)){
   const path=new URL(ref[1],'https://play.invalid/'+file).pathname.slice(1)
   if(!client[path])throw Error('missing worker '+path)
 }
}
for(const page of ['watch','book','team','kub','arrival','wallet-locale','event-score','stamp-view','receipt-card','qr','business'])client[page+'.js']=readFileSync('public/'+page+'.js','utf8')
for(const thumb of ['workshop','postcard','crew1-small','deck-battle','deck-market']){
 const file='art/'+thumb+'.webp'
 client[file]=readFileSync('public/'+file).toString('base64')
}
// Avoid a blocking stylesheet and a second round trip for QR and score on stage.
const pitch=await build({...opts,entryPoints:['public/pitch.js'],external:['./pitch-race.js'],platform:'browser',target:'es2021'})
client['pitch.js']=pitch.outputFiles[0].text
const style='<link rel="stylesheet" href="/venue.css">'
const css=client['venue.css'].replaceAll('@font-face{','@font-face{font-display:swap;')
if(!client['pitch.html'].includes(style)||/<\/style/i.test(css))throw Error('pitch stylesheet')
client['pitch.html']=client['pitch.html'].replace(style,()=>'<style>'+css+'</style>')
// Keep the timing experiment independent of the game entry point. Load it only on demand.
const experiment=await build({...opts,entryPoints:['public/pitch-race.js'],platform:'browser',target:'es2021'})
client['pitch-race.js']=experiment.outputFiles[0].text
const relayId=process.env.PUBLIC_REOWN_PROJECT_ID
if(relayId){
 if(!/^[a-f0-9]{32}$/.test(relayId))throw Error('Invalid Reown public project ID')
 const relay=await build({...opts,entryPoints:['scripts/kub-relay.js'],target:'es2021',platform:'browser'})
 client['kub-relay.js']=relay.outputFiles[0].text
 client['kub.html']=client['kub.html'].replace('data-relay=""','data-relay="'+relayId+'"')
}
if(!client['js/rethink.js'])throw Error('practice worker entry required')
// Preload transitive title/game imports alongside the critical art on a cold network.
const graph=bundle.metafile.outputs,initial=new Set(),title=new Set()
for(const [file,info] of Object.entries(graph)){
 if(!['public/js/main.js','public/js/game.js'].includes(info.entryPoint))continue
 if(info.entryPoint.endsWith('game.js'))initial.add(file)
 for(const dep of info.imports)if(dep.kind==='import-statement')(info.entryPoint.endsWith('main.js')?title:initial).add(dep.path)
}
for(const k of title)initial.delete(k)
const links=(files,priority)=>Array.from(files,k=>'<link rel="modulepreload" fetchpriority="'+priority+'" href="/'+k.replace(/^public\//,'')+'">').join('\n')
client['index.html']=client['index.html']
 .replace('href="/js/main.js">','fetchpriority="high" href="/js/main.js">\n'+links(title,'high'))
 .replace('</head>',links(initial,'auto')+'\n</head>')
const server=await build({...opts,entryPoints:['api/post.js'],platform:'node',target:'node24',packages:'external'})
const api=server.outputFiles[0].contents
const entries={
 'client.gz':gzipSync(JSON.stringify(client),{level:9}),
 'api/post.js':api,
 ...Object.fromEntries(['vercel.json','package.json','package-lock.json','media.json','scripts/build.mjs','scripts/sw.js'].map(k=>[k,readFileSync(k)]))
}
execFileSync(process.execPath,['scripts/build.mjs','--check-client'],{input:entries['client.gz']})
const manifest=JSON.parse(entries['package.json'])
const lock=JSON.parse(entries['package-lock.json'])
delete manifest.devDependencies
delete lock.packages[''].devDependencies
for(const [name,info] of Object.entries(lock.packages))if(info.dev===true)delete lock.packages[name]
entries['package.json']=Buffer.from(JSON.stringify(manifest))
entries['package-lock.json']=Buffer.from(JSON.stringify(lock))
const rows=[]
for(const [file,bytes] of Object.entries(entries)){
 const b=Buffer.from(bytes)
 const sha=createHash('sha1').update(b).digest('hex')
 for(const [key,v] of Object.entries(process.env))if(/^PW_|^OPENAI_API_KEY|^DEEPSEEK_API_KEY|^POSTWING_/.test(key)&&v?.length>14&&(b.includes(v)||JSON.stringify(client).includes(v)))throw Error('private data in '+file)
 rows.push({file,size:b.length,sha,data:b.toString('base64')})
}
mkdirSync('.postwing',{recursive:true})
writeFileSync('.postwing/build.json',JSON.stringify(rows))
console.log(rows.map(({file,size})=>[file,size]),Object.keys(client))
