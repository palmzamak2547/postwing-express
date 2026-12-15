import {S,t,tr,html,esc,idOf,go,view,on,present,button,icon,dialog,toast,popup,query,$} from './ui.js'
import {fromBook} from './roster.js'
import {faceOf,header,unitLabel} from './shell.js'
import {defaultPair,isMergeId,MERGE_LIMIT} from './merge.js'
import {connected,initNetwork,sync,transact,sessionRequest,inQueue} from './net.js'
import {dayNumber} from './events.js'
import {stampPreview} from './stamp-preview.js'

function pair(){
 const ids=defaultPair(S.p,idOf(S.args[0]),idOf(S.args[1]))
 if(S.args[2]?.hero)ids[1]=S.args[2].hero.id
 return ids
}
const records=p=>Object.entries(p.merges||{}).filter(([id])=>p.forged[id]&&p.units[id])
const typeName=n=>t('แบบที่ ','Type ')+n
const name=id=>tr(fromBook(S.p,id).name)
const stampTypes=[1,2,3,4,5]
const remaining=p=>Math.max(0,MERGE_LIMIT-(p.mergeDay?.day===dayNumber()?p.mergeDay.count:0))
const parentsText=r=>r.parents.map((key,i)=>(key===r.guest?.id?tr(r.guest.name):name(key))+' '+(i?100-r.share:r.share)+'%').join(' + ')

const validHash=value=>typeof value==='string'&&/^0x[a-f0-9]{64}$/i.test(value)
const hasFamily=r=>[r.left,r.right,r.child].every(validHash)
// Only this full, public token ID has an embedded, verified mint exhibit.
// A matching type, discovery credit or visible prefix proves no mint.
const firstToken='0x3be53353d1494d59a5b0bb833b8c3969aef38393bd76a55d22052d644ccab243'
const firstCollectible=()=>html`<a href="/stamp.html" target="_blank" rel="noopener" class="first-collectible">
 <img src="/art/first-stamp.svg" width="80" height="80" alt="">
 <span><small>KUB MAINNET</small><b>${t('แสตมป์ NFT ดวงแรก','The first NFT stamp')}</b>
 <span>${t('ดูภาพบนเชน','View on-chain art')} ↗</span></span></a>`
