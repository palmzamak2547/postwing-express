import {createServer} from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../public/',import.meta.url))
const content={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp','.png':'image/png','.mp3':'audio/mpeg','.webmanifest':'application/manifest+json','.txt':'text/plain'}
export function serve({port=0,api=false}={}){
 const server=createServer(async(req,res)=>{
 try{
   const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   if(api&&name==='/api/post'){const mod=await import('../api/post.js');return await mod.default(req,res)}
   if(/^\/evidence\/express-(sol-)?2026-12-15\.json$/.test(name)){
     const bytes=await readFile(fileURLToPath(new URL('../docs'+name,import.meta.url)))
     res.writeHead(200,{'Content-Type':'application/json','Content-Length':bytes.length})
     res.end(bytes);return
   }
   if(/^\/submission\/(cover|[123])\.jpg$/.test(name)||name==='/express.png'){
     const isQR=name==='/express.png'
     const bytes=await readFile(fileURLToPath(new URL('../pitch/'+(isQR?'POSTWING-Express.png':name.slice(1)),import.meta.url)))
     res.writeHead(200,{'Content-Type':isQR?'image/png':'image/jpeg','Content-Length':bytes.length})
     res.end(bytes);return
   }
   if(name==='/deck-demo.mp4'||name==='/trailer.mp4'||name==='/express.mp4'||name==='/flight.mp4'){
     const file=fileURLToPath(new URL(name==='/deck-demo.mp4'?'../pitch/deck-demo.mp4':name==='/flight.mp4'?'../pitch/POSTWING-First-Flight-720.mp4':name==='/express.mp4'?'../pitch/POSTWING-Express.mp4':'../pitch/POSTWING.mp4',import.meta.url))
     const {size}=await stat(file),range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
     const start=range?Number(range[1]):0,end=range&&range[2]?Math.min(size-1,Number(range[2])):size-1
     if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
     res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,...range?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{}})
     if(req.method==='HEAD'){res.end();return}
     const stream=(await import('node:fs')).createReadStream(file,{start,end})
     stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res)
     return
   }
   const f=resolve(root,'.'+(name==='/'?'/index.html':name))
   if(!f.startsWith(root)||!content[extname(f)]||!(await stat(f)).isFile())throw Error()
   const bytes=await readFile(f)
   res.writeHead(200,{'Content-Type':content[extname(f)],'Content-Length':bytes.length,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
   res.end(bytes)
 }catch{res.writeHead(404);res.end()}
 })
 return new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',()=>ok({url:'http://127.0.0.1:'+server.address().port,close:()=>{server.closeAllConnections();server.close()}})))
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const app=await serve({port:Number(process.env.PORT||4111),api:true});console.log(app.url)}

