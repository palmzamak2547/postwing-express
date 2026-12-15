// A stamp's existence is permanent. Its owner can change, so never cache
// ownership here or trust the old list of ids in localStorage.
const valid=id=>typeof id==='string'&&/^0x[0-9a-f]{64}$/.test(id)

export function createSealReader(read){
 const states=new Map(),pending=new Map(),queue=[]
 const sealState=id=>valid(id)?states.get(id)||'unknown':'error'
 const isSealed=id=>sealState(id)==='minted'
 async function next(){
   const job=queue.shift()
   if(!job)return
   const {id,done}=job
   try{
     const {stamp}=await read(id)
     states.set(id,stamp===null?'missing':stamp?.id===id?'minted':'error')
   }catch{states.set(id,'error')}
   pending.delete(id)
   done(isSealed(id))
   void next()
 }
 function check(id){
   if(pending.has(id))return pending.get(id)
   states.set(id,'checking')
   const result=new Promise(done=>queue.push({id,done}))
   pending.set(id,result)
   // Limit simultaneous RPC reads, never the number of couriers reviewed.
   if(pending.size<=3)void next()
   return result
 }
 async function checkSeals(children,updated){
   const ids=[...new Set(children)].filter(id=>valid(id)&&!isSealed(id))
   const results=await Promise.all(ids.map(async id=>{
     const found=await check(id)
     updated?.(id)
     return found
   }))
   return results.some(Boolean)
 }
 return {sealState,isSealed,checkSeals}
}

export const {sealState,isSealed,checkSeals}=createSealReader(async id=>{
 const {request}=await import('./net.js')
 return request({op:'stamp',action:'view',id})
})
