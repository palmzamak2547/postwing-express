import {createHmac} from 'node:crypto'
import {loadPlayer,recentDiscoveries,reserve} from './store.js'
import {isMergeId} from '../public/js/merge.js'

const family=/^family\.v1\.(0x[0-9a-f]{64})\.([1-5])$/
// Recipe hashes cover a small set of species pairs. A plain hash or its
// prefix would let a spectator enumerate them without ever opening a letter.
const alias=(scope,value)=>createHmac('sha256',process.env.PW_SESSION)
 .update('discovery.v1.'+scope+'|'+value).digest('hex').slice(0,10).toUpperCase()

export async function discoveryRequest(body,player,net){
 if(!player)throw Error('guest')
 if(body.op!=='discoveries'||Object.keys(body).length!==1)throw Error('input')
 if(!await reserve('discoveries.'+player,30,60))throw Error('rate')
 if(!await reserve('discoveries.net.'+net,1200,60))throw Error('rate')
 const [profile,rows]=await Promise.all([loadPlayer(player),recentDiscoveries()])
 const p=profile?.state
 if(!p||p.demo)throw Error('guest')
 if(!Array.isArray(rows))throw Error('proof')
 // Only the reader's own saved hybrid can link back to a private portrait.
 const owned=new Map()
 for(const [id,r] of Object.entries(p.merges||{})){
   if(isMergeId(id)&&p.units?.[id]&&p.forged?.[id])owned.set('family.v1.'+r.recipe+'.'+r.variant,id)
 }
 const discoveries=rows.slice(0,100).map(row=>{
   const key=typeof row?.id==='string'&&family.exec(row.id),first=row?.data?.discoverer
   if(!key||typeof first!=='string'||!/^0x[0-9a-f]{64}$/.test(first))throw Error('proof')
   const item={pair:alias('pair',key[1]),variant:Number(key[2]),player:alias('player',first)}
   if(owned.has(row.id))item.match=owned.get(row.id)
   return item
 })
 return {discoveries}
}
