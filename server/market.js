import {loadPlayer,recentMarket,reserve} from './store.js'
import {stampQuery} from './stamp-api.js'
import {ownsUnit} from '../public/js/roster.js'
import {isMergeId} from '../public/js/merge.js'

// Listing, wallet and removal are committed with the seller's player revision.
// No secondary cache write, payment, NFT approval or transfer takes place.
const CAP=120,MINE=8
export const MAX_PRICE=100_000_000 // hundredths of a KUB
const address=v=>typeof v==='string'&&/^0x[0-9a-fA-F]{40}$/.test(v)&&!/^0x0{40}$/.test(v)
const validChild=v=>typeof v==='string'&&/^0x[0-9a-f]{64}$/.test(v)&&!/^0x0{64}$/.test(v)
const sellable=(p,id)=>typeof id==='string'&&isMergeId(id)&&ownsUnit(p,id)&&
 !!p.merges?.[id]?.recipe&&validChild(p.merges[id].child)
const priceOK=n=>Number.isSafeInteger(n)&&n>=1&&n<=MAX_PRICE

export function saveWallet(p,cmd){
 if(p.demo)throw Error('guest')
 const {address:value}=cmd
 if(Object.keys(cmd).length!==2||value!==null&&!address(value))throw Error('input')
 const next=value?.toLowerCase()
 // Never relabel old offers with a new, unchecked wallet.
 if(next!==p.wallet)delete p.market
 if(next)p.wallet=next
 else delete p.wallet
 return {info:{wallet:p.wallet||null}}
}

async function readStamp(child){
 try{return (await stampQuery({op:'stamp',action:'view',id:child})).stamp}
 catch(e){throw Error(e.message==='proof'?'proof':'offline')}
}
// The linked address alone proves nothing. Only the account that made this
// exact child may list, and the original mint recipient must still hold it.
async function checkStamp(child,wallet,read){
 if(!address(wallet))throw Error('account')
 const stamp=await read(child)
 if(!stamp)throw Error('stamp')
 if(stamp.id!==child||!address(stamp.owner)||!address(stamp.recipient)||
    !Number.isSafeInteger(stamp.block)||stamp.block<1)throw Error('proof')
 if(stamp.owner.toLowerCase()!==wallet||stamp.recipient.toLowerCase()!==wallet)throw Error('account')
 return {owner:stamp.owner,block:stamp.block}
}
export async function listCourier(p,cmd,read=readStamp){
 if(p.demo)throw Error('guest')
 const sell=cmd.type==='list'
 if(!sell&&cmd.type!=='unlist'||Object.keys(cmd).length!==(sell?3:2)||!sellable(p,cmd.id))throw Error('unit')
 const offers=p.market||{}
 if(sell){
   if(!priceOK(cmd.price))throw Error('input')
   if(!offers[cmd.id]&&Object.keys(offers).length>=MINE)throw Error('limit')
   await checkStamp(p.merges[cmd.id].child,p.wallet,read)
   offers[cmd.id]={price:cmd.price,at:Math.floor(Date.now()/1000),wallet:p.wallet}
 }else{
   if(!offers[cmd.id])throw Error('unit')
   delete offers[cmd.id]
 }
 const listed=Object.keys(offers).length
 if(listed)p.market=offers
 else delete p.market
 return {info:{listed}}
}

// The same public projection as db/market.sql. Keep the unit allowlist small:
// no genes, parent records, discoverer hashes, recovery or private save data.
export function savedOffers(seller,p){
 if(!p||p.demo||!address(p.wallet))return []
 return Object.entries(p.market||{}).flatMap(([id,{price,at,wallet}])=>{
   if(wallet!==p.wallet||!sellable(p,id)||!priceOK(price))return []
   const {variant,share,child}=p.merges[id]
   const {kind,role,color,hue,accent,hat,name}=p.forged[id]
   return [{seller,id,price,at,wallet,child,variant,share,
     unit:{id,kind,role,color,hue,accent,hat,name:{th:name.th,en:name.en}}}]
 })
}

export async function marketRequest(body,player,net,read=readStamp){
 const {child,seller}=body
 const detail=Object.hasOwn(body,'child')
 if(body.op!=='market'||Object.keys(body).some(k=>!['op','child','seller'].includes(k))||
    detail&&!validChild(child)||Object.hasOwn(body,'seller')&&
    (!detail||typeof seller!=='string'||!/^[A-Z2-9]{10}$/.test(seller)))throw Error('input')
 if(!await reserve('market.net.'+net,600,60))throw Error('rate')
 if(!detail){
   const rows=await recentMarket()
   if(!Array.isArray(rows)||rows.length>CAP)throw Error('proof')
   return {listings:rows.map(row=>({...row,mine:row.seller===player}))}
 }
 if(!await reserve('market.detail.'+player,60,60))throw Error('rate')
 // The seller code is only a lookup hint. Check against the saved child and
 // price rather than trusting details from a shared link or a stale tab.
 const code=seller||(await recentMarket()).find(row=>row.child===child)?.seller
 if(!code)throw Error('expired')
 const find=async()=>savedOffers(code,(await loadPlayer(code))?.state).find(row=>row.child===child)
 const offer=await find()
 if(!offer)throw Error('expired')
 const chain=await checkStamp(child,offer.wallet,read)
 // A player may have withdrawn or repriced while the chain read was pending.
 const current=await find()
 if(!current||current.wallet!==offer.wallet)throw Error('expired')
 return {listing:{...current,...chain,mine:code===player}}
}