function familyArt(r){
 if(S.judge||!r.recipe||!hasFamily(r))return ''
 if(r.child===firstToken)return firstCollectible()
 if(!stampTypes.includes(r.variant)||!Number.isInteger(r.share)||r.share<30||r.share>70)return ''
 return html`<details class="merge-art">
  <summary><img src="${stampPreview(r)}" width="80" height="80" alt="${typeName(r.variant)}">
   <span><b>${t('ตัวอย่างแสตมป์ NFT','NFT stamp preview')}</b><small>${t('สร้างบน KUB มีค่าธรรมเนียม','Minting on KUB costs gas.')}</small></span>
   ${icon('next')}</summary>
 </details>`
}
const familyButton=id=>button('family-ids:'+id,t('ดูรหัสพ่อแม่และลูก','Family IDs'),'trim family-key','ticket')
const hashLine=(hash,number='')=>html`<code id="courier-hash${number}" class="selectable courier-hash">${esc(hash)}</code>`
on('courier-id',async key=>{
 const id=idOf(key),title=t('รหัสประจำตัว','Courier ID')
 if(!Object.hasOwn(S.p.units,id))throw Error('unit')
 if(S.judge){
   dialog(title,html`<p>${t('ออกจากโหมดทดลองเพื่อดูรหัสตัวละครของคุณ','Exit the demo to see your courier IDs.')}</p>${button('normal',t('ออกจากโหมดทดลอง','Leave demo'),'gold','home')}`)
   return
 }
 dialog(title,html`<p id="id-loading" role="status">${t('กำลังโหลดรหัสตัวละคร…','Loading courier ID…')}</p>`)
 const loading=$('id-loading')
 try{
   if((!connected()||inQueue())&&!await sync())throw Error('offline')
   if(!loading.isConnected)return
   const response=await sessionRequest({op:'courier-id',id})
   if(!loading.isConnected)return
   if(response.id!==id||!validHash(response.hash)||!S.p.units[id])throw Error('unit')
   const hash=response.hash,u=fromBook(S.p,id)
   const short=hash.slice(0,8)+'…'+hash.slice(-6)
   dialog(title,html`
    <div class="courier-pass">
     <div class="courier-stamp">${faceOf(u)}</div>
     <div><h2>${esc(tr(u.name))}</h2>${unitLabel(u)}<code>${short}</code></div>
    </div>
    ${hashLine(hash)}
    <div class="merge-links">
     ${button('courier-copy',t('คัดลอกรหัส','Copy ID'),'trim frost','copy')}
     ${navigator.share?button('courier-share:'+id,t('แชร์','Share'),'trim','share'):''}
    </div>
    ${S.p.merges?.[id]&&hasFamily(S.p.merges[id])?familyButton(id):''}
    ${button('go:merge:'+id,t('เลือกตัวนี้ไปผสม','Merge with this courier'),'gold','sparkle')}`)
 }catch(e){
   if(!loading.isConnected)return
   const note=e.message==='rate'?t('พักสักครู่แล้วลองอีกครั้ง','Try again in a moment.'):
    t('เช็กอินเทอร์เน็ตแล้วลองโหลดรหัสอีกครั้ง','Go online and sync your crew to view the ID.')
   dialog(title,html`<p>${note}</p>${button('courier-id:'+id,t('ลองอีกครั้ง','Try again'),'gold','replay')}`)
 }
})
on('courier-copy',async(number='')=>{
 const el=$('courier-hash'+number)
 if(!el||!validHash(el.textContent))return
 try{await navigator.clipboard.writeText(el.textContent);toast(t('คัดลอกรหัสแล้ว','ID copied'))}
 catch{
   const range=document.createRange(),selection=window.getSelection()
   range.selectNodeContents(el);selection?.removeAllRanges();selection?.addRange(range)
   toast(t('แตะค้างเพื่อคัดลอก','Touch and hold to copy'))
 }
})
on('courier-share',async id=>{
 const hash=$('courier-hash')?.textContent
 if(!validHash(hash)||!navigator.share)return
 try{await navigator.share({title:'POSTWING',text:['POSTWING',name(idOf(id)),hash].join('\n')})}
 catch(e){if(e.name!=='AbortError')toast(t('ลองคัดลอกรหัสแทน','Try copying the ID'))}
})
on('family-ids',id=>{
 const r=S.p.merges?.[id]
 if(!r||!hasFamily(r))return
 const people=[...r.parents,id]
 dialog(t('ดูรหัสพ่อแม่และลูก','Family IDs'),html`<div class="family-hashes">
   ${[r.left,r.right,r.child].map((hash,i)=>{
     const key=people[i],guest=key===r.guest?.id
     const label=i===2?t('ลูก','Child'):t('ตัวที่ ','Parent ')+(i+1)
     const person=guest?tr(r.guest.name):name(key)
     return html`<div>
      <div class="row"><span>${label}</span><b>${esc(person)}</b>${button('courier-copy:'+i,t('คัดลอก','Copy'),'trim frost','copy')}</div>
      ${hashLine(hash,i)}
     </div>`
   }).join('')}
  </div>${button('courier-id:'+id,t('รหัสประจำตัวลูก','Hybrid ID'),'gold','ticket')}`)
})

