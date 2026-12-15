import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import {serve} from './local.mjs'
import {init} from './dev-store.mjs'

// Only the local entrypoint switches storage. No client setting can select it.
export async function startPractice({port=0,persist=false}={}){
  if(process.env.VERCEL)throw Error('Local development only')
  for(const key of Object.keys(process.env)){
    if(/^(PW_|POSTWING_|OPENAI_API_KEY|DEEPSEEK_API_KEY|ELEVENLABS_API_KEY)/i.test(key))delete process.env[key]
  }
  if(!Number.isInteger(port)||port<0||port>65535)throw Error('Invalid port')
  init(persist&&port?fileURLToPath(new URL('../.postwing/dev-'+port+'.json',import.meta.url)):null)
  const production=new URL('../server/store.js',import.meta.url).href
  const local=new URL('./dev-store.mjs',import.meta.url).href
  const hook=registerHooks({resolve(specifier,context,next){
    const result=next(specifier,context)
    return result.url===production?{...result,url:local}:result
  }})
  try{
    await import('../api/post.js')
    return await serve({port,api:true})
  }finally{hook.deregister()}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const port=Number(process.env.PORT||4111)
  const app=await startPractice({port,persist:true})
  console.log('POSTWING · Local practice only · no live signing or cloud saves')
  console.log('Play   '+app.url+'\nJudge  '+app.url+'/?judge=1\nPitch  '+app.url+'/?stage=1&lang=th')
}
