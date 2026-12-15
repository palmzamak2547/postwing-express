import {createHmac,randomBytes,randomInt,timingSafeEqual} from 'node:crypto'
import {creatorTrail,createPlayer,loadPlayer,commitPlayer,cards,defenders,leaderboard,reserve,proof} from '../server/store.js'
import {isPID,isPlayer,assert,world,status,cardFor,lookup,mint,campaign,pairing,ranked,pushReceipt} from '../server/matches.js'
import {forge} from '../server/ai.js'
import {expressRequest} from '../server/express.js'
import {discoveryRequest} from '../server/discovery.js'
import {listCourier,saveWallet,marketRequest} from '../server/market.js'
import {stampRequest} from '../server/stamp-api.js'
import {familyRequest} from '../server/family-api.js'
import {trial} from '../server/trial.js'
import {simulateReceipt} from '../server/receipt-lab.js'
import {newProfile,syncDay,change} from '../public/js/progress.js'
import {forgeParent,mergeCourier,mergeRequest,pinIdentities} from '../server/merge.js'
import {dayNumber,dayString,seasonFor} from '../public/js/events.js'

const dictionary='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const stringId=length=>Array.from(randomBytes(length),v=>dictionary[v%32]).join('')
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
const mac=(scope,value)=>createHmac('sha256',scope==='account'?process.env.PW_TICKET:process.env.PW_SESSION).update(scope+'|'+value).digest('hex')
const random=()=>randomInt(0x100000000)/0x100000000
function session(req){
 const token=String(req.headers.cookie||'').match(/(?:^|;\s*)pw1=([A-Z2-9]{10})\.([0-9]{10})\.([a-f0-9]{64})(?:;|$)/)
 if(!token||Number(token[2])<=Date.now()/1000||!equal(token[3],mac('session',token[1]+'.'+token[2])))return null
 return token[1]
}
function cookie(res,id){
 const max=60*60*24*330
 const value=id+'.'+(Math.floor(Date.now()/1000)+max)
 res.setHeader('Set-Cookie','pw1='+value+'.'+mac('session',value)+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+max+(process.env.VERCEL?'; Secure':''))
}
const stateView=({id,state,rev})=>{
 const {_recent,_genes,_identities,_leaderRev,...p}=state
 return {id,p,rev,accepted:_recent||[]}
}
async function openPlayer(req,res,id,net,body){
 const live=world()
 let row=id?await loadPlayer(id):null
 if(!row){
   // Shared NAT at FYI Center. Only account creation gets the event-day allowance.
   // AI, recovery, pairing and ledger limits are unchanged.
   const cap=dayString(dayNumber())==='2026-12-15'?1200:200
   assert(await reserve('guest.'+net,cap,3600),'rate')
   const state=newProfile(),newPlayer=stringId(10)
   pinIdentities(state,newPlayer,mac)
   await live
   row={id:newPlayer,state,hash:mac('account',randomBytes(32).toString('hex')),card:cardFor(state,newPlayer),rev:0}
   await createPlayer(row)
 }
 cookie(res,row.id)
 syncDay(row.state,dayNumber())
 return {...stateView(row),live:await live}
}
async function signIn(res,body,net){
 assert(await reserve('enter.'+net,20,900),'rate')
 const code=typeof body.code==='string'&&body.code.length<90?body.code.replace(/[\s-]/g,'').toUpperCase():''
 assert(/^[A-Z2-9]{34}$/.test(code),'account')
 const id=code.slice(0,10),row=await loadPlayer(id)
 assert(row&&!row.state.demo&&equal(row.hash,mac('account',code)),'account')
 syncDay(row.state,dayNumber());cookie(res,id)
 return {...stateView(row),live:await world()}
}
async function mutate(row,body){
 const {id,state:p}=row
 const {cmd,key,rev}=body
 assert(isPID(key)&&Number.isSafeInteger(rev)&&cmd&&typeof cmd==='object'&&typeof cmd.type==='string','input')
 if(p._recent?.includes(key))return {...stateView(row),info:{duplicate:true}}
 if(rev!==row.rev)return {...stateView(row),error:'conflict'}
 assert(!p.demo)
 syncDay(p,dayNumber())
 const leader=p.team[0]
 if(!p._identities)pinIdentities(p,id,mac)
 let outcome={},replacement=null
 switch(cmd.type){
   case 'recover':{
    const suffix=stringId(24)
    replacement=mac('account',id+suffix)
    outcome.info={code:[id,...suffix.match(/.{4}/g)].join('-')};break
   }
   case 'forge':outcome.info=forgeParent(p,cmd);break
   case 'merge':outcome=await mergeCourier(p,id,cmd,mac,proof,loadPlayer);break
   case 'list':case 'unlist':outcome=await listCourier(p,cmd);break
   case 'wallet':outcome=saveWallet(p,cmd);break
   case 'friend':{
    assert(isPlayer(cmd.id)&&cmd.id!==id,'friend')
    assert(p.friends.length<40||p.friends.includes(cmd.id),'limit')
    const [friend]=await cards([cmd.id])
    assert(friend&&!friend.test,'friend')
    if(!p.friends.includes(cmd.id))p.friends.push(cmd.id)
    p.helper=cmd.id
    outcome.info={friend};break
   }
   case 'battle':outcome=await campaign(p,id,cmd);break
   case 'pair':outcome=await pairing(p,id,cmd);break
   case 'ranked':case 'concede':outcome=await ranked(p,id,cmd);break
   case 'mint':outcome=await mint(p,id,cmd);break
   default:outcome.info=change(p,cmd,random)
 }
 if(leader!==p.team[0])p._leaderRev=row.rev+1
 pinIdentities(p,id,mac)
 p._recent=[key,...(p._recent||[])].slice(0,64)
 row.rev=await commitPlayer(id,row.rev,p,cardFor(p,id),outcome.record||null,replacement)
 const info=outcome.info||{}
 if(info.voucher&&process.env.POSTWING_KUB_KEY)info.relay=await pushReceipt(info.voucher)
 return {...stateView(row),info}
}
async function read(req){
 assert(+req.headers['content-length']<=64000||!req.headers['content-length'])
 let data=req.body
 if(data===undefined){
   const chunks=[];let bytes=0
   for await(const c of req){bytes+=c.length;assert(bytes<=64000);chunks.push(c)}
   data=Buffer.concat(chunks)
 }
 if(Buffer.isBuffer(data))data=data.toString('utf8')
 if(typeof data==='string')data=JSON.parse(data)
 assert(data&&typeof data==='object'&&!Array.isArray(data)&&typeof data.op==='string')
 return data
}
async function handle(req,res){
 const body=await read(req)
 const ip=String(req.headers['x-real-ip']||req.socket.remoteAddress||'local').slice(0,100)
 const net=mac('ip',ip).slice(0,32)
 const id=session(req)
 if(body.op==='express'||body.op.startsWith('express-'))return expressRequest(body,id,net,stringId)
 if(body.op==='stamp')return stampRequest(body,net)
 if(body.op==='status')return {status:await status()}
 if(body.op==='proof')return lookup(body.pid)
 if(body.op==='trail'){
   assert(typeof body.token==='string'&&/^0x[0-9a-f]{64}$/.test(body.token),'proof')
   assert(await reserve('trail.'+net,120,60),'rate')
   return creatorTrail(body.token)
 }
 if(body.op==='receipt-trial'){
   assert(Object.keys(body).length===2&&isPID(body.pid),'input')
   assert(await reserve('flightlab.'+net,60,60),'rate')
   return simulateReceipt(body.pid)
 }
 if(body.op==='trial'){
   assert(Object.keys(body).length===1,'input')
   return trial()
 }
 if(body.op==='open')return openPlayer(req,res,id,net,body)
 if(body.op==='login')return signIn(res,body,net)
 assert(id,'guest')
 if(body.op==='courier-id'){
   assert(await reserve('courier-id.'+id,60,60),'rate')
   return mergeRequest(body,id,mac,loadPlayer)
 }
 if(body.op==='merge-invite'||body.op==='merge-preview'){
   assert(await reserve('invite.'+id,40,60),'rate')
   return mergeRequest(body,id,mac,loadPlayer)
 }
 if(body.op==='discoveries')return discoveryRequest(body,id,net)
 if(body.op==='market')return marketRequest(body,id,net)
 if(body.op==='family')return familyRequest(body,id)
 if(body.op==='design')return forge(body.description,id,net,body.provider)
 if(body.op==='arena'){
   const [players,board]=await Promise.all([defenders(id,24),leaderboard(seasonFor(dayNumber()),30)])
   return {players:players.filter(c=>!c.test),board}
 }
 if(body.op==='cards'){
   assert(Array.isArray(body.ids)&&body.ids.length<=40&&body.ids.every(isPlayer),'friend')
   return {friends:(await cards(body.ids)).filter(c=>!c.test)}
 }
 assert(body.op==='do')
 const [row,,permitted]=await Promise.all([loadPlayer(id),world(),reserve('action.'+id,100,60)])
 assert(row,'guest');assert(permitted,'rate')
 return mutate(row,body)
}
const safe=new Set(['guest','proof','contact','unsafe','offline','expired','unit','funds','limit','locked','conflict','rate','account','friend','used','stamp','input'])
export default async function post(req,res){
 res.setHeader('Content-Type','application/json; charset=utf-8')
 res.setHeader('Cache-Control','no-store, private')
 res.setHeader('X-Content-Type-Options','nosniff')
 const origin=req.headers.origin
 const send=packet=>{res.end(JSON.stringify(packet))}
 let valid=false
 try{valid=(!origin||new URL(origin).host===req.headers.host)}catch{}
 if(!valid||req.method!=='POST'||!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')||req.headers['x-postwing']!=='1'||req.headers['sec-fetch-site']==='cross-site'){
  res.statusCode=403;return send({error:'denied'})
 }
 try{send(await handle(req,res))}
 catch(e){
   const msg=String(e.message)
   const error=safe.has(msg)?msg:msg==='store-offline'||msg==='store-denied'?'offline':msg.startsWith('chain-')?'proof':'input'
   if(error==='offline'||!safe.has(msg)&&error==='input'&&e instanceof TypeError)console.warn('POSTWING operation failed',error, e.name)
   send({error})
 }
}
