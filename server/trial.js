// All call arguments, public exhibits and the RPC URL are release constants.
// Callers can ask for a refresh, never submit their own execution plan.
import {cacheGet,cacheSet,reserve} from './store.js'
import {runKUBSimulation} from '../chain/simulate-kub.mjs'
import artifact from '../docs/evidence/kub-dry-run.artifact.json' with {type:'json'}
import exhibits from '../public/data/exhibits.json' with {type:'json'}
import PvP from '../public/data/sample.json' with {type:'json'}
import saved from '../public/data/trial.json' with {type:'json'}

const version='lab.1.'+saved.requestHash.slice(2,26)
const valid=d=>d?.simulated===true&&d.broadcast===false&&d.contractInstalled===false&&
 d.chainId===25925&&d.requestHash===saved.requestHash&&d.calls===saved.calls&&
 d.reverted===saved.reverted&&d.checks?.length===d.calls
const history={source:'archive',summary:saved}
const packet=(summary,source)=>valid(summary)?{source,summary}:history

// Coalesce simultaneous scans on each worker and share the result across workers.
// Limit one network simulation per 90s globally. Archive stays usable offline.
export function buildLab({get=cacheGet,set=cacheSet,take=reserve,simulate=runKUBSimulation,clock=Date.now}={}){
 let until=0,last=null,inflight=null
 async function read(){
   const cached=await get(version)
   if(valid(cached))return packet(cached,'shared')
   if(!await take(version+'.rpc',1,90))return history
   const result=await simulate(artifact,{...exhibits,PvP})
   if(!valid(result))return history
   await set(version,result,90).catch(()=>{})
   return packet(result,'rpc')
 }
 return async function trial(){
   if(last&&clock()<until)return last.source==='archive'?history:packet(last.summary,'shared')
   if(inflight){
     const r=await inflight
     return r.source==='archive'?r:packet(r.summary,'shared')
   }
   inflight=read().catch(()=>history)
   try{
     last=await inflight
     until=clock()+(last.source==='archive'?10000:25000)
     return last
   }finally{inflight=null}
 }
}
export const trial=buildLab()

