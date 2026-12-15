// Wallet requests only follow an explicit tap. Query parameters select a signed
// flight, never a recipient, transaction, RPC, pairing URI or callback.
const el=id=>document.getElementById(id)
const show=(id,yes=true)=>{el(id).hidden=!yes}
const text=(id,value)=>{el(id).textContent=value}
const factory='0x4e59b44847b379578588920cA78FbF26c0B4956C'
const params=new URLSearchParams(location.search)
const family=params.has('family')
const book=family?'0x6827d4b93E12C5187fa9966761019649935ee33C':'0x8435fe6A346811e63311682833e77eE8A8E81B9A'
const sample='QXHAEQXDTMB8BCTA9J'
const id=family?params.get('family'):params.get('id')||sample
const relay=document.body.dataset.relay
const addr=x=>typeof x==='string'&&/^0x[a-f0-9]{40}$/i.test(x)
const hash=x=>typeof x==='string'&&/^0x[a-f0-9]{64}$/i.test(x)
const key='pw.kub.96.'+(family?'family.':'')+id
const share='https://postwing.vercel.app/kub.html'+(id===sample?'':'?id='+encodeURIComponent(id))
const valid=(x,msg='ข้อมูลไม่ตรงกับเกม หยุดก่อนส่งรายการ')=>{if(!x)throw Error(msg)}
const units=n=>{const x=BigInt(n);return Number(x)/1e18<.000001&&x>0n?'<0.000001 KUB':Number(x)/1e18+' KUB'}
const scan=h=>'https://kubscan.com/tx/'+h
let wallet,from,view,pending,busy=false,timer,approved,relayWallet=false,kubProvider,revision=0
const msg=(value='',error=false)=>{text('message',value);el('message').classList.toggle('error',error)}
const announce=event=>{
 const d=event.detail
 if(!kubProvider&&d?.info?.rdns==='com.kubwallet'&&typeof d.provider?.request==='function')kubProvider=d.provider
}
window.addEventListener('eip6963:announceProvider',announce)
window.dispatchEvent(new Event('eip6963:requestProvider'))
function store(p){
 pending=p
 try{
  if(p)localStorage.setItem(key,JSON.stringify(p))
  else localStorage.removeItem(key)
 }catch{}
}
function button(label,fn){
 text('next',label)
 el('next').onclick=()=>run(fn)
 show('next')
}
function changed(){
 revision++;from=null;wallet=null;view=null;relayWallet=false
 show('who',false);show('disconnect',false);show('balance-line',false)
 if(!busy&&!pending&&!approved)run(refresh)
}
function failure(e){
 const declined=[4001,5000,5001,5002].includes(Number(e?.code))
 if(declined&&pending&&!pending.hash)store(null)
 const message=declined?'ยกเลิกในกระเป๋าแล้ว':/^[ก-๙]/.test(e?.message)?e.message:'เชื่อมต่อไม่ได้ ตรวจเครือข่ายหรือเปิดหน้านี้อีกครั้ง'
 view=null;show('pair',false);show('native',false)
 if(pending)waiting()
 else{button('ตรวจอีกครั้ง',refresh);show('options',!wallet)}
 msg(message,true)
}
async function run(fn){
 if(busy)return
 clearTimeout(timer);busy=true;el('next').disabled=true;el('recover').disabled=true
 el('next').setAttribute('aria-busy','true')
 try{await fn()}catch(e){failure(e)}
 finally{busy=false;el('next').disabled=false;el('recover').disabled=false;el('next').removeAttribute('aria-busy')}
}
async function api(action,rest={}){
 const r=await fetch('/api/post',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(24000),
  headers:{'Content-Type':'application/json','X-Postwing':'1'},body:JSON.stringify({op:family?'family':'express-book',id,action,...rest})})
 valid(r.ok,r.status===429?'พักสักครู่แล้วตรวจอีกครั้ง':'ตรวจใบส่งไม่ได้ กรุณาเปิดลิงก์เดิม')
 const packet=await r.json()
 if(family&&packet.error)throw Error(packet.error==='guest'||packet.error==='unit'?'กลับไปเปิดจากบัญชีที่ผสมในเบราว์เซอร์เดิม':'ยังตรวจตรานี้ไม่ได้ ลองอีกครั้ง')
 return packet
}
function validateFamily(f,data){
 valid([f.left,f.right,f.recipe,f.discoverer].every(hash)&&Number.isInteger(f.variant)&&f.variant>=1&&f.variant<=5&&Number.isInteger(f.share)&&f.share>=30&&f.share<=70)
 if(!data)return
 const word=n=>n.toString(16).padStart(64,'0')
 const expected='0xc4d5dfad'+[f.left,f.right,f.digest,f.recipe].map(v=>v.slice(2)).join('')+word(f.variant)+word(f.share)+f.discoverer.slice(2)+word(256)+word(65)
 valid(data.length===778&&data.startsWith(expected)&&data.endsWith('0'.repeat(62)))
}
async function read(){
 const {mobile:m}=await api('mobile',from?{from}:{})
 valid(m&&m.stage!=='unavailable','ยังประเมินค่าแก๊สไม่ได้ ลองตรวจอีกครั้ง')
 valid(m.address===book&&m.factory===factory&&m.flight.id===id&&hash(m.flight.digest))
 if(family)validateFamily(m.flight,m.stage==='register'?m.tx?.data:null)
 else valid(m.flight.score>0)
 valid(['deploy','confirming','register','recorded'].includes(m.stage))
 if(m.stage==='register'||m.stage==='deploy'){
  const {tx}=m,deploy=m.stage==='deploy'
  valid(tx.to===(deploy?factory:book)&&tx.value==='0x0'&&/^0x[a-f0-9]+$/.test(tx.data))
  valid(BigInt(m.price)>0n&&m.gas>=21000&&m.gas<1000000&&BigInt(m.fee)===BigInt(m.price)*BigInt(m.gas))
  if(!deploy&&!family)valid(tx.data.startsWith('0x56bd75d0'))
  if(deploy||id===sample){
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tx.data))
   const checksum=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
   const creation=family?'9950e407a1c7ae49c46a671fda906b7528218bf7493f2294684bd0ed05108680':'2f6e77e6c68bfa60ed5927ff8327e9457a01859ce912d18e47ea613866ae6399'
   valid(checksum===(deploy?creation:'96578c8f21c6c10354fa0d26383e9472a300a72859223c2fb8e053d9a1c6eac4'))
  }
 }
 return m
}
async function identity(provider,connect=false){
 const accounts=await provider.request({method:connect?'eth_requestAccounts':'eth_accounts'})
 valid(addr(accounts?.[0]),'เชื่อมกระเป๋าอีกครั้ง')
 if(Number(await provider.request({method:'eth_chainId'}))!==96&&connect){
  try{await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:'0x60'}]})}
  catch(e){
   if(Number(e.code)!==4902)throw e
   await provider.request({method:'wallet_addEthereumChain',params:[{chainId:'0x60',chainName:'KUB Mainnet',
    nativeCurrency:{name:'KUB',symbol:'KUB',decimals:18},rpcUrls:['https://rpc.bitkubchain.io'],blockExplorerUrls:['https://kubscan.com']}]})
  }
 }
 valid(Number(await provider.request({method:'eth_chainId'}))===96,'เลือก KUB Mainnet 96 ก่อนเซ็น')
 return accounts[0].toLowerCase()
}
async function connect(){
 msg('กำลังเชื่อมกระเป๋า')
 const injection=kubProvider||window.ethereum
 const useRelay=!injection?.request
 let provider=injection
 if(useRelay){
  valid(relay,'เปิดลิงก์นี้ในเบราว์เซอร์กระเป๋า')
  const {openWallet}=await import('/kub-relay.js')
  provider=await openWallet(relay,(url,native)=>{
   show('next',false);show('options',false)
   el('pair').href=url;el('native').href=native;show('pair');show('native')
   msg('อนุญาตเชื่อมในแอป แล้วกลับมาที่หน้านี้ หากลิงก์หมดอายุให้โหลดหน้านี้ใหม่')
  },changed)
 }
 show('pair',false);show('native',false)
 el('pair').removeAttribute('href');el('native').removeAttribute('href')
 const address=await identity(provider,true)
 wallet=provider;from=address;relayWallet=useRelay
 if(!useRelay)for(const name of ['accountsChanged','chainChanged','disconnect'])provider.on?.(name,()=>{if(wallet===provider)changed()})
 await refresh()
}
function waitLater(){
 clearTimeout(timer)
 timer=setTimeout(()=>{if(!document.hidden&&!approved)run(refresh)},12000)
}
function waiting(){
 show('cost',false);show('release',true);show('options',false)
 show('pending',!!pending.hash)
 if(pending.hash)el('pending').href=scan(pending.hash)
 msg(pending.hash?'รอยืนยัน 3 ครั้ง ตรวจอัตโนมัติทุก 12 วินาที':'ตรวจประวัติในกระเป๋าก่อนทำต่อ อย่าเพิ่งส่งซ้ำ')
 text('step',pending.stage==='deploy'?'กำลังตรวจสัญญา':family?'กำลังตรวจตรา':'กำลังตรวจคะแนน')
 show('recovery',pending.stage==='register'&&!pending.hash)
 button('ตรวจสถานะ',refresh);waitLater()
}
function progress(stage){
 const created=stage==='register'||stage==='recorded',recorded=stage==='recorded'
 for(const [name,done,active] of [['one',created,!created],['two',recorded,created&&!recorded]]){
  el(name).classList.toggle('done',done)
  if(active)el(name).setAttribute('aria-current','step');else el(name).removeAttribute('aria-current')
 }
 show('predicted',!created);show('factory-block',!created)
}
function finish(r){
 valid(r?.confirmed&&r.address===book&&hash(r.txHash)&&r.kind==='register'&&r.confirmations>=3)
 approved=true;store(null);clearTimeout(timer);progress('recorded')
 for(const name of ['next','release','pending','recovery','cost','options','details'])show(name,false)
 text('step',family?'ประทับตราแล้ว':'บันทึก '+r.score.toLocaleString('en-US')+' คะแนนแล้ว')
 msg('ยืนยันบน KUB Mainnet บล็อก #'+r.blockNumber)
 text('address',book);text('hash',r.txHash);el('scan').href=scan(r.txHash)
 el('finish').href=el('team').href=family?'/?merge=1':'/team.html?'+new URLSearchParams({id,address:book,tx:r.txHash})+'#mainnet'
 show('proof')
}
async function refresh(){
 msg('กำลังตรวจข้อมูลบน KUB')
 view=null
 const m=await read()
 text('ticket',family?'แบบที่ '+m.flight.variant+'   '+m.flight.share+'% + '+(100-m.flight.share)+'%':m.flight.score.toLocaleString('en-US')+' คะแนน  ดูใบส่ง ↗')
 if(family)text('finder',m.flight.discoverer)
 progress(m.stage)
 if(m.receipt?.confirmed)return finish(m.receipt)
 if(m.stage==='register'&&pending?.stage==='deploy')store(null)
 show('pending',false);show('release',false);show('options',false);show('recovery',false)
 if(m.stage==='recorded'||m.stage==='confirming'){
  show('cost',false)
  text('step',m.stage==='recorded'?(family?'มีตราบนเชนแล้ว':'มีคะแนนบนเชนแล้ว'):'พบสัญญาแล้ว')
  if(m.stage==='recorded'&&pending?.stage==='register'&&pending.hash){
   const {receipt}=await api('register',{txHash:pending.hash,address:book})
   if(receipt.confirmed)return finish(receipt)
  }
  msg('กำลังตรวจการยืนยัน ไม่ต้องส่งซ้ำ')
  show('recovery',m.stage==='recorded')
  button('ตรวจสถานะ',refresh);waitLater();return
 }
 if(pending){
  waiting();return
 }
 const deploy=m.stage==='deploy'
 text('step',deploy?(family?'สร้างสมุดสายตระกูล':'สร้างสัญญาให้ทีม'):family?'ประทับตราในสมุด':'บันทึกคะแนนจากเกม')
 show('cost');text('gas',units(m.fee));show('balance-line',!!from);show('who',!!from)
 show('disconnect',!!wallet&&relayWallet)
 if(!wallet){
  const injected=kubProvider||window.ethereum?.request
  msg(deploy?'ครั้งแรกยืนยัน 2 รายการ แยกสร้างสัญญาและบันทึกคะแนน':'ทีมมีสัญญาแล้ว เหลือยืนยันคะแนนครั้งเดียว')
  if(family)msg(deploy?'บันทึกได้ตามสมัครใจ ครั้งแรกเซ็นสร้างสมุดแล้วเซ็นประทับตรา':'บันทึกสายตระกูลและรหัสผู้ค้นพบคนแรกอย่างถาวร')
  if(injected||relay)button(kubProvider||!injected?'เชื่อม KUB Wallet':'เชื่อมกระเป๋า',connect)
  else show('next',false)
  show('options',!injected&&!relay)
  return
 }
 valid(m.balance!==null,'บัญชีเปลี่ยน กรุณาตรวจใหม่')
 text('account',from);text('balance',units(m.balance))
 const minimum=BigInt(m.price)*BigInt(Math.ceil(m.gas*1.2))
 if(BigInt(m.balance)<minimum){
  msg('KUB ไม่พอสำหรับขั้นนี้พร้อมเผื่อแก๊ส 20% เปิดลิงก์จากกระเป๋าที่มี KUB จริง',true)
  button('ตรวจยอดอีกครั้ง',refresh);show('options');return
 }
 view=m
 msg('จาก '+from.slice(0,6)+'…'+from.slice(-4)+' ไป '+m.tx.to.slice(0,6)+'…'+m.tx.to.slice(-4))
 button(deploy?'เซ็นสร้างสัญญา':family?'เซ็นประทับตรา':'เซ็นบันทึกคะแนน',sign)
}
async function sign(){
 const before=view,provider=wallet,sender=from,session=revision
 valid(before&&!pending&&provider&&sender)
 const confirmIdentity=async()=>valid(await identity(provider)===sender&&provider===wallet&&session===revision,'กระเป๋าเปลี่ยน กรุณาตรวจใหม่')
 await confirmIdentity()
 const current=await read()
 if(before.stage!==current.stage||before.fee!==current.fee||before.tx.data!==current.tx?.data||
  before.tx.to!==current.tx?.to||before.price!==current.price||current.balance===null||
  BigInt(current.balance)<BigInt(current.price)*BigInt(Math.ceil(current.gas*1.2)))return refresh()
 await confirmIdentity()
 const tx={from:sender,to:current.tx.to,value:'0x0',data:current.tx.data,gasPrice:'0x'+BigInt(current.price).toString(16),
  gas:'0x'+Math.ceil(current.gas*1.2).toString(16),type:'0x0',chainId:'0x60'}
 // Do not ask a smart wallet to use the EOA gas limit for its outer relay.
 if(relayWallet||provider===kubProvider){delete tx.gas;delete tx.type;delete tx.chainId}
 store({stage:before.stage,from:sender})
 view=null
 msg(relayWallet?'เปิดแอป KUB Wallet เพื่อทวนและเซ็น แล้วกลับมาที่ Chrome':'ตรวจรายละเอียดและค่าแก๊สในกระเป๋า')
 const result=await provider.request({method:'eth_sendTransaction',params:[tx]})
 valid(hash(result),'ยังไม่พบแฮช ตรวจประวัติกระเป๋าก่อนส่งอีกครั้ง')
 store({...pending,hash:result})
 waiting()
 await refresh()
}
async function copy(button,value){
 try{await navigator.clipboard.writeText(value);text(button,'คัดลอกแล้ว')}
 catch{msg(value)}
}
async function init(){
 valid(family?/^fm[a-f0-9]{16}$/.test(id):/^[A-Z2-9]{18}$/.test(id),'รหัสไม่ถูกต้อง')
 try{
  const p=JSON.parse(localStorage.getItem(key))
  if(p&&['deploy','register'].includes(p.stage)&&addr(p.from)&&(!p.hash||hash(p.hash)))pending=p
 }catch{}
 text('factory',factory);text('pred',book)
 el('team').href='/team.html?id='+id+'#mainnet'
 el('ticket').href='/?express='+id
 el('manual').href='/book.html?id='+id
 el('metamask').href='https://link.metamask.io/dapp/'+share.slice(8)
 if(family){
  document.title='POSTWING สมุดสายตระกูล'
  document.querySelector('h1').textContent='สมุดสายตระกูล'
  text('two','ประทับตรา');text('team','กลับเกม ›');text('finish','กลับสมุดสะสม')
  el('team').href=el('ticket').href=document.querySelector('header a').href='/?merge=1'
  text('ticket','กลับไปผสมเพื่อน')
  show('manual',false);show('copy',false);show('metamask',false)
  text('how','เปิดผ่านบัญชีที่ผสมในเบราว์เซอร์เดิม')
  text('purpose','บันทึกรหัสพ่อแม่ ลูก แบบ สัดส่วน และรหัสผู้ค้นพบแบบนี้คนแรกบน KUB ถาวร ทุกคนยังเล่นฟรีได้ แม้ไม่ประทับตรา แต่ละรายการมีค่าแก๊สแม้ทำไม่สำเร็จ')
  el('source').href=el('source').href.replace('ExpressBook.sol','FamilyBook.sol')
  text('lookup-label','แฮชประทับตราจาก KUB Scan')
  show('discovery')
 }
 el('copy').onclick=()=>copy('copy',share)
 el('copy-address').onclick=()=>copy('copy-address',book)
 el('copy-hash').onclick=()=>copy('copy-hash',el('hash').textContent)
 el('disconnect').onclick=()=>run(async()=>{await wallet?.disconnect?.();changed();await refresh()})
 el('release').onclick=()=>run(async()=>{store(null);await refresh()})
 el('recover').onclick=()=>run(async()=>{
  const txHash=el('lookup').value.trim()
  valid(hash(txHash),'กรอกแฮชธุรกรรมที่ขึ้นต้นด้วย 0x')
  const {receipt}=await api('register',{txHash,address:book})
  valid(receipt.confirmed,'ยังยืนยันรายการจากแฮชนี้ไม่ได้');finish(receipt)
 })
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!busy&&!approved)run(refresh)})
 await refresh()
}
run(init)
