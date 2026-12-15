import {S,$,html,esc,t,tr,on,view,go,execute,refresh,afterPaint,icon,button,round,dialog,toast,close,oops} from './ui.js'
import {page,faceOf} from './shell.js'
import {sessionRequest,transact,initNetwork} from './net.js'
import {fromBook,ownsUnit} from './roster.js'
import {isMergeId} from './merge.js'
import {kindLabels} from './forge.js'
import {ROLES} from './battle.js'
import {isSealed} from './seals.js'
import {sealMark} from './teams.js'

// This screen shows offers only. The separate NFT page handles wallet actions.
const MAX=100000000
const address=/^0x[0-9a-fA-F]{40}$/
const short=a=>a.slice(0,8)+'…'+a.slice(-6)
const kub=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2})+' KUB'
const typeName=n=>t('แบบที่ ','Type ')+n
const valid=r=>r&&typeof r.seller==='string'&&/^[A-Z2-9]{10}$/.test(r.seller)&&isMergeId(r.id)&&
 Number.isSafeInteger(r.price)&&r.price>0&&r.price<=MAX&&[1,2,3,4,5].includes(r.variant)&&
 /^0x[0-9a-f]{64}$/.test(r.child)&&address.test(r.wallet)&&
 r.unit&&r.unit.id===r.id&&typeof r.unit.kind==='string'&&typeof r.unit.role==='string'&&r.unit.name
const hybrids=p=>Object.keys(p.merges||{}).filter(id=>p.merges[id].recipe&&isMergeId(id)&&ownsUnit(p,id))
const mine=p=>hybrids(p).filter(id=>p.market?.[id]).map(id=>{
 const {child,variant,share}=p.merges[id]
 return {...p.market[id],seller:S.id,id,child,variant,share,unit:p.forged[id],mine:true}
})
let rows=null,failed=false,busy=false
const defaults=()=>({q:'',type:0,sort:'new',mine:false})
let find=defaults()
const source=()=>find.mine?mine(S.p):rows
const words=r=>[r.unit.name?.th,r.unit.name?.en,kindLabels[r.unit.kind]?.th,kindLabels[r.unit.kind]?.en,ROLES[r.unit.role]?.name?.th,ROLES[r.unit.role]?.name?.en,r.seller]
 .filter(x=>typeof x==='string').join(' ').toLowerCase()