export function lineage(p,id){
 const r=p.merges[id]
 return html`<div class="merge-receipt">
   ${stampTypes.includes(r.variant)?html`<strong>${typeName(r.variant)}</strong>`:''}
   <b>${esc(parentsText(r))}</b>
   ${r.guest?html`<small class="merge-credit">${t('ยืม ','Borrowed ')}${esc(tr(r.guest.name))} ${t('จาก','from')} ${esc(r.guest.owner)}</small>`:''}
   ${r.first===true?html`<small class="merge-first">${icon('crown')}${t('คุณเจอลูกผสมแบบนี้เป็นคนแรก!','You found this hybrid first!')}</small>`:''}
   ${hasFamily(r)?familyButton(id):''}
  </div>`
}
export function familyActions(id){
 const r=S.p.merges[id]
 const seal=r.recipe&&!S.judge?html`<a class="btn trim frost merge-seal" href="/kub.html?family=${encodeURIComponent(id)}">${icon('kub')}${t('NFT และการโอน','NFT &amp; transfers')}</a>`:''
 return html`<div class="merge-links">${seal}${button('merge-share:'+id,t('แชร์','Share'),'trim','share')}</div>
  ${seal?html`<small class="merge-nft-note">${t('เมื่อโอน NFT ตัวละครยังอยู่ในสมุดของคุณ','You keep your courier after a transfer.')}</small>`:''}`
}
on('merge-share',id=>{
 if(!S.p.merges?.[id])return
 const leader=id===S.p.team[0]&&!S.judge
 const invite=leader?html`
   <div class="merge-consent">
    <b>${t('ให้เพื่อนยืม','Let friends borrow')} ${esc(name(id))}</b>
    <p>${t('ทุกคนที่มีลิงก์จะเห็นรหัสเพื่อนของคุณและยืมตัวนี้ไปผสมได้ คุณยังเก็บตัวเดิมไว้ ส่วนเพื่อนจะได้ลูกผสม','Anyone with the link can see your friend code and borrow this courier. They keep the hybrid. You keep your captain.')}</p>
    <small>${t('ลิงก์ใช้ได้ 24 ชั่วโมง เปลี่ยนหัวหน้าทีมเพื่อยกเลิกได้ทันที','Expires in 24 hours or when you change captains.')}</small>
    ${button('merge-invite:'+id,t('สร้างลิงก์ให้เพื่อนยืม','Create invite link'),'gold','team')}
   </div>`:html`<p class="small muted">${t('ตั้งตัวนี้เป็นหัวหน้าทีมก่อน จึงจะให้เพื่อนยืมไปผสมได้','Make this courier your captain to invite a friend.')}</p>`
 dialog(t('แชร์','Share'),html`${button('merge-share-result:'+id,t('แชร์ผล','Share result'),'frost','share')}${invite}`)
})
on('merge-invite',async id=>{
 if(S.judge||id!==S.p.team[0]||!S.p.merges?.[id])throw Error('unit')
 const trigger=popup.querySelector('[data-do^="merge-invite:"]')
 const {invite}=await sessionRequest({op:'merge-invite',id})
 if(!trigger?.isConnected||!popup.open||id!==S.p.team[0])return
 if(typeof invite!=='string'||!invite)throw Error('expired')
 // Never forward an incoming invitation, friend code or sign-in parameters.
 const url=new URL('/',location.origin)
 url.searchParams.set('merge','1')
 url.hash=new URLSearchParams({invite}).toString()
 dialog(t('ให้เพื่อนยืมตัวละคร','Merge invitation'),html`
  <div class="merge-result">${faceOf(fromBook(S.p,id))}<h2>${esc(name(id))}</h2></div>
  <label for="merge-url">${t('ลิงก์ใช้ได้ 24 ชั่วโมง หรือจนกว่าคุณจะเปลี่ยนหัวหน้าทีม','Valid for 24 hours or until your captain changes.')}</label>
  <input id="merge-url" type="url" readonly value="${esc(url.href)}">
  ${navigator.share?button('merge-send-invite',t('แชร์ลิงก์','Share link'),'gold','share'):''}
  ${button('merge-copy-invite',t('คัดลอกลิงก์','Copy link'),navigator.share?'frost':'gold','copy')}`)
})
on('merge-copy-invite',async()=>{
 const field=$('merge-url')
 if(!field)return
 try{await navigator.clipboard.writeText(field.value);toast(t('คัดลอกลิงก์แล้ว','Link copied'))}
 catch{field.focus();field.select();toast(t('แตะค้างเพื่อคัดลอก','Touch and hold to copy'))}
})
on('merge-send-invite',async()=>{
 const url=$('merge-url')?.value
 if(!url||!navigator.share)return
 try{await navigator.share({title:'POSTWING',url})}
 catch(e){if(e.name!=='AbortError')toast(t('ลองคัดลอกลิงก์แทน','Try copying the link'))}
})
on('merge-share-result',async id=>{
 const r=S.p.merges?.[id]
 if(!r)return
 const text=['POSTWING',name(id)+(r.variant?'  '+typeName(r.variant):''),parentsText(r)].join('\n')
 if(navigator.share){
   try{await navigator.share({title:'POSTWING',text});return}
   catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(text);toast(t('คัดลอกผลแล้ว','Result copied'))}
 catch{dialog(t('แชร์ลูกผสม','Share result'),html`<p class="selectable merge-copy">${esc(text)}</p>`)}
})

