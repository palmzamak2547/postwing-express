import {readFileSync,existsSync,writeFileSync,statSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {basename,extname} from 'node:path'
const record='.postwing/archive.json'
const env=process.env
export const gateway='https://postwing-vault.palmzamak2547.workers.dev'
const uploaded=existsSync(record)?JSON.parse(readFileSync(record,'utf8')):{}
export const sha=b=>createHash('sha256').update(b).digest('hex')
const mime={webp:'image/webp',woff2:'font/woff2',png:'image/png',mp3:'audio/mpeg',mp4:'video/mp4',webm:'video/webm',ogg:'audio/ogg',wav:'audio/wav',ico:'image/x-icon'}
export async function put(file,folder='media',title='',readback=false){
  const bytes=readFileSync(file),hash=sha(bytes),format=extname(file).slice(1).toLowerCase()
  const key=folder==='media'?'media/'+hash+'.'+format:'source/'+folder+'/'+(title||basename(file)).toLowerCase()
  if(uploaded[key]===hash&&!readback)return key
  const url=gateway+'/'+key
  let err='unknown'
  for(let retry=0;retry<3;retry++){
    try{
      if(!env.PW_VAULT_WRITE)throw Error('Upload disabled: supply a temporary project write binding')
      const auth={Authorization:'Bearer '+env.PW_VAULT_WRITE}
      const response=await fetch(url,{method:'PUT',headers:{...auth,'Content-Type':mime[format]||'application/octet-stream','X-Content-Sha256':hash},body:bytes,signal:AbortSignal.timeout(45000)})
      if(!response.ok)throw Error('archive '+response.status+' '+(await response.text()).slice(0,90))
      const data=await response.json()
      if(data.digest!==hash||data.size!==bytes.length)throw Error('digest or length mismatch')
      if(readback){
        const check=await fetch(url,{headers:auth,signal:AbortSignal.timeout(35000)})
        if(!check.ok||sha(Buffer.from(await check.arrayBuffer()))!==hash)throw Error('re-download mismatch')
      }
      uploaded[key]=hash
      mkdirSync('.postwing',{recursive:true})
      writeFileSync(record,JSON.stringify(uploaded,null,1))
      return key
    }catch(e){err=e.message;await new Promise(r=>setTimeout(r,500*(retry+1)))}
  }
  throw new Error('R2 '+key+': '+err)
}
if(process.argv[1].endsWith('archive.mjs')&&process.argv[2]){
 const file=process.argv[2]
 const key=await put(file,process.argv[3],process.argv[4],true)
 console.log(key,statSync(file).size)
}

