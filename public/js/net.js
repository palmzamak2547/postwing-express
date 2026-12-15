import {S,$,local,save,toast,t,handlers} from './ui.js'
import {newProfile,change,syncDay,forgeCourier,recheck,settle} from './progress.js'
import {setBalance} from './roster.js'
import {dayNumber,calendar} from './events.js'
import {assemble,parseKit,cleanText} from './forge.js'
const saved=local('bag',{})
let account=saved?.id||null,rev=saved?.rev||0
let base=saved?.p?.schema===1?saved.p:newProfile()
let queue=Array.isArray(saved?.queue)?saved.queue:[]
let current=saved?.live||{},session=false,busy=Promise.resolve(),booted=false
const duplicate=x=>JSON.parse(JSON.stringify(x))
const entropy=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(x=>x.toString(16).padStart(2,'0')).join('')
const locked=new Set(['friend','recover','mint','pair','ranked','concede','pull','defense','withdraw','merge','list','unlist','wallet'])
const assistant=id=>id?S.links?.find(c=>c.id===id)?.hero:null
const ping=()=>handlers.get('afterSync')?.()
export function nowCalendar(){return calendar(dayNumber(),S.anchor,current)}
export function inQueue(){return queue.length}
export function connected(){return session&&!S.offline&&navigator.onLine}
export async function request(body,timeout=12000){
 if(!navigator.onLine)throw Error('offline')
 let r
 try{
  const control=new AbortController(),timer=setTimeout(()=>control.abort(),timeout)
  try{
   const res=await fetch('/api/post',{method:'POST',headers:{'X-Postwing':'1','Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',signal:control.signal,body:JSON.stringify(body)})
   if(res.headers.has('X-Postwing-Offline')){S.offline=true;S.connected=false;session=false;ping()}
   if(!res.ok)throw Error()
   r=await res.json()
  }finally{clearTimeout(timer)}
 }catch{throw Error('offline')}
 if(!r||typeof r!=='object')throw Error('offline')
 if(r.error){const e=Error(r.error);e.packet=r;throw e}
 return r
}
// Only use for operations rejected before any mutation. Retry a lost cookie
// once, after outstanding profile requests, keeping the current replay intact.
export async function sessionRequest(body,timeout){
 try{return await request(body,timeout)}catch(e){
  if(e.message!=='guest')throw e
  if(!await run(open))throw Error('offline')
  return request(body,timeout)
 }
}
function localAction(p,cmd){
 if(cmd.type==='battle'){
   const cal=nowCalendar()
   const {g,res}=recheck(p,cmd,cal,assistant(cmd.req?.helper))
   return settle(p,g,res)
 }
 if(cmd.type==='forge')return forgeCourier(p,assemble(cmd.kit,cmd.id,p.forged))
 if(cmd.type==='pull'&&!p.demo)throw Error('offline')
 return change(p,cmd,p.demo?()=>crypto.getRandomValues(new Uint32Array(1))[0]/0x100000000:null)
}
function saveBag(){
 const saved=save('bag',{id:account,p:base,rev,queue,live:current})
 if(!saved&&!S.diskWarning){S.diskWarning=true;toast(t('บันทึกเกมลงเครื่องนี้ไม่ได้','Local saves are unavailable on this device.'))}
}
function project(){
 const p=syncDay(duplicate(base),dayNumber())
 for(const item of queue){
  try{localAction(p,item.cmd)}catch{}
 }
 if(!S.judge){S.p=p;S.id=account;S.rev=rev}
 saveBag();ping()
}
function ingest(d){
 if(!d?.p)return
 if(d.live){current=d.live;setBalance(current?.rules||{})}
 if(d.id!==account&&account&&queue.length){
   save('pending-'+account,queue);queue=[]
 }
 if(d.id!==account&&d.id)queue=local('pending-'+d.id,queue)
 if(d.id&&queue.length)save('pending-'+d.id,[])
 base=d.p;rev=d.rev;account=d.id
 for(const item of queue)if(d.accepted?.includes(item.key))item.done?.(true)
 queue=queue.filter(item=>!d.accepted?.includes(item.key))
 session=true;S.offline=false;S.connected=true;S.connecting=false;S.busyNetwork=false
 project()
}
function run(job){
 const p=busy.then(job,job)
 busy=p.catch(()=>{})
 return p
}
async function open(){
 if(!navigator.onLine){S.offline=true;S.connecting=false;ping();return false}
 try{
  ingest(await request({op:'open'},9500))
  return true
 }catch(e){
   S.busyNetwork=e.message==='rate';S.offline=true;S.connected=false;S.connecting=false;session=false;ping()
   if(S.busyNetwork&&!S.judge)toast(t('มีคนเล่นเยอะตอนนี้ เล่นต่อได้ แล้วค่อยบันทึกอีกครั้ง','Busy network. Keep playing and sync later.'),4200)
   return false
 }
}
async function flush(){
 if(!connected()&&!await open())return false
 let attempts=0
 while(queue.length){
   const first=queue[0]
   try{
    const data=await request({op:'do',rev,key:first.key,cmd:first.cmd})
    ingest(data);attempts=0
   }catch(e){
    if(e.message==='rate'||e.message==='offline'){S.busyNetwork=e.message==='rate';S.offline=true;ping();return false}
    if(['guest','conflict'].includes(e.message)&&attempts++===0){
     if(e.packet?.p)ingest(e.packet)
     else if(!await open())return false
     continue
    }
    first.done?.(false)
    queue=queue.filter(i=>i!==first)
    project()
    toast(t('บันทึกไม่สำเร็จ 1 รายการ ดูผลล่าสุดที่บัญชีของฉัน','One change could not sync. Check your flight log.'))
   }
 }
 return true
}
async function checkStatus(){
 try{
  const {status}=await request({op:'status'},8500)
  S.status=status
  if(status.anchor){S.anchor=status.anchor;save('anchor',status.anchor)}
  save('status',status);ping()
 }catch{}
}
export function initNetwork(){
 if(booted)return busy
 booted=true
 S.status=local('status',null)
 S.anchor=S.anchor||nowCalendar().anchor
 setBalance(current?.rules)
 S.links=local('links',[])
 project()
 checkStatus()
 return run(async()=>{
  if(await open()){
   await flush()
   if(base.friends.length)loadFriends().catch(()=>{})
  }
 })
}
export const sync=()=>run(async()=>{const ready=await flush();if(!ready)return false;await open();return connected()})
let friendRead=0
export async function loadFriends(){
 if(S.judge)return []
 const read=++friendRead,ids=base.friends,owner=account
 if(!ids.length){S.links=[];save('links',[]);return []}
 const res=await request({op:'cards',ids})
 // A slower snapshot can arrive after accepting an invite or restoring an
 // account. It must never replace the newer helper or the next player's cards.
 if(S.judge||read!==friendRead||owner!==account||ids!==base.friends)return S.links
 S.links=res.friends;save('links',S.links)
 return S.links
}
export function switchJudge(judge){
 ++friendRead
 if(judge!==S.judge)S.links=judge?[]:local('links',[])
 S.judge=judge
 if(judge){
  S.id='DEMO';S.rev=0;S.p=newProfile(true)
  S.demoSaved=null
 }else{S.leaveShow?.();project()}
 ping()
}
export function signIn(code){
 return run(async()=>{
   if(queue.length&&!await flush())throw Error('offline')
   const d=await request({op:'login',code})
   S.judge=false;S.links=[]
   ingest(d);if(d.p.friends.length)await loadFriends().catch(()=>{})
   return d
 })
}
function pending(cmd){
 if(locked.has(cmd.type)||cmd.type==='battle'&&cmd.req.mode!=='campaign')throw Error('offline')
 const p=duplicate(S.p),info=localAction(p,cmd)
 const row={key:entropy(16),cmd}
 if(cmd.type==='battle')info.settled=new Promise(resolve=>{row.done=resolve})
 queue.push(row)
 S.p=p;saveBag();ping()
 return info
}
// Project ordinary campaign and deterministic changes immediately. Cloud
// balances change only after replay + CAS. Never enqueue an untrusted reward.
export function transact(cmd){
 if(S.judge){
   return Promise.resolve().then(()=>{
    if(!S.judge||!S.p.demo)throw Error('guest')
    if(['mint','recover','pair','ranked','concede','friend','merge'].includes(cmd.type))throw Error('guest')
    const p=duplicate(S.p),info=localAction(p,cmd)
    S.p=p;return info
   })
 }
 if(cmd.type==='battle'&&cmd.req?.mode==='campaign'&&!cmd.req.helper){
   try{
    const info=pending(cmd)
    if(navigator.onLine)run(flush)
    return Promise.resolve(info)
   }catch(e){return Promise.reject(e)}
 }
 return run(async()=>{
   if(S.judge)throw Error('guest')
   if(!navigator.onLine||!await flush())return pending(cmd)
   const key=entropy(16)
   try{
    const d=await request({op:'do',cmd,rev,key},cmd.type==='mint'||cmd.type==='ranked'?24000:12000)
    ingest(d)
    return d.info
   }catch(e){
    if(e.message==='conflict'){if(e.packet?.p)ingest(e.packet);else await open()}
    if(e.message==='offline'){
      S.offline=true
      if(!locked.has(cmd.type)&&!(cmd.type==='battle'&&cmd.req.mode!=='campaign')){
        const info=pending(cmd)
        queue[queue.length-1].key=key;saveBag();return info
      }
    }
    throw e
   }
 })
}
export async function design(description){
 const str=cleanText(description)
 let data
 if(navigator.onLine&&!S.prefs.localInk){
  await busy
  if(connected()){
   try{data=await request({op:'design',provider:'openai',description:str},8500)}
   catch(e){if(e.message==='unsafe')throw e}
  }
 }
 const {kit,engine}=data||{kit:parseKit(str),engine:'local'}
 return {kit,engine,id:'f'+entropy(8)}
}
window.addEventListener('offline',()=>{S.busyNetwork=false;S.offline=true;ping()})
window.addEventListener('online',()=>{checkStatus();run(flush)})
window.addEventListener('pageshow',e=>{if(e.persisted&&navigator.onLine)sync()})
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&navigator.onLine&&!S.judge&&!S.flying){
  if(base.day!==dayNumber()){checkStatus();sync()}
  else if(queue.length||S.offline)run(flush)
 }
})