function shown(items){
 const q=find.q.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const list=items.map((r,i)=>[r,i]).filter(([r])=>(!find.type||r.variant===find.type)&&q.every(w=>words(r).includes(w)))
 const by={new:(a,b)=>b[0].at-a[0].at,low:(a,b)=>a[0].price-b[0].price,high:(a,b)=>b[0].price-a[0].price}[find.sort]
 return list.sort(by)
}
function grid(){
 const items=source()
 if(!find.mine&&failed)return html`<div class="sheet stack mid"><p>${t('โหลดประกาศไม่สำเร็จ','Couldn’t load offers.')}</p>${button('market-reload',t('ลองอีกครั้ง','Try again'),'gold','replay')}</div>`
 if(!items)return html`<div class="sheet mid" role="status">${t('กำลังโหลดประกาศ…','Loading offers…')}</div>`
 if(!items.length)return html`<div class="sheet market-empty">
  <a href="/stamp.html" class="sample-stamp"><img src="/art/first-stamp.svg" width="184" height="184" alt="${t('แสตมป์ดวงแรกของทีม','First team stamp')}"></a>
  <div class="stack"><h2>${find.mine?t('ยังไม่มีประกาศของคุณ','No active offers'):t('ยังไม่มีประกาศขาย','No offers yet')}</h2>
   <p>${t('แสตมป์ดวงแรกของทีม เก็บไว้โชว์เท่านั้น','Our first KUB stamp is for display only.')}</p>
   <a class="btn frost" href="/stamp.html">${icon('stamp')}${t('ดูแสตมป์ดวงแรก','View first stamp')}</a>
  </div></div>`
 const found=shown(items)
 if(!found.length)return html`<div class="sheet stack mid"><p>${t('ไม่พบประกาศที่ค้นหา','No matching offers.')}</p>${button('market-clear',t('ล้างตัวกรอง','Clear filters'),'frost','replay')}</div>`
 return html`<div class="crew-grid market-grid">${found.map(([r,i])=>html`<button class="card-unit market-card" data-do="market-open:${i}" title="${esc(tr(r.unit.name))}">
  <div>${faceOf(r.unit)}<span class="role-badge">${icon(r.unit.role)}</span>${sealMark(r.child,true)}</div>
  <b>${esc(tr(r.unit.name))}</b><small>${typeName(r.variant)}${r.mine?html` <em>${t('ของฉัน','Mine')}</em>`:''}</small>
  <span class="market-price">${kub(r.price)}</span></button>`).join('')}</div>`
}
const chip=(cmd,label,active)=>html`<button type="button" data-do="${cmd}" aria-pressed="${active}">${label}</button>`
function tools(){
 const n=source()?.length||0
 return html`<div class="market-switch">${chip('market-flag:all',t('ล่าสุด','Latest'),!find.mine)}
 ${S.judge?'':chip('market-flag:mine',t('ของฉัน','My offers'),find.mine)}
 ${round('market-reload',t('โหลดใหม่','Refresh offers'),'replay','frost')}</div>
 ${n?html`<div class="market-tools stack">
  <input id="market-search" type="search" enterkeyhint="search" maxlength="40" value="${esc(find.q)}" placeholder="${t('ชื่อ สัตว์ สาย หรือรหัสเพื่อน','Name, role or friend code')}" aria-label="${t('ค้นหาชื่อ สัตว์ สาย หรือรหัสเพื่อน','Search by name, animal, role or friend code')}">
  <div class="selector-row market-types">${chip('market-type:0',t('ทุกแบบ','All types'),find.type===0)}${[1,2,3,4,5].map(n=>chip('market-type:'+n,html`<span class="sr">${t('แบบที่ ','Type ')}</span>${n}`,find.type===n)).join('')}</div>
  <div class="selector-row market-sorts">${chip('market-sort:new',t('ใหม่สุด','Newest'),find.sort==='new')}${chip('market-sort:low',t('ถูกสุด','Price ↑'),find.sort==='low')}${chip('market-sort:high',t('แพงสุด','Price ↓'),find.sort==='high')}</div>
 </div>`:''}`
}
function redraw(all=false){
 if(S.view!=='market')return
 if(all){
  $('market-tools').innerHTML=tools()
  $('market-tools').parentElement.classList.toggle('has-stamps',!!source()?.length)
 }
 const el=$('market-grid')
 el.innerHTML=grid();afterPaint(el)
}
on('market-type',n=>{find.type=+n;redraw(true)})
on('market-sort',k=>{if(['new','low','high'].includes(k))find.sort=k;redraw(true)})
on('market-flag',k=>{find={...defaults(),mine:k==='mine'};redraw(true)})
on('market-clear',()=>{find={...defaults(),mine:find.mine};redraw(true)})
document.addEventListener('input',e=>{if(e.target?.id==='market-search'){find.q=e.target.value;redraw()}})
async function load(container){
 try{
  await initNetwork()
  if($('market-grid')!==container)return
  const {listings}=await sessionRequest({op:'market'})
  if($('market-grid')!==container)return
  if(!Array.isArray(listings)||listings.length>120)throw Error('proof')
  rows=listings.filter(valid)
 }catch{if($('market-grid')!==container)return;failed=true}
 redraw(true)
}
view('market',(tab='all')=>{
 rows=null;failed=false;find={...defaults(),mine:tab==='mine'&&!S.judge}
 page(t('ตลาดโลก','World market'),html`<div class="content stack market-content">
 <div class="sheet market-intro">
  <div><h2>${t('แสตมป์ของผู้เล่น','Player stamps')}</h2>
  <p>${t('ดูราคาได้ ไม่มีการจ่ายเงินในเกม','Asking prices only. No checkout.')}</p></div>
  ${S.judge?'':button('market-sell',t('ลงประกาศขาย','Offer a stamp'),'gold','plus')}
 </div>
 <div id="market-tools">${tools()}</div>
 <div id="market-grid" aria-live="polite">${grid()}</div></div>`,{cls:'team-page market-page',theme:2,active:'market'})
 void load($('market-grid'))
})
on('market-reload',()=>go('market',find.mine?'mine':'all'))

function unavailable(message){
 dialog(t('เปิดประกาศไม่ได้','Offer unavailable'),html`<p>${message}</p>${button('market-reload',t('โหลดตลาดใหม่','Refresh market'),'gold','replay')}`)
}
const headline=r=>html`<div class="offer-art">${faceOf(r.unit)}
 <div><h2>${esc(tr(r.unit.name))}</h2>${typeName(r.variant)}<strong>${kub(r.price)}</strong></div></div>`