// The unopened letter is static artwork. Only saved discoveries supply portraits.
const letter=()=>html`<svg viewBox="0 0 218 116" class="merge-letter" aria-hidden="true" fill="none" stroke="#102345" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.5">
 <g fill="#fffef0"><path d="M55 43 6 26Q6 44 21 49L14 48Q16 62 31 65L25 65Q32 79 56 77Z"/><path d="M163 43 212 26Q212 44 197 49L204 48Q202 62 187 65L193 65Q186 79 162 77Z"/></g>
 <g fill="#ffcb3e"><path d="m37 4 3 9 8 3-8 3-3 9-3-9-8-3 8-3Z"/><path d="m183 75 4 10 9 4-9 4-4 10-4-10-9-4 9-4Z"/></g>
 <g transform="rotate(-6 109 58)"><rect x="49" y="19" width="120" height="86" rx="10" fill="#e9a246"/>
 <rect x="49" y="14" width="120" height="86" rx="10" fill="#fff2cd"/>
 <path d="M53 96 109 53 165 96" stroke="#bf803a"/>
 <path d="M50 24Q50 14 59 14H159Q168 14 168 24L109 67Z" fill="#ffcb4d"/>
 <path d="M60 24 109 58 158 24" stroke="#ffe89a" stroke-width="4"/>
 <circle cx="109" cy="65" r="23" fill="#ca382e"/><circle cx="109" cy="62" r="21" fill="#ff6251"/>
 <path d="M101 56C101 43 126 47 115 59Q109 63 109 66M109 74v.5" stroke="#fff8cc" stroke-width="6"/></g>
</svg>`
const bookTitle=()=>t('สมุดส่วนรวม','Community book')
function stamps(all){
 const groups=stampTypes.map(n=>all.filter(([,r])=>r.variant===n))
 return html`<div class="merge-album">
  <div class="merge-caption"><b>${t('ลูกผสมของฉัน','My hybrid types')}</b><b>${groups.filter(g=>g.length).length}/5</b></div>
  <div class="merge-stamps">${groups.map((group,i)=>{
   const n=i+1,found=group.length>0
   const label=typeName(n)+(found?t(' ดูลูกผสม',' View results'):t(' ยังไม่พบ',' Undiscovered'))
   return html`<button class="merge-stamp ${found?'found':''}" data-do="merge-stamp:${n}" aria-label="${label}" aria-haspopup="dialog">
    ${found?faceOf(fromBook(S.p,group.at(-1)[0])):html`<span aria-hidden="true">?</span>`}
    <b>${n}</b></button>`
  }).join('')}</div>
  ${S.judge?'':html`<button type="button" class="merge-community" data-do="merge-discoveries" aria-haspopup="dialog">${icon('globe')}${bookTitle()}${icon('next')}</button>`}
 </div>`
}

