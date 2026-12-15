// Personal KUB trial. All contract inputs come from signed records already
// committed by the game server. Only the game's public 32-character ID travels
// from the browser. This endpoint cannot relay a transaction or run arbitrary calls.
import {cacheGet,cacheSet,proof,creatorTrail,reserve} from './store.js'
import {verifyVoucher} from '../chain/server.js'
import {runPersonal} from '../chain/personal.mjs'
import artifact from '../docs/evidence/kub-dry-run.artifact.json' with {type:'json'}

const receiptID=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)
const prefix='receipt.1.'+artifact.initHash.slice(2,18)+'.'
const valid=(s,digest)=>s&&s.chainId===25925&&s.method==='eth_simulateV1'&&s.simulated===true&&
 s.broadcast===false&&s.contractInstalled===false&&s.nonceRejected&&s.repeatRejected&&
 s.digest===digest&&s.reverted===2&&s.calls===s.checks?.length
const failure=()=>{throw Error('proof')}
export function makeReceiptLab({get=cacheGet,set=cacheSet,take=reserve,load=proof,trail=creatorTrail,simulate=runPersonal}={}){
 const pending=new Map()
 async function signed(id){
   if(!receiptID(id))return failure()
   const {data}=await load(id)||{}
   if(!data?.voucher?.anchor||data.pid!==id||!await verifyVoucher(data.voucher))return failure()
   return data
 }
 async function inspect(id){
   const record=await signed(id),v=record.voucher
   const key=prefix+id,cached=await get(key)
   if(valid(cached,v.digest))return {summary:cached,source:'shared'}
   const tokens=[...new Set(v.typedData.message.uses||[])]
   if(tokens.length>6)return failure()
   if(!await take(prefix+'public',20,60))throw Error('rate')
   const sources=await Promise.all(tokens.map(async token=>{
     const id=(await trail(token)).source
     const src=await signed(id)
     if(src.voucher.tokenId!==token||src.voucher.kind!=='mint')return failure()
     return src
   }))
   const summary=await simulate(artifact,record,sources)
   if(!valid(summary,v.digest))return failure()
   await set(key,summary,180).catch(()=>{})
   return {source:'rpc',summary}
 }
 return async id=>{
   if(!receiptID(id))return failure()
   if(pending.has(id))return {...await pending.get(id),source:'shared'}
   const promise=inspect(id)
   pending.set(id,promise)
   try{return await promise}finally{pending.delete(id)}
 }
}
export const simulateReceipt=makeReceiptLab()