on('market-open',async i=>{
 const r=source()?.[+i]
 if(!r)return
 if(r.mine&&S.p.market?.[r.id]&&r.seller===S.id){
  dialog(t('ประกาศของฉัน','My offer'),html`${headline({...r,price:S.p.market[r.id].price})}
   <a class="btn frost" href="/kub.html?stamp=${r.child}">${icon('kub')}${t('ดูเจ้าของแสตมป์','View stamp owner')}</a>
   ${button('market-reprice:'+r.id,t('เปลี่ยนราคา','Edit price'),'gold','edit')}
   ${button('market-unlist:'+r.id,t('ถอนประกาศ','Remove offer'),'','close')}`)
  return
 }
 dialog(t('กำลังตรวจสอบ','Checking offer'),html`<p id="checking-offer" role="status">${t('กำลังตรวจเจ้าของแสตมป์บน KUB…','Checking the stamp owner on KUB…')}</p>`)
 const pending=$('checking-offer')
 try{
  const {listing:d}=await sessionRequest({op:'market',child:r.child,seller:r.seller})
  if($('checking-offer')!==pending)return
  if(!valid(d)||d.seller!==r.seller||d.child!==r.child||d.id!==r.id||!address.test(d.owner)||
      d.owner.toLowerCase()!==d.wallet.toLowerCase()||!Number.isSafeInteger(d.block))throw Error('proof')
  if(d.mine)return go('market','mine')
  if(d.price!==r.price){rows[+i]=d;redraw()}
  dialog(t('ประกาศขายแสตมป์','Stamp offer'),html`${headline(d)}
    ${d.price!==r.price?html`<p>${t('ผู้ขายเพิ่งเปลี่ยนราคา','The seller just updated this price.')}</p>`:''}
    <div class="sheet stack offer-details">
    <b>${t('รหัสเพื่อนของผู้ขาย','Seller’s friend code')}</b>
    <div class="row"><code id="market-seller" class="grow">${esc(d.seller)}</code>${button('market-copy',t('คัดลอก','Copy'),'trim','post')}</div>
    <b>${t('ผู้ถือแสตมป์ที่บล็อก ','Stamp owner at block ')}${d.block}</b>
    <code class="market-wallet">${esc(d.owner)}</code>
    </div>
    <p class="small muted">${t('รหัสนี้ใช้เพิ่มเพื่อนเท่านั้น เกมไม่คุ้มครองการซื้อขาย อย่าโอนเงินตามประกาศ','Friend codes are for play only. There’s no buyer protection. Don’t send money based on a listing.')}</p>
    <a class="btn gold" href="/kub.html?stamp=${d.child}">${icon('kub')}${t('ดูแสตมป์บน KUB','View stamp on KUB')}</a>
    ${button('go:friends',t('เพิ่มเพื่อน','Open Friends'),'frost','helper')}`)
 }catch(e){
  if($('checking-offer')!==pending)return
  const gone=['expired','account','stamp'].includes(e.message)
  if(gone&&rows){rows=rows.filter(row=>row.child!==r.child);redraw(true)}
  unavailable(gone?t('ประกาศถูกถอนหรือแสตมป์เปลี่ยนเจ้าของแล้ว','The offer was removed or the stamp changed hands.'):
    t('ตรวจสอบเจ้าของไม่ได้ในตอนนี้ ลองอีกครั้ง','Couldn’t confirm the owner. Please try again.'))
 }
})
on('market-copy',async()=>{
 try{await navigator.clipboard.writeText($('market-seller').textContent);toast(t('คัดลอกรหัสแล้ว','Code copied'))}
 catch{toast(t('แตะรหัสค้างไว้เพื่อคัดลอก','Press and hold the code to copy.'))}
})
function walletPrompt(){
 dialog(t('ตรวจที่อยู่กระเป๋า','Check your wallet address'),html`<p>${t('ลงประกาศได้เมื่อแสตมป์ยังอยู่ในกระเป๋าที่ใช้สร้าง ให้บันทึกที่อยู่นั้นในโปรไฟล์ก่อน','Use the address that minted the stamp. It must still hold the stamp. Save that address in your profile first.')}</p>
  ${button('go:profile',t('ไปที่โปรไฟล์','Open profile'),'gold','kub')}`)
}
on('market-sell',()=>{
 const p=S.p,ids=hybrids(p)
 if(!ids.length){
  dialog(t('สร้างแสตมป์ดวงแรก','Make your first stamp'),html`<p>${t('ผสมตัวละครสองตัว แล้วสร้างแสตมป์ NFT บน KUB การสร้างมีค่าธรรมเนียม','Merge two couriers, then mint their stamp on KUB. Minting costs a network fee.')}</p>
   ${button('go:merge',t('ผสมตัวละคร','Merge couriers'),'gold','sparkle')}`)
  return
 }
 if(mine(p).length>=8||ids.every(id=>p.market?.[id])){
  dialog(t('ประกาศของฉัน','My offers'),html`<p>${t('แก้ราคาได้ในประกาศเดิม ลงได้พร้อมกันสูงสุด 8 ดวง','You can edit your current offers or remove one. You can list up to 8 stamps at a time.')}</p>
   ${button('market-mine',t('จัดการประกาศ','Manage offers'),'gold','stamp')}`)
  return
 }
 if(!address.test(p.wallet))return walletPrompt()
 execute('open-sell')
})
on('market-mine',()=>go('market','mine'))
function priceSheet(id,edit){
 const p=S.p
 if(!hybrids(p).includes(id))return
 if(!address.test(p.wallet))return walletPrompt()
 if(!edit&&!isSealed(p.merges[id].child))return needStamp(id)
 const price=edit&&p.market?.[id]?(p.market[id].price/100).toFixed(2):''
 dialog(t('ตั้งราคาแสตมป์','Set an asking price'),html`<div class="merge-result">${faceOf(fromBook(p,id))}<h2>${esc(tr(p.forged[id].name))}</h2></div>
  <label for="market-price"><b>${t('ราคา (KUB)','Price in KUB')}</b></label>
  <input id="market-price" type="text" inputmode="decimal" maxlength="18" placeholder="1.00" value="${price}">
  <p class="small muted">${t('ประกาศจะแสดงรหัสเพื่อนและที่อยู่กระเป๋า ตัวละครกับแสตมป์ยังเป็นของคุณ','Your friend code and wallet address will be public. You keep your courier and stamp.')}</p>
  ${button('market-list:'+id,edit?t('บันทึกราคา','Save price'):t('ลงประกาศ','Post offer'),'gold','check')}`)
}
on('market-pick',id=>priceSheet(id,false))
on('market-reprice',id=>priceSheet(id,true))
function needStamp(id){
 dialog(t('ยังไม่พบแสตมป์','Stamp not found'),html`<p>${t('ตรวจสถานะก่อนสร้างแสตมป์ การสร้างมีค่าธรรมเนียม','Check the stamp before minting. Minting costs a network fee.')}</p>
  <a class="btn gold" href="/kub.html?family=${encodeURIComponent(id)}">${icon('kub')}${t('ตรวจแสตมป์','Check stamp')}</a>`)
}
async function act(cmd,done){
 if(busy)return
 busy=true
 const panel=$('popup').firstElementChild
 try{
  await transact(cmd)
  if($('popup').firstElementChild!==panel)return
  close();toast(done)
  if(cmd.type==='wallet'){if(S.view==='profile')refresh();return}
  S.selling=false
  go('market','mine')
 }catch(e){
  if($('popup').firstElementChild!==panel)return
  if(e.message==='stamp')needStamp(cmd.id)
  else if(e.message==='account')walletPrompt()
  else oops(e)
 }finally{busy=false}
}
on('market-list',id=>{
 const raw=($('market-price')?.value||'').trim()
 const price=Math.round(Number(raw)*100)
 if(!/^(?:\d{1,7}(?:\.\d{1,2})?|\.\d{1,2})$/.test(raw)||!Number.isSafeInteger(price)||price<1||price>MAX){
  toast(t('ราคา 0.01 ถึง 1,000,000 KUB ทศนิยมไม่เกิน 2 ตำแหน่ง','Enter 0.01 to 1,000,000 KUB with up to 2 decimals.'));return
 }
 return act({type:'list',id,price},t('บันทึกประกาศแล้ว','Offer saved'))
})
on('market-unlist',id=>act({type:'unlist',id},t('ถอนประกาศแล้ว','Offer removed')))