function discoveryRow({pair,variant,player,match}){
 if(!stampTypes.includes(variant)||![pair,player].every(x=>typeof x==='string'&&/^[A-F0-9]{10}$/.test(x)))throw Error('proof')
 const p=S.p,r=isMergeId(match)&&p.merges?.[match]
 const owned=r&&r.variant===variant&&p.forged[match]&&p.units[match]
 const label=html`<span class="discovery-type" data-type="${variant}">${t('แบบ','Type')}<b>${variant}</b></span>
  <span class="discovery-label">
    <b>${t('คู่','Pair')} <code>${pair}</code></b>
    <small>${icon('crown')}<span class="sr">${t('ค้นพบคนแรกโดย','First found by')}</span>
     ${owned&&r.first===true?t('คุณ','You'):''} <code>${player}</code></small>
  </span>`
 if(!owned)return html`<li><div class="discovery-row">${label}${icon('post')}</div></li>`
 return html`<li><button type="button" class="discovery-row" data-do="merge-open:${esc(match)}">
  ${label}<span class="sr">${t('ดูลูกผสมของฉัน','View my hybrid')}</span>${faceOf(fromBook(p,match))}${icon('next')}
 </button></li>`
}
async function openBook(){
 if(S.judge)return
 const title=bookTitle(),ready=connected()
 dialog(title,html`<p id="discovery-loading" role="status">${t('กำลังเปิดสมุด…','Opening the book…')}</p>`)
 const loading=$('discovery-loading')
 try{
   if(S.connecting)await initNetwork()
   if(!loading.isConnected)return
   const {discoveries}=await sessionRequest({op:'discoveries'})
   if(!loading.isConnected)return
   if(!Array.isArray(discoveries)||discoveries.length>100)throw Error('proof')
   const rows=discoveries.map(discoveryRow).join('')
   if(!ready&&connected())go('merge',...S.args)
   if(!rows){
     dialog(title,html`<div class="discovery-empty">
      ${firstCollectible()}<h3>${t('ประเดิมหน้าแรกกันเลย','Make the first discovery')}</h3>
      <p>${t('ลองผสมตัวละครสองตัว สมุดนี้จะลงรหัสคนแรกที่พบลูกผสมแต่ละแบบของคู่นั้น','Merge two couriers to start the book. First finds appear here for free.')}</p>
      ${button('close',t('ไปเลือกคู่','Choose a pair'),'gold','sparkle')}
     </div>`)
     return
   }
   dialog(title,html`${firstCollectible()}<div class="discovery-guide">
    <h3>${discoveries.length===100?t('100 รายการล่าสุด','Latest 100 finds'):t('การค้นพบล่าสุด','Latest finds')}</h3>
    <p>${t('มงกุฎบอกว่าใครพบแบบนั้นของแต่ละคู่ก่อน แตะรูปลูกผสมของคุณเพื่อดูแสตมป์','The crown marks the first find for each pair and type. Tap your hybrid to see the stamp.')}</p>
   </div><ol class="discovery-list">${rows}</ol>`)
 }catch(e){
   if(!loading.isConnected)return
   const note=e.message==='rate'?t('พักสักครู่แล้วลองใหม่อีกครั้ง','Give the book a moment, then try again.'):
    t('เปิดสมุดส่วนรวมไม่ได้ ลองเช็กอินเทอร์เน็ตแล้วเปิดอีกครั้ง','Couldn’t open the community book. Check your connection and try again.')
   dialog(title,html`${firstCollectible()}<p role="status">${note}</p>${button('merge-discoveries',t('ลองอีกครั้ง','Try again'),'gold','replay')}`)
 }
}
on('merge-discoveries',openBook)
on('merge-stamp',key=>{
 const group=records(S.p).filter(([,r])=>r.variant===+key)
 const list=group.map(([id,r])=>html`<button class="merge-found" data-do="merge-open:${id}">
   ${faceOf(fromBook(S.p,id))}<span><b>${esc(name(id))}</b><small>${esc(parentsText(r))}</small></span>${icon('next')}
  </button>`).join('')
 dialog(typeName(key),list||html`<p>${t('ยังไม่เคยได้แบบนี้ ลองเปลี่ยนคู่ดูนะ','You haven’t found this type yet. Try a different pair.')}</p>`)
})
function openDiscovery(id){
 if(!S.p.merges?.[id])return
 const u=fromBook(S.p,id)
 dialog(t('ลูกผสม','Your hybrid'),html`
   <div class="merge-result">${faceOf(u)}<h2>${esc(tr(u.name))}</h2>${unitLabel(u)}</div>
   ${lineage(S.p,id)}${familyArt(S.p.merges[id])}${familyActions(id)}
   ${button('go:person:'+id,t('ดูตัวละคร','View courier'),'gold','team')}`)
 popup.querySelector('.dialog-body').scrollTop=0
}
on('merge-open',openDiscovery)

