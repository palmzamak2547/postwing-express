// Cloudflare Worker. Read-only unless deployed with a temporary WRITE_KEY binding.
const media=/^media\/[a-f0-9]{64}\.(webp|png|woff2|mp3|webm|ico|ogg|mp4)$/
const source=/^source\/[a-z0-9_][a-z0-9_.-]{0,79}\/[a-z0-9_][a-z0-9_.-]{0,160}$/
async function authenticated(req,env){
  if(!env.WRITE_KEY)return false
  const auth=req.headers.get('Authorization')||''
  if(!auth.startsWith('Bearer ')||auth.length!==71)return false
  const buf=new TextEncoder()
  const digest=async x=>crypto.subtle.digest('SHA-256',buf.encode(x))
  return crypto.subtle.timingSafeEqual(await digest(auth.slice(7)),await digest(env.WRITE_KEY))
}
const denied=()=>new Response('No route',{status:404,headers:{'Cache-Control':'no-store'}})
export default {
  async fetch(req,env){
    const key=new URL(req.url).pathname.slice(1)
    const isMedia=media.test(key)
    if(!isMedia&&!source.test(key))return denied()
    if(req.method==='PUT'){
      if(!await authenticated(req,env))return denied()
      const length=Number(req.headers.get('content-length'))
      const digest=req.headers.get('X-Content-Sha256')
      if(!/^[0-9a-f]{64}$/.test(digest)||!(length>0&&length<60*1024*1024)||(isMedia&&key.slice(6,70)!==digest))return new Response('Invalid length or digest',{status:400})
      const found=await env.ARCHIVE.head(key)
      if(found){
        if(found.customMetadata?.digest!==digest)return new Response('Immutable key',{status:409})
        return Response.json({size:found.size,digest,exists:true})
      }
      const object=await env.ARCHIVE.put(key,req.body,{sha256:digest,onlyIf:{etagDoesNotMatch:'*'},customMetadata:{digest},httpMetadata:{contentType:req.headers.get('Content-Type')||'application/octet-stream'}})
      if(!object)return new Response('Conflict',{status:409})
      return Response.json({size:object.size,digest,exists:false},{status:201})
    }
    if(!['GET','HEAD'].includes(req.method)||(!isMedia&&!await authenticated(req,env)))return denied()
    const object=await (req.method==='HEAD'?env.ARCHIVE.head(key):env.ARCHIVE.get(key))
    if(!object)return denied()
    const headers=new Headers({'X-Content-Type-Options':'nosniff','Content-Length':String(object.size),'X-Content-Sha256':object.customMetadata?.digest||'','Cache-Control':isMedia?'public,max-age=31536000,immutable':'no-store','ETag':object.httpEtag})
    object.writeHttpMetadata(headers)
    return new Response(object.body||null,{headers})
  }
}