export function walletSheet(p){
 if(S.judge)return ''
 const has=address.test(p.wallet)
 return html`<div class="sheet stack" id="wallet-sheet"><h3>${icon('kub')} ${t('กระเป๋า KUB','KUB wallet')}</h3>
 ${has?html`<div class="row"><code id="wallet-shown" class="grow" title="${esc(p.wallet)}">${esc(short(p.wallet))}</code>${button('wallet-copy',t('คัดลอก','Copy'),'trim','post')}</div>
  <div class="row">${button('wallet-edit',t('เปลี่ยนที่อยู่','Edit address'),'grow frost','edit')}${button('wallet-clear',t('ลบที่อยู่','Remove'),'grow')}</div>`
 :html`<p>${t('บันทึกที่อยู่กระเป๋าที่ใช้สร้างแสตมป์ หากต้องการลงประกาศในตลาด','To list a stamp, add the address you used to mint it.')}</p>
  ${button('wallet-edit',t('เพิ่มที่อยู่กระเป๋า','Add wallet address'),'gold','plus')}`}
 <p class="small muted">${t('การบันทึกที่อยู่ไม่ได้ให้สิทธิ์ใช้กระเป๋า','Saving an address doesn’t grant wallet access.')}</p>
 </div>`
}
on('wallet-edit',()=>{
 const browser=typeof globalThis.ethereum?.request==='function'
 dialog(t('ที่อยู่กระเป๋า KUB','KUB wallet address'),html`<div class="stack">
  <label for="wallet-address">${t('วางที่อยู่สาธารณะบน KUB Mainnet','Paste your public KUB Mainnet address.')}</label>
  <input id="wallet-address" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" placeholder="0x…" value="${esc(S.p.wallet||'')}">
  ${browser?button('wallet-detect',t('เลือกจากกระเป๋าในเบราว์เซอร์','Use browser wallet'),'frost','kub'):''}
  <p class="small muted">${t('ผู้เล่นจะเห็นที่อยู่นี้เมื่อคุณลงประกาศ อย่าใส่รหัสลับ','Your address appears on your offers. Never enter a private key.')}</p>
 </div>${button('wallet-save',t('บันทึกที่อยู่','Save address'),'gold','check')}`)
})
on('wallet-detect',async()=>{
 const el=$('wallet-address')
 try{
   const [a]=await globalThis.ethereum.request({method:'eth_requestAccounts'})
   if(!address.test(a||''))throw Error('input')
   if(el&&el===$('wallet-address'))el.value=a
 }catch{if(el===$('wallet-address'))toast(t('เลือกกระเป๋าไม่ได้ วางที่อยู่เองได้เลย','Paste your wallet address instead.'))}
})
function setWallet(value){
 const change=()=>act({type:'wallet',address:value},value?t('บันทึกที่อยู่แล้ว','Address saved'):t('ลบที่อยู่แล้ว','Address removed'))
 const count=mine(S.p).length
 if(!count||value?.toLowerCase()===S.p.wallet)return change()
 on('confirm-wallet-change',change)
 dialog(t('ถอนประกาศทั้งหมดหรือไม่','Remove all offers?'),html`<p>${t('การเปลี่ยนหรือลบที่อยู่จะถอนประกาศทั้งหมด '+count+' รายการ แสตมป์ยังอยู่ในกระเป๋าเดิม','Changing or removing this address takes down every offer you posted ('+count+'). Your stamps stay in your wallet.')}</p>
 ${button('confirm-wallet-change',t('ถอนประกาศแล้วบันทึก','Remove offers and save'),'gold','check')}
 ${button('close',t('ยกเลิก','Cancel'),'frost')}`)
}
on('wallet-save',()=>{
 const value=($('wallet-address')?.value||'').trim()
 if(!address.test(value)||/^0x0{40}$/.test(value)){toast(t('ตรวจที่อยู่ ต้องขึ้นต้นด้วย 0x และมีอีก 40 ตัว','Check the address. It should start with 0x followed by 40 hex digits.'));return}
 return setWallet(value)
})
on('wallet-clear',()=>setWallet(null))
on('wallet-copy',async()=>{
 try{await navigator.clipboard.writeText(S.p.wallet);toast(t('คัดลอกที่อยู่แล้ว','Address copied'))}
 catch{toast(t('คัดลอกไม่ได้','Couldn’t copy.'))}
})