function inviteScreen(message,error=''){
 const retry=['guest','offline','rate'].includes(error)
 present('workshop merge-page',html`<div class="special-art">${workshopArt()}</div>
  ${header(t('ยืมตัวละครจากเพื่อน','Merge invite'),'go:merge','')}
  <div class="merge-wrap scroll"><div class="panel merge-card merge-wait">
    ${letter()}<h2 class="merge-notice" role="status">${message}</h2>
    ${retry?button('merge-retry',t('ลองอีกครั้ง','Retry'),'gold','replay'):''}
    ${button('merge-exit',t('ใช้ตัวละครของฉัน','Use my own couriers'),'frost','team')}
  </div></div>`)
}
function inviteError(code){
 const text=code==='friend'?t('นี่คือลิงก์ของคุณเอง','This is your own invite'):
  code==='offline'||code==='guest'?t('เชื่อมต่ออินเทอร์เน็ตเพื่อยืมตัวละคร','Go online to open this invite'):
  code==='rate'?t('ลองอีกครั้งในอีกสักครู่','Try again in a moment'):
  t('ลิงก์นี้ใช้ไม่ได้แล้ว ขอให้เพื่อนส่งลิงก์ใหม่ได้เลย','This invite ended. Ask your friend for a new link.')
 inviteScreen(text,code)
}
async function previewInvite(token){
 const args=S.args
 const active=()=>S.view==='merge'&&S.args===args
 inviteScreen(t('กำลังโหลดตัวละครของเพื่อน…','Opening invite'))
 try{
   if(!token)throw Error('expired')
   await initNetwork()
   if(!active())return
   if(!connected()&&!await sync())throw Error('offline')
   if(!active())return
   const {hero,owner}=await sessionRequest({op:'merge-preview',invite:token})
   if(!hero?.id||!owner)throw Error('expired')
   if(active())go('merge',undefined,hero.id,{token,hero,owner})
 }catch(e){if(active())inviteError(e.message)}
}
on('merge-retry',()=>previewInvite(S.args[2]?.token))
on('merge-exit',()=>go('merge'))
function workshopArt(){
 return html`<picture><source media="(max-aspect-ratio: 4/5) and (max-width: 640px)" srcset="/art/workshop.webp"><img src="/art/forge.webp" fetchpriority="high" alt=""></picture>`
}
let showRegistry=query.get('registry')==='1'
let showBook=query.get('discoveries')==='1'&&query.get('merge')==='1'&&!showRegistry
view('merge',()=>{
 const fragment=new URLSearchParams(location.hash.slice(1))
 if(query.get('merge')==='1'&&fragment.has('invite')){
   showBook=showRegistry=false
   const token=fragment.get('invite')
   const url=new URL(location.href)
   url.hash=''
   history.replaceState(history.state,'',url)
   go('merge',undefined,undefined,{token})
   return
 }
 const invitation=S.args[2]
 if(invitation&&!invitation.hero){void previewInvite(invitation.token);return}
 const p=S.p,ids=pair(),all=records(p)
 if(!invitation&&S.args.length>=2){
   const historical=all.find(([,r])=>r.guest&&r.parents.every(id=>S.args.slice(0,2).map(idOf).includes(id)))
   if(historical){go('merge');openDiscovery(historical[0]);return}
 }
 const existing=all.find(([,r])=>ids.every(id=>r.parents.includes(id)))?.[0]
 const full=Object.keys(p.forged).length>=40,left=remaining(p)
 const parent=slot=>{
   if(slot===1&&invitation){
    const {hero,owner}=invitation
    return html`<div class="merge-guest">${faceOf(hero)}<b>${esc(tr(hero.name))}</b><small>${esc(owner)}</small></div>`
   }
   const id=ids[slot],u=fromBook(p,id)
   return html`<button type="button" data-do="merge-parent:${slot}" aria-haspopup="dialog">
    ${faceOf(u)}<b>${esc(tr(u.name))}</b><small>${t('เปลี่ยน','Change')}</small></button>`
 }
 const action=existing?button('merge-open:'+existing,t('ดูลูกผสมของคู่นี้','See this hybrid'),'gold punch','post'):
   S.judge?button('normal',t('ออกจากโหมดทดลอง','Leave demo'),'gold punch','home'):
   !connected()?button('merge-sync',t('เชื่อมต่ออีกครั้ง','Reconnect'),'gold punch','replay'):
   full?button('go:team',t('ดูทีม','View team'),'gold punch','team'):
   !left?button('go:team:book',t('ดูสมุดสะสม','View collection'),'gold punch','post'):
   button('merge-confirm',t('ผสมตัวละคร','Merge couriers'),'gold punch','sparkle')
 const note=existing?t('คู่นี้เคยผสมแล้ว ดูผลเดิมได้ฟรี','You’ve merged this pair. View the result for free.'):
   S.judge?t('ออกจากโหมดทดลองก่อนผสม','Exit the demo to merge'):
   !connected()?t('ต้องออนไลน์จึงจะผสมได้','Go online to merge'):
   full?t('เก็บตัวที่สร้างและผสมครบ 40 ตัวแล้ว','Collection full (40/40)'):
   !left?t('ผสมครบแล้ว ลองใหม่หลังเที่ยงคืน','You can merge again at midnight in Bangkok.'):
   invitation?t('คุณได้ลูกผสม เพื่อนยังเก็บตัวเดิมไว้','You keep the hybrid. Your friend keeps their courier.'):
   showRegistry&&!all.some(([,r])=>r.recipe)?t('ผสมแล้วกด “NFT และการโอน”','Merge first, then tap NFT & transfers.'):
   t('ตัวเดิมยังอยู่ทั้งคู่','You keep both parents')
 present('workshop merge-page',html`<div class="special-art">${workshopArt()}<div class="magic-dust"></div></div>
  ${header(invitation?t('ยืมมาผสม','Borrow to merge'):t('ผสมตัวละคร','Merge couriers'),invitation?'go:merge':'go:home',button('language:'+t('en','th'),t('EN','ไทย'),'trim frost')+button('merge-help',t('วิธีผสม','Help'),'trim frost','info'))}
  <div class="merge-wrap scroll"><div class="panel merge-card">
   <div class="merge-mystery">${letter()}${stamps(all)}</div>
   <div class="merge-controls">
    <div class="merge-pair">${parent(0)}${icon('plus')}${parent(1)}</div>
    <div class="merge-caption"><span>${note}</span><b>${t('วันนี้เหลือ ','')}${left}${t(' คู่',' left today')}</b></div>
    ${action}
    ${invitation?button('merge-exit',t('เลือกจากตัวละครของฉัน','Use my own couriers'),'trim frost','team'):''}
    ${!S.judge&&!connected()?html`<p class="muted small">${t('เล่นได้โดยไม่ต้องสมัครบัญชีหรือเชื่อมกระเป๋า','Guests welcome. No wallet needed.')}</p>`:''}
   </div>
  </div></div>`)
 if(showBook&&!invitation&&!S.judge){
  showBook=false
  void openBook()
 }else if(showRegistry&&!invitation&&!S.judge&&!S.connecting){
  showRegistry=false
  const choices=all.filter(([,r])=>r.recipe)
  if(choices.length===1)openDiscovery(choices[0][0])
  else if(choices.length)dialog(t('เลือกลูกผสม','Pick a hybrid'),choices.map(([id])=>html`<button class="merge-found" data-do="merge-open:${id}">${faceOf(fromBook(p,id))}<span>${esc(name(id))}</span>${icon('next')}</button>`).join(''))
 }
 // A quick tap on the title can beat the guest session response.
 if(!S.judge&&S.connecting&&!connected()){
  const args=S.args
  initNetwork().then(()=>{
   if(S.view==='merge'&&S.args===args&&connected()&&!popup.open)go('merge',...args)
  }).catch(()=>{})
 }
})
on('merge-help',()=>{
 const borrowing=!!S.args[2]?.hero
 dialog(borrowing?t('วิธียืมมาผสม','Borrow to merge'):t('วิธีผสม','How it works'),html`
  <p>${borrowing?t('เลือกตัวละครของคุณ 1 ตัวมาผสมกับหัวหน้าทีมของเพื่อน คุณเก็บตัวเดิมและได้ลูกผสม ส่วนหัวหน้าที่ยืมยังอยู่กับเพื่อน','Pick one of your couriers to merge with your friend’s captain. You keep your courier and the hybrid. Your friend keeps their captain.'):
   t('เลือกตัวละคร 2 ตัวเพื่อลุ้นลูกผสม 1 ใน 5 แบบ คุณยังเก็บตัวเดิมทั้งคู่พร้อมเลเวลและอุปกรณ์','Pick two couriers to get one of five hybrid types. You keep both parents, their levels and their gear.')}</p>
  <p>${t('ลูกผสมเป็นหัวหน้าทีมทันทีและผสมต่อได้ ผสมฟรีวันละ 5 คู่ เริ่มนับใหม่ตอนเที่ยงคืนตามเวลาไทย ดูผลเดิมได้ฟรี','Your hybrid becomes captain and can merge again. Five free pairs a day, reset at midnight in Bangkok. Viewing results is free.')}</p>
  <p>${t('สมุดส่วนรวมแสดงผู้ค้นพบคนแรกด้วยรหัสย่อ เล่นและดูแสตมป์ได้โดยไม่ต้องเชื่อมกระเป๋า','The community book credits first finds with player codes. Play and view stamps without a wallet.')}</p>
  ${firstCollectible()}
  <p>${t('แตะลูกผสมของคุณแล้วเลือก “NFT และการโอน” หากต้องการสร้างแสตมป์บน KUB มีค่าธรรมเนียม โอนแล้วตัวละครยังอยู่กับคุณ','Open your hybrid and choose “NFT &amp; transfers” to mint a stamp on KUB. Minting costs gas. You keep your courier after a transfer.')}</p>`)
})
on('merge-parent',slot=>{
 if(S.args[2]&&slot==='1')return
 const ids=pair()
 const options=Object.keys(S.p.units).map(idOf).filter(id=>id!==ids[1-slot])
 dialog(t('เลือกตัวละคร','Pick a courier'),html`<div class="merge-picker">${options.map(id=>{
   const u=fromBook(S.p,id)
   return html`<button type="button" data-do="merge-pick:${slot}:${id}" aria-pressed="${id===ids[slot]}">${faceOf(u)}<b>${esc(tr(u.name))}</b>${unitLabel(u)}</button>`
 }).join('')}</div>`)
})
on('merge-pick',(slot,key)=>{
 if(S.args[2]&&slot==='1')return
 const ids=pair()
 ids[slot]=idOf(key)
 go('merge',...ids,S.args[2])
})
on('merge-sync',async()=>{
 const args=S.args,ok=await sync()
 if(S.view!=='merge'||S.args!==args)return
 go('merge',...args)
 if(!ok)toast(t('ยังออฟไลน์อยู่ ดูลูกผสมที่เคยได้ก่อนได้','You’re offline. You can still see your hybrids.'))
})
on('merge-confirm',async()=>{
 const previous=S.p.team.slice(),args=S.args
 if(S.judge||!connected()){go('merge',...args);return}
 try{
  const cmd={type:'merge',ids:pair()}
  if(args[2]?.hero)cmd.invite=args[2].token
  const {id}=await transact(cmd)
  if(S.view==='merge'&&S.args===args)go('reveal',{type:'merge',unit:fromBook(S.p,id),previous})
 }catch(e){
  if(args[2]?.hero&&['expired','friend','unit'].includes(e.message)){
   if(S.view==='merge'&&S.args===args)inviteError(e.message)
   return
  }
  if(S.view==='merge'&&S.args===args)go('merge',...args)
  if(e.message==='offline'||e.message==='guest')toast(t('เช็กอินเทอร์เน็ตแล้วลองผสมอีกครั้ง','Check your connection and try merging again.'))
  else if(e.message==='limit')toast(Object.keys(S.p.forged).length>=40?t('เก็บตัวที่สร้างและผสมครบ 40 ตัวแล้ว','Collection full (40/40)'):t('วันนี้ผสมครบ 5 คู่แล้ว','That’s five pairs today. Try again tomorrow.'))
  else throw e
 }
})
