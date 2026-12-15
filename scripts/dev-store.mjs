// Local, single-process store for npm run dev. Production loads server/store.js.
import {randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'

export const practiceOnly=true
const cache=new Map(), limits=new Map()
const token=()=>randomBytes(32).toString('hex')
let db, file
export function init(path){
  file=path
  db=file&&existsSync(file)?JSON.parse(readFileSync(file,'utf8')):
    {session:token(),ticket:token(),players:{},proofs:{}}
  if(!db.session||!db.ticket||!db.players||!db.proofs)throw Error('Invalid local save')
  process.env.PW_SESSION=db.session
  process.env.PW_TICKET=db.ticket
}
function save(next){
  if(file){
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file+'.tmp',JSON.stringify(next),{mode:0o600})
    renameSync(file+'.tmp',file)
  }
  db=next
}
const copy=structuredClone
const conflict=()=>{throw Error('conflict')}
export async function createPlayer(row){
  if(db.players[row.id])conflict()
  save({...db,players:{...db.players,[row.id]:copy({...row,rev:0})}})
}
export async function loadPlayer(id){return copy(db.players[id]??null)}
export async function commitPlayer(id,rev,state,card,evidence=null,replacement=null){
  const row=db.players[id]
  if(!row||row.rev!==rev||evidence&&db.proofs[evidence.id])conflict()
  const changed=copy({id,state,card,hash:replacement??row.hash,rev:rev+1})
  const proofs=evidence?{...db.proofs,[evidence.id]:copy(evidence)}:db.proofs
  save({...db,players:{...db.players,[id]:changed},proofs})
  return changed.rev
}
export async function cards(ids){
  return [...new Set(ids)].flatMap(id=>db.players[id]?[copy(db.players[id].card)]:[])
}
export async function defenders(id,limit=12){
  const list=await cards(Object.keys(db.players))
  return list.filter(c=>c.id!==id&&!c.test&&c.defense.length===5).slice(0,limit)
}
export async function leaderboard(season,limit=20){
  const list=await cards(Object.keys(db.players))
  return list.filter(c=>!c.test&&c.season===season&&c.rating!=null)
    .sort((a,b)=>b.rating-a.rating||a.id.localeCompare(b.id)).slice(0,limit)
}
export async function recentDiscoveries(){
  return copy(Object.values(db.proofs).filter(r=>r.kind==='family').slice(-100).reverse()
    .map(({id,data})=>({id,data:{discoverer:data.discoverer}})))
}
export async function recentMarket(){
  // Import after startPractice has installed the local store hook.
  const {savedOffers}=await import('../server/market.js')
  return Object.values(db.players).flatMap(({id,state})=>savedOffers(id,state))
    .sort((a,b)=>b.at-a.at||a.seller.localeCompare(b.seller)||a.id.localeCompare(b.id)).slice(0,120)
}
export async function proof(id){return copy(db.proofs[id]??null)}
export async function creatorTrail(){return {source:null,total:0,arena:0,loan:0,recent:[]}}
export async function reserve(key,limit,secs){
  let entry=limits.get(key)
  if(!entry||entry.until<=Date.now()){
    entry={n:0,until:Date.now()+secs*1000}
    limits.set(key,entry)
  }
  return ++entry.n<=limit
}
export async function cacheGet(key){
  const entry=cache.get(key)
  return entry?.until>Date.now()?copy(entry.data):null
}
export async function cacheSet(key,data,secs){cache.set(key,{data:copy(data),until:Date.now()+secs*1000})}
export async function content(){return null}
