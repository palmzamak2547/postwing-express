import {t,WalletNotice} from './wallet-locale.js'
// Wallet requests only follow an explicit tap. Query parameters select a signed
// flight, never a recipient, transaction, RPC, pairing URI or callback.
const el=id=>document.getElementById(id)
const show=(id,yes=true)=>{el(id).hidden=!yes}
const text=(id,value)=>{el(id).textContent=value}
const factory='0x4e59b44847b379578588920cA78FbF26c0B4956C'
const params=new URLSearchParams(location.search)
// The postcard QR omits 0x so the complete ID fits in a 5-L symbol.
const stamp=params.has('stamp')||params.has('s')
const family=params.has('family')&&!stamp
const book=family||stamp?'0x5f3A9D5bbb5EFDd05d0aD44feF719FD679F49676':'0x8435fe6A346811e63311682833e77eE8A8E81B9A'
const sample='QXHAEQXDTMB8BCTA9J'
const id=stamp?(params.get('stamp')??'0x'+params.get('s')):family?params.get('family'):params.get('id')||sample
const relay=document.body.dataset.relay
const addr=x=>typeof x==='string'&&/^0x[a-f0-9]{40}$/i.test(x)
const hash=x=>typeof x==='string'&&/^0x[a-f0-9]{64}$/i.test(x)
const key='pw.kub.96.'+(stamp?'stamp.':family?'family2.':'')+id
const stampLink=token=>'/kub.html?stamp='+token
const share='https://postwing.vercel.app'+(stamp?stampLink(id):'/kub.html'+(id===sample?'':'?id='+encodeURIComponent(id)))
const valid=(x,msg=t('ข้อมูลไม่ตรงกับเกม ระบบหยุดไว้ก่อนส่งรายการ','Game data does not match. Nothing was sent.'))=>{if(!x)throw new WalletNotice(msg)}
const units=n=>{const x=BigInt(n);return Number(x)/1e18<.000001&&x>0n?'<0.000001 KUB':Number(x)/1e18+' KUB'}
const scan=h=>'https://kubscan.com/tx/'+h
let wallet,from,view,pending,busy=false,timer,approved,relayWallet=false,kubProvider,revision=0
const remembered='pw.kub.returning'
let polls=0,triedRestore=false,stampView,hybrid
function cardAction(name,fields){
 const node=el(name)
 node.onclick=async()=>{
  if(node.disabled||el('postcard').open)return
  const title=node.textContent
  node.disabled=true;node.textContent=t('กำลังวาด…','Drawing…')
  try{const {postcard}=await import('./receipt-card.js');await postcard(fields);node.textContent=title}
  catch{node.textContent=t('ลองอีกครั้ง','Try again')}
  finally{node.disabled=false}
 }
 show(name)
}
const injected=()=>kubProvider||window.ethereum
const android=/Android/i.test(navigator.userAgent)
function remember(enabled){
 try{if(enabled)localStorage.setItem(remembered,'1');else localStorage.removeItem(remembered)}catch{}
}
function launch(url='https://applink.kubwallet.com/'){
 // Android link goes only to KUB Wallet. No pairing key on a signing link.
 const target='intent://'+url.slice(8)+'#Intent;scheme=https;package=com.bbt.bitkubnext;end'
 if(android&&!document.hidden&&navigator.userActivation?.isActive){
  const a=document.createElement('a');a.href=target;a.click()
 }
 return target
}
const msg=(value='',error=false)=>{text('message',value);el('message').classList.toggle('error',error)}
const announce=event=>{
 const d=event.detail
 if(!kubProvider&&d?.info?.rdns==='com.kubwallet'&&typeof d.provider?.request==='function')kubProvider=d.provider
}
window.addEventListener('eip6963:announceProvider',announce)
window.dispatchEvent(new Event('eip6963:requestProvider'))
function store(p){
 pending=p;polls=0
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
 if(stamp)el('recipient').value=''
 remember(false)
 revision++;from=null;wallet=null;view=null;relayWallet=false
 show('who',false);show('disconnect',false);show('balance-line',false)
 if(!busy&&!pending&&!approved)run(refresh)
}
function failure(e){
 const declined=[4001,5000,5001,5002].includes(Number(e?.code))
 if(declined&&pending&&!pending.hash)store(null)
 const message=declined?t('ยกเลิกในกระเป๋าแล้ว','Cancelled in your wallet.'):e instanceof WalletNotice?e.message:t('เชื่อมต่อไม่ได้ ตรวจเครือข่ายหรือเปิดหน้านี้อีกครั้ง','Could not connect. Check your network or reopen the page.')
 view=null;show('pair',false);show('native',false)
 el('pair').removeAttribute('href');el('native').removeAttribute('href')
 if(pending)waiting()
 else if(stamp){show('recipient-review',false);show('change-recipient',false);show('cost',false);button(t('ตรวจอีกครั้ง','Try again'),refresh)}
 else{button(t('ตรวจอีกครั้ง','Try again'),refresh);show('options',!wallet)}
 msg(message,true)
}
async function run(fn){
 if(busy)return
 el('wallet-language').disabled=true;clearTimeout(timer);busy=true;el('next').disabled=true;el('recover').disabled=true
 el('next').setAttribute('aria-busy','true')
 try{await fn()}catch(e){failure(e)}
 finally{el('wallet-language').disabled=false;busy=false;el('next').disabled=false;el('recover').disabled=false;el('next').removeAttribute('aria-busy')}
}
async function api(action,rest={}){
 const r=await fetch('/api/post',{method:'POST',cache:'no-store',signal:AbortSignal.timeout(24000),
  headers:{'Content-Type':'application/json','X-Postwing':'1'},body:JSON.stringify({op:stamp?'stamp':family?'family':'express-book',id,action,...rest})})
 valid(r.ok,r.status===429?t('พักสักครู่แล้วตรวจอีกครั้ง','Wait a moment and try again.'):stamp||family?t('ตรวจแสตมป์ไม่ได้ ลองอีกครั้ง','Could not check this stamp. Try again.'):t('ตรวจคะแนนไม่ได้ ลองเปิดลิงก์ผลการเล่นเดิม','Could not verify your score. Open the original result link.'))
 const packet=await r.json()
 if(stamp&&packet.error)throw new WalletNotice(packet.error==='account'?t('เจ้าของเปลี่ยนแล้ว ตรวจอีกครั้ง','Ownership changed. Check again.'):
  packet.error==='input'?t('ตรวจที่อยู่ผู้รับ ต้องเป็นกระเป๋าอื่นบน KUB Mainnet','Check the address. Use another KUB Mainnet wallet.'):
  action==='quote'?t('ยังโอนไปที่อยู่นี้ไม่ได้ ตรวจเครือข่ายและกระเป๋าผู้รับ','Transfer unavailable. Check the network and recipient wallet.'):
  t('ยังตรวจ NFT ไม่ได้ ลองอีกครั้ง','Could not verify this NFT. Try again.'))
 if(family&&packet.error)throw new WalletNotice(packet.error==='guest'||packet.error==='unit'?t('เปิดลิงก์นี้ด้วยบัญชีและเบราว์เซอร์ที่ใช้ผสมตัวละคร','Use the same account and browser you used to merge.'):t('ยังตรวจข้อมูลลูกผสมไม่ได้ ลองอีกครั้ง','Could not verify this hybrid. Try again.'))
 return packet
}
function validateFamily(f,data){
 valid([f.left,f.right,f.recipe,f.discoverer].every(hash)&&Number.isInteger(f.variant)&&f.variant>=1&&f.variant<=5&&Number.isInteger(f.share)&&f.share>=30&&f.share<=70)
 if(!data)return
 const word=n=>n.toString(16).padStart(64,'0')
 valid(addr(from))
 const expected='0x1621d829'+[f.left,f.right,f.digest,f.recipe].map(v=>v.slice(2)).join('')+word(f.variant)+word(f.share)+f.discoverer.slice(2)+from.slice(2).padStart(64,'0')+word(288)+word(65)
 valid(data.length===842&&data.startsWith(expected)&&data.endsWith('0'.repeat(62)))
}
async function read(){
 if(stamp)return pending?stampView.check(pending):stampView.quote(from,view.to)
 const {mobile:m}=await api('mobile',from?{from}:{})
 valid(m&&m.stage!=='unavailable',t('ยังประเมินค่าธรรมเนียมไม่ได้ ลองตรวจอีกครั้ง','Could not estimate gas. Try again.'))
 valid(m.address===book&&m.factory===factory&&m.flight.id===id&&hash(m.flight.digest))
 if(family)validateFamily(m.flight,m.stage==='register'?m.tx?.data:null)
 else valid(m.flight.score>0)
 valid(['deploy','confirming','register','recorded'].includes(m.stage)||(family&&m.stage==='connect'&&!from&&!m.tx))
 if(m.stage==='register'||m.stage==='deploy'){
  const {tx}=m,deploy=m.stage==='deploy'
  valid(tx.to===(deploy?factory:book)&&tx.value==='0x0'&&/^0x[a-f0-9]+$/.test(tx.data))
  valid(BigInt(m.price)>0n&&m.gas>=21000&&m.gas<(family&&deploy?3500000:1000000)&&BigInt(m.fee)===BigInt(m.price)*BigInt(m.gas))
  if(!deploy&&!family)valid(tx.data.startsWith('0x56bd75d0'))
  if(deploy||id===sample){
   const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(tx.data))
   const checksum=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
   const creation=family?'36a3054c6c2bc0a0f0b7bdb75cd0cc02539126cf49ad4de5dfc73862534801aa':'2f6e77e6c68bfa60ed5927ff8327e9457a01859ce912d18e47ea613866ae6399'
   valid(checksum===(deploy?creation:'96578c8f21c6c10354fa0d26383e9472a300a72859223c2fb8e053d9a1c6eac4'))
  }
 }
 return m
}
async function identity(provider,connect=false){
 const accounts=await provider.request({method:connect?'eth_requestAccounts':'eth_accounts'})
 valid(addr(accounts?.[0]),t('เชื่อมกระเป๋าอีกครั้ง','Reconnect your wallet.'))
 let network=Number(await provider.request({method:'eth_chainId'}))
 if(network!==96&&connect){
  try{await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:'0x60'}]})}
  catch(e){
   if(Number(e.code)!==4902)throw e
   await provider.request({method:'wallet_addEthereumChain',params:[{chainId:'0x60',chainName:'KUB Mainnet',
    nativeCurrency:{name:'KUB',symbol:'KUB',decimals:18},rpcUrls:['https://rpc.bitkubchain.io'],blockExplorerUrls:['https://kubscan.com']}]})
  }
  network=Number(await provider.request({method:'eth_chainId'}))
 }
 valid(network===96,t('เลือก KUB Mainnet 96 ก่อนเซ็น','Switch to KUB Mainnet (96) before signing.'))
 return accounts[0].toLowerCase()
}
async function restore(){
 // Only a previously approved local session may bypass Connect. Never pair or sign here.
 triedRestore=true
 let provider,expired=false,limit
 const version=revision
 try{
  if(localStorage.getItem(remembered)!=='1')return false
  const resume=async()=>{
   const {openWallet}=await import('/kub-relay.js')
   if(expired)return
   provider=await openWallet(relay,null,()=>{if(wallet===provider)changed()},true)
   if(expired){provider?.detach?.();return}
   if(provider)return identity(provider)
   remember(false)
  }
  const address=await Promise.race([resume(),new Promise(resolve=>{limit=setTimeout(resolve,2200)})])
  if(!address||version!==revision||injected()?.request)return false
  wallet=provider;from=address;relayWallet=true
  return true
 }catch{return false}
 finally{expired=true;clearTimeout(limit);if(provider&&wallet!==provider)provider.detach?.()}
}
async function connect(){
 if(stamp&&!wallet&&!injected()?.request&&relay&&!triedRestore&&await restore())return refresh()
 msg(t('กำลังเชื่อมต่อกระเป๋า…','Connecting your wallet…'))
 const injection=injected()
 const useRelay=!injection?.request
 let provider=injection
 if(useRelay){
  valid(relay,t('คัดลอกลิงก์นี้ไปเปิดในแอปกระเป๋า','Open this link in your wallet browser.'))
  const {openWallet}=await import('/kub-relay.js')
  provider=await openWallet(relay,(url,native)=>{
   valid(url.startsWith('https://applink.kubwallet.com/wc?uri=')&&!url.includes('#'))
   show('next',false);show('options',false)
   el('pair').href=url;el('native').href=native;show('pair');show('native')
   msg(t('เปิดแอปแล้วกดอนุญาตให้เชื่อมต่อ จากนั้นกลับมาหน้านี้ ถ้าลิงก์หมดอายุ ให้โหลดหน้าเว็บใหม่','Approve the connection in the app, then return here. Reload the page if the link expires.'))
   launch(url)
  },()=>{if(wallet===provider)changed()})
 }
 show('pair',false);show('native',false)
 el('pair').removeAttribute('href');el('native').removeAttribute('href')
 const address=await identity(provider,true)
 wallet=provider;from=address;relayWallet=useRelay
 if(useRelay)remember(true)
 if(!useRelay)for(const name of ['accountsChanged','chainChanged','disconnect'])provider.on?.(name,()=>{if(wallet===provider)changed()})
 await refresh()
}
const pollDelay=()=>[2000,3000,4500,7500,12000][Math.min(polls++,4)]
function waitLater(){
 clearTimeout(timer)
 if(approved||document.hidden)return
 const delay=pollDelay()
 timer=setTimeout(()=>{if(!document.hidden&&!approved)run(refresh)},delay)
}
function waiting(){
 if(stamp){show('change-recipient',false);show('recipient-review',false);show('recipient-edit',false)}
 show('cost',false);show('release',true);show('options',false)
 show('pending',!!pending.hash)
 if(pending.hash)el('pending').href=scan(pending.hash)
 msg(pending.hash?t('รอให้ครบ 3 บล็อก เกมจะตรวจให้อัตโนมัติ','Waiting for 3 confirmations. We’ll check automatically.'):t('ตรวจประวัติในกระเป๋าก่อนทำต่อ อย่าเพิ่งส่งซ้ำ','Check your wallet history before continuing. Don’t send again yet.'))
 text('step',stamp?t('กำลังตรวจการโอน','Checking transfer…'):pending.stage==='deploy'?t('กำลังตรวจสัญญา','Checking contract…'):family?t('กำลังตรวจข้อมูลลูกผสม','Checking hybrid…'):t('กำลังตรวจคะแนน','Checking score…'))
 show('recovery',pending.stage==='register'&&!pending.hash)
 button(t('ตรวจสถานะ','Check status'),refresh);waitLater()
}
function progress(stage){
 const created=stage==='connect'||stage==='register'||stage==='recorded',recorded=stage==='recorded'
 for(const [name,done,active] of [['one',created,!created],['two',recorded,created&&!recorded]]){
  el(name).classList.toggle('done',done)
  if(active)el(name).setAttribute('aria-current','step');else el(name).removeAttribute('aria-current')
 }
 show('predicted',!created);show('factory-block',!created)
}
function finish(r){
 valid(r?.confirmed&&r.address===book&&hash(r.txHash)&&r.kind===(stamp?'transfer':'register')&&r.confirmations>=3)
 if(stamp)valid(pending&&r.id===id&&r.from.toLowerCase()===pending.from&&r.to===pending.to)
 if(family){
  valid(hash(r.child)&&(!hybrid||hybrid.digest===r.child))
  if(hybrid?.image)cardAction('proof-card',{id:r.child,image:hybrid.image})
  el('view-stamp').href=stampLink(r.child);show('view-stamp')
 }
 if(!family&&!stamp)cardAction('proof-card',{id,score:r.score,block:r.blockNumber})
 document.querySelector('.pass').classList.add('done')
 approved=true;store(null);clearTimeout(timer);progress('recorded')
 for(const name of ['next','release','pending','recovery','cost','options','details'])show(name,false)
 text('step',stamp?t('โอน NFT แล้ว','NFT sent'):family?t('สร้าง NFT แล้ว','NFT minted'):t('บันทึก ','Saved ')+r.score.toLocaleString('en-US')+t(' คะแนนแล้ว',' points'))
 msg(t('ยืนยันบน KUB Mainnet บล็อก #','Confirmed on KUB Mainnet at block #')+r.blockNumber)
 if(stamp){
  for(const k of ['stamp-card','stamp-data','change-recipient','recipient-review','recipient-edit','nft-note'])show(k,false)
  text('finish',t('ดูเจ้าของล่าสุด','Check latest owner'))
 }
 text('address',book);text('hash',r.txHash);el('scan').href=scan(r.txHash)
 el('finish').href=el('team').href=stamp?stampLink(id)+'&lang='+document.documentElement.lang:family?'/?merge=1':'/team.html?'+new URLSearchParams({id,address:book,tx:r.txHash})+'#mainnet'
 show('proof')
}
async function refresh(){
 msg(t('กำลังตรวจข้อมูลบน KUB','Checking KUB…'))
 view=null
 if(stamp){
  // Public NFT views need no session or wallet SDK. Restore on an explicit tap.
  return stampView.refresh({pending,wallet,from,relayWallet,hasWallet:!!(injected()?.request||relay)})
 }
 const m=await read()
 text('ticket',family?t('แบบที่ ','Type ')+m.flight.variant+'   '+m.flight.share+'% + '+(100-m.flight.share)+'%':m.flight.score.toLocaleString('en-US')+t(' คะแนน  ดูผลการเล่น ↗',' points  View score ↗'))
 if(family){
  hybrid=m.flight
  text('finder',m.flight.discoverer)
  if(/^data:image\/svg\+xml;base64,[a-z0-9+/]+=*$/i.test(m.flight.image)){
   el('preview-img').src=m.flight.image
   el('preview-img').alt=t('ขยายหรือย่อแสตมป์ ','Zoom stamp ')+m.flight.digest.slice(0,10)
   el('preview').onclick=()=>el('preview').setAttribute('aria-expanded',el('preview').getAttribute('aria-expanded')!=='true')
   show('preview')
  }
  el('view-stamp').href=stampLink(m.flight.digest)
  show('view-stamp',m.stage==='recorded')
 }
 progress(m.stage)
 if(m.receipt?.confirmed)return finish(m.receipt)
 if(['register','connect'].includes(m.stage)&&pending?.stage==='deploy')store(null)
 show('pending',false);show('release',false);show('options',false);show('recovery',false)
 if(m.stage==='recorded'||m.stage==='confirming'){
  show('cost',false)
  text('step',m.stage==='recorded'?(family?t('พบ NFT บน KUB แล้ว','NFT found on KUB'):t('บันทึกคะแนนบน KUB แล้ว','Score already saved on KUB')):t('พบสัญญาแล้ว','Contract found'))
  if(m.stage==='recorded'&&pending?.stage==='register'&&pending.hash){
   const {receipt}=await api('register',{txHash:pending.hash,address:book})
   if(receipt.confirmed)return finish(receipt)
  }
  msg(t('กำลังตรวจการยืนยัน ไม่ต้องส่งซ้ำ','Checking confirmations. Don’t send again.'))
  show('recovery',m.stage==='recorded')
  button(t('ตรวจสถานะ','Check status'),refresh);waitLater();return
 }
 if(pending){
  waiting();return
 }
 if(!wallet&&!injected()?.request&&relay&&!triedRestore&&await restore())return refresh()
 const deploy=m.stage==='deploy'
 text('step',deploy?(family?t('สร้างคอลเลกชัน NFT','Create NFT collection'):t('สร้างสัญญาสำหรับบันทึกคะแนน','Create a score contract')):family?t('สร้าง NFT ของลูกผสม','Mint your stamp'):t('บันทึกคะแนนจากเกม','Save your score'))
 show('cost',!!m.fee);if(m.fee)text('gas',units(m.fee));show('balance-line',!!from);show('who',!!from)
 show('disconnect',!!wallet&&relayWallet)
 if(!wallet){
  const hasWallet=injected()?.request
  msg(deploy?t('ครั้งแรกต้องเซ็น 2 ครั้ง ครั้งแรกสร้างสัญญาให้ทีม ครั้งที่สองบันทึกคะแนน','Two signatures are needed the first time. Create the team contract, then sign again to save the score.'):t('ทีมสร้างสัญญาแล้ว เหลือเซ็นเพื่อบันทึกคะแนน','Your team has a contract. Sign once to save your score.'))
  if(family)msg(deploy?t('ครั้งแรกของทีม เซ็นสร้างคอลเลกชันก่อน แล้วเซ็นอีกครั้งเพื่อรับ NFT มีค่าธรรมเนียมทั้งสองครั้ง','Create the collection once for the team. Then mint your stamp. Each step costs gas.'):t('เลือกกระเป๋าที่จะรับแสตมป์ มีค่าธรรมเนียมเมื่อสร้าง NFT','Connect the wallet that will receive your stamp. Minting costs gas.'))
  if(hasWallet||relay)button(kubProvider||!hasWallet?t('เชื่อม KUB Wallet','Connect KUB Wallet'):t('เชื่อมกระเป๋า','Connect wallet'),connect)
  else show('next',false)
  show('options',!hasWallet&&!relay)
  return
 }
 valid(m.balance!==null,t('บัญชีเปลี่ยน กรุณาตรวจใหม่','Account changed. Check again.'))
 text('account',from);text('balance',units(m.balance))
 const minimum=BigInt(m.price)*BigInt(Math.ceil(m.gas*1.2))
 if(BigInt(m.balance)<minimum){
  msg(t('ยอด KUB ไม่พอจ่ายค่าธรรมเนียมรวมส่วนเผื่อ 20% ให้ใช้กระเป๋าที่มี KUB บน Mainnet','Not enough KUB for gas plus a 20% buffer. Use a wallet with KUB on Mainnet.'),true)
  button(t('ตรวจยอดอีกครั้ง','Check balance again'),refresh);show('options');return
 }
 view=m
 msg(family&&!deploy?t('กระเป๋าที่จะรับ NFT ','Mint to ')+from:t('จาก ','From ')+from.slice(0,6)+'…'+from.slice(-4)+t(' ไป ',' to ')+m.tx.to.slice(0,6)+'…'+m.tx.to.slice(-4))
 button(deploy?t('เซ็นสร้างสัญญา','Sign to create contract'):family?t('สร้าง NFT ในกระเป๋าฉัน','Mint NFT to my wallet'):t('เซ็นบันทึกคะแนน','Sign to save score'),sign)
}
// A mobile OS may suspend Chrome before the wallet returns its reply. On resume
// race the pending reply with a verified, read-only chain result. Never replay a send.
async function sendViaApp(provider,request,sent){
 let timer,checking=false,resolveStatus,done=false
 const recovered=new Promise(resolve=>{resolveStatus=resolve})
 const resume=()=>{
  clearTimeout(timer)
  if(document.hidden||done)return
  const check=async()=>{
   if(checking||done||document.hidden||!pending||pending.hash)return
   checking=true
   try{
    const m=await read()
    if(done||!pending)return
    if(m.stage==='recorded'||(pending.stage==='deploy'&&m.stage==='register'))return resolveStatus({status:m})
   }catch{/* A temporary RPC failure never authorizes a second request. */}
   finally{checking=false}
   if(!done&&!document.hidden)timer=setTimeout(check,pollDelay())
  }
  timer=setTimeout(check,500)
 }
 document.addEventListener('visibilitychange',resume)
 try{return await Promise.race([provider.request(request,sent).then(result=>({result})),recovered])}
 finally{done=true;clearTimeout(timer);document.removeEventListener('visibilitychange',resume)}
}
async function sign(){
 const before=view,provider=wallet,sender=from,session=revision
 valid(before&&!pending&&provider&&sender)
 const confirmIdentity=async()=>valid(await identity(provider)===sender&&provider===wallet&&session===revision,t('กระเป๋าเปลี่ยน กรุณาตรวจใหม่','Wallet changed. Check again.'))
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
 store({stage:before.stage,from:sender,...stamp?{to:current.to,after:current.head}:{}})
 view=null
 if(stamp)show('change-recipient',false)
 msg(relayWallet?t('เปิด KUB Wallet ตรวจค่าธรรมเนียมและเซ็นรายการ จากนั้นกลับมาที่ Chrome','Open KUB Wallet, review the gas fee and sign. Then return to Chrome.'):t('ตรวจรายละเอียดและค่าธรรมเนียมในกระเป๋า','Review the details and gas fee in your wallet.'))
 const request={method:'eth_sendTransaction',params:[tx]}
 let reply
 const sent=()=>{
  if(session!==revision||provider!==wallet)return
  el('recheck').href=location.href;show('recheck')
  if(android){
   show('next',false)
   el('resume').href=launch();show('resume')
  }
 }
 try{reply=relayWallet?await sendViaApp(provider,request,sent):{result:await provider.request(request)}}
 finally{show('resume',false);show('recheck',false)}
 if(reply.status?.receipt?.confirmed)return finish(reply.status.receipt)
 if(reply.status)return refresh()
 const {result}=reply
 valid(hash(result),t('ยังไม่พบรหัสธุรกรรม ตรวจประวัติในกระเป๋าก่อนส่งซ้ำ','Transaction hash unavailable. Check your wallet history before trying again.'))
 store({...pending,hash:result})
 waiting()
 await refresh()
}
async function copy(button,value){
 try{await navigator.clipboard.writeText(value);text(button,t('คัดลอกแล้ว','Copied'))}
 catch{msg(value)}
}
async function init(){
 valid(stamp?hash(id)&&!family:family?/^fm[a-f0-9]{16}$/.test(id):/^[A-Z2-9]{18}$/.test(id),t('รหัสไม่ถูกต้อง','Invalid ID'))
 try{
  const p=JSON.parse(localStorage.getItem(key))
  if(p&&addr(p.from)&&(!p.hash||hash(p.hash))&&(stamp?p.stage==='transfer'&&addr(p.to)&&Number.isSafeInteger(p.after)&&p.after>0:['deploy','register'].includes(p.stage)))pending=p
 }catch{}
 text('factory',factory);text('pred',book)
 el('team').href='/team.html?id='+id+'#mainnet'
 el('ticket').href='/?express='+id
 el('manual').href='/book.html?id='+id
 el('metamask').href='https://link.metamask.io/dapp/'+share.slice(8)
 if(family||stamp){
  document.title=t('POSTWING แสตมป์ NFT','POSTWING NFT stamp')
  document.querySelector('h1').textContent=t('แสตมป์ NFT','NFT stamp')
  text('one',t('สร้างคอลเลกชัน','Collection'));text('two',t('สร้าง NFT','Mint NFT'));text('team',t('กลับเกม ›','Back to game ›'));text('finish',t('กลับสมุดสะสม','Back to hybrids'))
  el('team').href=el('ticket').href=document.querySelector('header a').href='/?merge=1'
  text('ticket',t('กลับไปผสมตัวละคร','Back to merge'))
  text('two',t('สร้างแสตมป์','Mint stamp'))
  show('manual',false);show('copy',stamp);show('metamask',stamp)
  text('how',t('เปิดด้วยบัญชีและเบราว์เซอร์ที่ผสมตัวละครนี้','Open this page in the same browser and account you used to merge.'))
  text('purpose',t('KUB จะเผยแพร่รหัสพ่อแม่ ลูก แบบที่ได้ สัดส่วน และรหัสคนแรกที่พบแบบนี้อย่างถาวร เล่นได้ฟรีโดยไม่ต้องบันทึกลง KUB ถ้าส่งรายการอาจเสียค่าธรรมเนียมแม้รายการล้มเหลว','Saving to KUB makes the parents’ IDs, hybrid ID, type, traits and first discoverer ID permanently public. Playing is free. Recording costs gas even if a transaction fails.'))
  el('source').href=el('source').href.replace('ExpressBook.sol','FamilyBook.sol')
  text('lookup-label',t('รหัสธุรกรรมบันทึกลูกผสมจาก KUB Scan','Hybrid transaction hash from KUB Scan'))
  show('discovery');show('nft-note')
 }
 if(stamp){
  document.querySelector('ol').hidden=true
  show('details',false)
  show('ticket',false)
  text('how',t('เปิดลิงก์นี้ในเบราว์เซอร์ของกระเป๋าเพื่อโอน NFT','To send this NFT, open this link in your wallet browser.'))
  const {stampController}=await import('./stamp-view.js')
  stampView=stampController({id,book,share,cardAction,api,el,msg,show,text,valid,addr,hash,units,copy,run,button,refresh,connect,finish,waiting,sign,setView:m=>{view=m}})
 }
 el('copy').onclick=()=>copy('copy',share)
 el('copy-address').onclick=()=>copy('copy-address',book)
 el('copy-hash').onclick=()=>copy('copy-hash',el('hash').textContent)
 el('disconnect').onclick=()=>run(async()=>{await wallet?.disconnect?.();changed();await refresh()})
 el('release').onclick=()=>run(async()=>{store(null);await refresh()})
 el('recover').onclick=()=>run(async()=>{
  const txHash=el('lookup').value.trim()
  valid(hash(txHash),t('กรอกรหัสธุรกรรมที่ขึ้นต้นด้วย 0x','Enter the transaction hash starting with 0x.'))
  const {receipt}=await api('register',{txHash,address:book})
  valid(receipt.confirmed,t('ยังยืนยันรายการจากรหัสนี้ไม่ได้','Could not verify this transaction yet.'));finish(receipt)
 })
 // Load the wallet adapter only for explicit connections and known returning sessions.
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearTimeout(timer);return}
  polls=0
  if(!busy&&!approved&&(!stamp||pending||!view))run(refresh)
 })
 await refresh()
}
run(init)
