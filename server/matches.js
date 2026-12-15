import {randomBytes,randomInt} from 'node:crypto'
import {proof,cards,reserve,creatorTrail} from './store.js'
import {loanMatch} from '../chain/protocol.js'
import {kubStatus,sealMint,sealResult,sealUsage,relay} from '../chain/server.js'
import {ROSTER,lineup} from '../public/js/roster.js'
import {dayNumber,calendar,routeFor} from '../public/js/events.js'
import {settle,recheck,publicCard} from '../public/js/progress.js'
import {replay,result,HZ} from '../public/js/battle.js'
import {content,practiceOnly} from './store.js'
import {setBalance} from '../public/js/roster.js'
const clean=o=>JSON.parse(JSON.stringify(o))
export const newId=()=>randomBytes(16).toString('hex')
export const isPID=n=>typeof n==='string'&&/^[0-9a-f]{32}$/.test(n)
export const isPlayer=v=>typeof v==='string'&&/^[A-Z0-9]{10}$/.test(v)
export const reject=code=>{throw Error(code)}
export const assert=(b,code='input')=>b||reject(code)
let worldCache,chainCache
export async function world(){
 const now=Date.now()
 if(!worldCache||worldCache.until<now){
   worldCache={until:now+30000,data:content('live').catch(()=>null)}
 }
 const release=await worldCache.data||{}
 setBalance(release.rules)
 return release
}
export async function status(){
 if(practiceOnly)return {ready:false,contract:null,anchor:null,chainId:25925,canSign:false,canRelay:false}
 const day=dayNumber(),now=Date.now()
 if(!chainCache||chainCache.day!==day||chainCache.until<now){
   chainCache={day,until:now+60000,data:kubStatus().catch(()=>({ready:false,contract:null,anchor:null,chainId:25925}))}
 }
 return chainCache.data
}
export async function publicTime(){return calendar(dayNumber(),(await status()).anchor,await world())}
export function cardFor(p,id){
 const c=publicCard(p,id)
 c.heroToken=p.chain[c.hero.id]?.tokenId||null
 c.heroProof=p.chain[c.hero.id]?.pid||null
 c.uses=c.defense.flatMap(u=>p.chain[u.id]?.tokenId||[])
 c.pid=p.ledger.find(x=>x.kind==='result'&&x.season===p.season)?.pid||null
 return c
}
export async function lookup(pid){
 assert(isPID(pid),'proof')
 const response=await proof(pid)
 assert(response?.data,'proof')
 if(process.env.POSTWING_KUB_KEY&&(await status()).ready&&response.data.voucher){
   try{response.data.relay=await relay({},response.data.voucher)}catch{}
 }
 return response.data
}
function evidence(p,data,extra={}){
 const {pid,voucher,relay}=data
 const item={pid,kind:voucher.kind,tx:relay.tx||null,...extra}
 p.ledger=[item,...p.ledger].slice(0,30)
 return {info:{...data},record:{id:pid,kind:voucher.kind,data}}
}
const pending=()=>({status:'signed',reason:process.env.POSTWING_KUB_KEY?'pending':'no-contract'})
// Signature issuance is pure with respect to game state. Relay only after the
// unique proof and new revision have committed together. A signed record can be
// re-submitted to a later relay without re-issuing a nonce.
export async function pushReceipt(voucher){
 if(!process.env.POSTWING_KUB_KEY)return pending()
 if(!(await status()).canRelay)return {status:'signed',reason:'no-contract'}
 try{return await relay(process.env,voucher)}catch{return {status:'signed',reason:'offline'}}
}
export async function mint(p,owner,cmd){
 assert(!p.demo,'guest')
 const {id,recipient}=cmd
 assert((Number.isInteger(id)&&ROSTER[id]||typeof id==='string'&&/^f[a-z0-9]{4,18}$/.test(id)&&Object.hasOwn(p.forged,id))&&Object.hasOwn(p.units,id),'unit')
 assert(p.units[id].evolved||p.forged[id],'locked')
 assert(typeof recipient==='string'&&/^0x[0-9a-fA-F]{40}$/.test(recipient),'proof')
 const form=Number(p.units[id].evolved),prev=p.chain[id]
 if(prev&&prev.form===form){
   assert(prev.recipient.toLowerCase()===recipient.toLowerCase(),'used')
   return {info:await lookup(prev.pid)}
 }
 assert(await reserve('mint.'+owner,12,3600),'rate')
 const spec={creator:owner,unit:p.forged[id]||ROSTER[id]}
 const voucher=await sealMint(process.env,{player:owner,recipient,spec,form,anchor:(await publicTime()).anchor})
 const pid=newId()
 p.chain[id]={pid,form,recipient,tokenId:voucher.tokenId,tx:null}
 return evidence(p,{pid,voucher,spec,relay:pending()},{unit:id})
}
export async function campaign(p,owner,cmd){
 let helper=null,token=null,source=null
 if(cmd.req?.helper){
   assert(isPlayer(cmd.req.helper)&&cmd.req.helper===p.helper&&p.friends.includes(p.helper),'friend')
   const [c]=await cards([p.helper])
   assert(c&&!c.test,'friend')
   helper=c.hero;token=c.heroToken;source=c.heroProof
 }
 const current=cmd.req?.mode==='daily'?await publicTime():calendar(dayNumber(),null,await world())
 const {config,g,res}=recheck(p,cmd,current,helper)
 const info=settle(p,g,res)
 if(!token||!g.usedHelper||!process.env.POSTWING_PROOF_KEY)return {info}
 const pid=newId()
 // Old friend cards may predate the public source pointer. All replay
 // fields come from the verified session and the server's helper lookup.
 if(!source)source=(await creatorTrail(token)).source
 assert(isPID(source),'proof')
 const match=clean({pid,creator:cmd.req.helper,borrower:owner,source,token,config,inputs:g.inputs,result:res})
 const voucher=await sealUsage(process.env,{player:owner,match:loanMatch(match),uses:[token],anchor:(await status()).anchor})
 const record=evidence(p,{pid,voucher,match,relay:pending()})
 Object.assign(record.info,info)
 return record
}
export async function pairing(p,id,cmd){
 assert(!p.demo&&p.defense.length===5,'locked')
 assert(isPlayer(cmd.id)&&cmd.id!==id,'friend')
 if(p.active&&p.active.season===p.season){assert(p.active.other===cmd.id,'expired');return {info:{pair:p.active}}}
 const [def]=await cards([cmd.id])
 assert(def&&!def.test&&def.defense?.length===5,'expired')
 assert(await reserve('pair.'+id,42,600),'rate')
 const cal=calendar()
 const stage=routeFor({id:0,tier:0,mode:'arena'},p,cal)
 // A pairing locks both rosters and the opponent's coaching choices before play.
 const config=clean({stage,seed:randomInt(0x100000000),team:lineup(p),defense:def.defense,style:def.style})
 const pair=p.active={pid:newId(),other:def.id,season:p.season,time:Date.now(),rating:def.season===p.season&&def.rating||1000,uses:def.uses||[],config}
 return {info:{pair}}
}
export async function ranked(p,id,cmd){
 const ticket=p.active
 assert(!p.demo&&ticket&&cmd.pid===ticket.pid&&p.season===ticket.season,'expired')
 const {config,pid,other,season,uses}=ticket
 const inputs=cmd.type==='concede'?[]:cmd.inputs
 const g=replay(config,inputs),res=result(g)
 if(cmd.type==='concede')assert(res.outcome==='loss','input')
 else{
   assert(cmd.digest===res.digest,'conflict')
   assert(Date.now()-ticket.time>=res.ticks*500/HZ-1200,'expired')
 }
 // Repeat sparring is always playable. Only the first encounter per rival per
 // Bangkok day can move rating, so one friendly roster cannot farm the ladder.
 const first=!p.daily['versus'+other],won=res.outcome==='win'
 const expected=1/(1+10**((ticket.rating-p.rating)/400))
 const old=p.rating
 if(first){
   p.rating=Math.max(0,Math.round(p.rating+32*((won?1:0)-expected)))
   p.seasonWins+=Number(won);p.seasonMatches++
   p.daily['versus'+other]=1
 }
 const gains=settle(p,g,res)
 p.active=null
 const match=clean({config,inputs,result:res})
 const data={...gains,first,delta:p.rating-old,score:p.rating}
 if(!first||practiceOnly)return {info:data}
 const voucher=await sealResult(process.env,{player:id,season,match:pid,score:p.rating,won,replay:match,uses,anchor:(await publicTime()).anchor})
 const verified=evidence(p,{pid,voucher,match,relay:pending(),season,owner:id,opponent:other},{season})
 Object.assign(verified.info,data)
 return verified
}

