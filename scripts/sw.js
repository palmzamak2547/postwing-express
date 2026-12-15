// Generated VERSION and FILES precede this program. Only public, versioned game
// assets enter a cache. Private POSTs are always network-only.
const name='pw-flight-'+VERSION
const installSet=FILES.filter(k=>!/\.(?:webp|png|mp3)$/.test(k)||['/art/cover-s.webp','/art/sky-s.webp','/art/favicon.png','/art/isle0.webp','/art/dispatch.webp','/art/icon-192.png'].includes(k))
async function fill(files,concurrency=3){
 const cache=await caches.open(name)
 const remaining=files.slice()
 let count=0
 async function next(){
   while(remaining.length){
     const url=remaining.shift()
     if(await cache.match(url))continue
     try{
      const req=new Request(url,{cache:'reload'})
      const res=await fetch(req)
      if(!res.ok||res.redirected)throw Error()
      await cache.put(url,res);count++
     }catch{if(installSet.includes(url))throw Error('cache core')}
   }
 }
 await Promise.all(Array.from({length:concurrency},next))
 return count
}
self.addEventListener('install',event=>event.waitUntil(fill(installSet)))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('pw-flight-')&&k!==name).map(k=>caches.delete(k)))
 await self.clients.claim()
})()))
let task
self.addEventListener('message',event=>{
 if(event.data==='activate')event.waitUntil(self.skipWaiting())
 if(event.data==='cache-all'||event.data==='cache-count')event.waitUntil((async()=>{
   if(event.data==='cache-all')await (task??=fill(FILES,3).finally(()=>{task=null}))
   const cache=await caches.open(name),keys=await cache.keys()
   const paths=new Set(keys.map(k=>new URL(k.url).pathname))
   event.source?.postMessage({type:'stored',version:VERSION,total:FILES.length,have:FILES.filter(k=>paths.has(k)).length})
 })())
})
self.addEventListener('fetch',event=>{
 const r=event.request,url=new URL(r.url)
 if(url.origin!==location.origin)return
 // After relaunch some browsers report "online" even without a route to
 // the Internet. Preserve a failed transport as a typed failure, never a
 // successful action. No account response or upload enters Cache Storage.
 if(r.method==='POST'&&url.pathname==='/api/post'){
   event.respondWith(fetch(r).catch(()=>new Response('{"error":"offline"}',{headers:{
      'Content-Type':'application/json','Cache-Control':'private, no-store','X-Postwing-Offline':'1'
   }})))
   return
 }
 if(r.method!=='GET')return
 const p=url.pathname==='/'?'/index.html':url.pathname
 if(!FILES.includes(p))return
 event.respondWith((async()=>{
   const cache=await caches.open(name)
   const saved=await cache.match(p)
   if(saved){
     const range=r.headers.get('Range')
     if(range&&p.endsWith('.mp3')){
       const m=/^bytes=(\d+)-(\d*)$/.exec(range)
       const bytes=await saved.arrayBuffer()
       if(m){
         const start=Number(m[1]),last=Math.min(bytes.byteLength-1,m[2]?Number(m[2]):Infinity)
         if(start>last)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+bytes.byteLength}})
         return new Response(bytes.slice(start,last+1),{status:206,headers:{'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(last-start+1),'Content-Range':'bytes '+start+'-'+last+'/'+bytes.byteLength}})
       }
     }
     return saved
   }
   const res=await fetch(r)
   if(res.ok&&res.status===200&&!res.redirected)await cache.put(p,res.clone()).catch(()=>{})
   return res
 })())
})

