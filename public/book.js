import {t,WalletNotice} from './wallet-locale.js'
// Plain EIP-1193. No imported wallet keys, relayer, token approval, or auto-send.
const el=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
const id=query.get('id')||'QXHAEQXDTMB8BCTA9J'
const hash=v=>typeof v==='string'&&/^0x[0-9a-f]{64}$/i.test(v)
const address=v=>typeof v==='string'&&/^0x[0-9a-f]{40}$/i.test(v)
const addressInput=()=>el('address').value.trim()
const toHex=n=>'0x'+n.toString(16)
const txLink=tx=>'https://kubscan.com/tx/'+tx
const key='pw.book.'+id
let data,state={},intent=null,busy=false
try{state=JSON.parse(localStorage.getItem(key))||{}}catch{}
function save(){
 try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
}
function requireIt(ok,message){if(!ok)throw new WalletNotice(message)}
function notice(message='',error=false){
 el('notice').textContent=message
 el('notice').className=error?'error':''
 if(message)el('notice').scrollIntoView({block:'nearest'})
}
function link(url,label){
 const a=document.createElement('a')
 a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label+' ↗'
 return a
}
function field(parent,label,value,copy=false){
 const b=document.createElement('b'),c=document.createElement('code')
 b.textContent=label;c.textContent=value
 parent.append(b,c)
 if(copy){
  const btn=document.createElement('button')
  btn.className='minor';btn.textContent=t('คัดลอก','Copy')
  btn.onclick=async()=>{
   try{await navigator.clipboard.writeText(String(value));btn.textContent=t('คัดลอกแล้ว','Copied')}
   catch{const r=document.createRange();r.selectNodeContents(c);getSelection().removeAllRanges();getSelection().addRange(r);btn.textContent=t('เลือกข้อความแล้ว','Text selected')}
  }
  parent.append(btn)
 }
}
async function api(action,params={}){
 const response=await fetch('/api/post',{method:'POST',credentials:'same-origin',cache:'no-store',
  headers:{'Content-Type':'application/json','X-Postwing':'1'},signal:AbortSignal.timeout(16000),
  body:JSON.stringify({op:'express-book',action,id,...params})})
 const r=await response.json()
 requireIt(response.ok&&!r.error,r.error==='rate'?t('ตรวจบ่อยเกินไป พักหนึ่งนาทีแล้วลองอีกครั้ง','Too many checks. Wait a minute and try again.'):t('ตรวจคะแนนไม่ได้ ลองเปิดผลการเล่นอีกครั้งหรือใช้คะแนนรอบงาน','Could not verify the score. Reopen the result or use the event score.'))
 return r
}
function reportError(e){
 const text=e.code===4001?t('ยกเลิกคำขอในกระเป๋าแล้ว','Cancelled in wallet.'):
  e.code===-32000?t('ประเมินไม่ได้ ตรวจยอดแก๊สและสถานะสัญญาอีกครั้ง','Gas estimate unavailable. Check your balance and contract status.'):
  e instanceof WalletNotice?e.message:t('ตรวจไม่สำเร็จ เช็กอินเทอร์เน็ต เครือข่าย และประวัติกระเป๋าก่อนทำรายการอีกครั้ง','Check your connection, network and wallet history before trying again.')
 notice(text,true)
}
function action(button,fn){
 el(button).onclick=async()=>{
  if(busy)return
  el('wallet-language').disabled=true;busy=true;el(button).setAttribute('aria-busy','true')
  try{notice();await fn()}catch(e){reportError(e)}
  finally{el('wallet-language').disabled=false;el(button).removeAttribute('aria-busy');busy=false}
 }
}
function clearReview(){intent=null;el('preview').hidden=true}
function invalidate(){
 clearReview()
 el('verified').hidden=true
 el('prepare-register').disabled=true
 el('contract-state').textContent=''
 el('prepare-deploy').disabled=!!addressInput()||!!state.deploy||!!state.register
}
function showPending(kind){
 const entry=state[kind],box=el(kind+'-pending')
 box.replaceChildren()
 if(!hash(entry?.txHash))return
 const msg=document.createElement('p')
 msg.textContent=t('ส่งรายการแล้ว เก็บรหัสนี้ไว้ รอยืนยันครบ 3 บล็อกแล้วกดตรวจอีกครั้ง','Transaction sent. Keep this hash and check after 3 confirmations.')
 const check=document.createElement('button')
 check.id='poll-'+kind;check.textContent=t('ตรวจรายการอีกครั้ง','Check transaction')
 box.append(msg,link(txLink(entry.txHash),entry.txHash),check)
 action(check.id,()=>verify(kind,entry.txHash,entry.address))
 el('prepare-'+kind).disabled=true
}
async function status(){
 const addr=addressInput()
 requireIt(address(addr),t('ใส่ที่อยู่สัญญา KUB 0x ตามด้วยเลขฐานสิบหก 40 ตัว','Enter a contract address starting with 0x followed by 40 hexadecimal characters.'))
 const {status:s}=await api('status',{address:addr})
 requireIt(addressInput()===addr,t('ที่อยู่เปลี่ยนไป กรุณาตรวจอีกครั้ง','Address changed. Check again.'))
 requireIt(s.valid,s.status==='offline'?t('ติดต่อ KUB ไม่ได้ ยังไม่ควรส่งรายการ','KUB is unavailable. Don’t send yet.'):t('ที่อยู่นี้ไม่ใช่สัญญา ExpressBook รุ่นที่เกมรองรับ','No matching ExpressBook contract at this address.'))
 el('contract-state').replaceChildren(link(s.url,s.address))
 el('contract-state').append(s.recorded?t(' บันทึกคะแนนแล้ว ',' Score saved. ')+s.score+t(' คะแนน',' points')+(s.holder?t(' ตราซองทอง USDT',' USDT gold seal'):''):t(' โค้ดสัญญาตรงกัน',' Contract verified'))
 state.address=s.address;save()
 el('prepare-register').disabled=!!s.recorded||!!state.register||!!state.deploy
 el('prepare-deploy').disabled=true
 return s
}
async function verify(kind,txHash,addr,quiet=false){
 requireIt(hash(txHash),t('ใส่แฮชธุรกรรม 0x ตามด้วยเลขฐานสิบหก 64 ตัว','Enter a transaction hash starting with 0x followed by 64 hexadecimal characters.'))
 if(kind==='register')requireIt(address(addr),t('ใส่ที่อยู่สัญญาก่อนตรวจคะแนน','Enter the contract address to check this score.'))
 const {receipt:r}=await api(kind,{txHash,address:addr})
 if(!r.confirmed){
  if(r.status==='invalid'&&state[kind]?.txHash===txHash&&!el('dismiss-'+kind)){
   const reset=document.createElement('button')
   reset.id='dismiss-'+kind;reset.className='minor'
   reset.textContent=t('ตรวจประวัติแล้ว หยุดติดตามรายการนี้','I checked my wallet. Stop tracking this transaction.')
   el(kind+'-pending').append(reset)
   action(reset.id,()=>{
    delete state[kind];save();showPending(kind)
    el('address').readOnly=false;invalidate()
    notice(t('หยุดติดตามบนเครื่องแล้ว ธุรกรรมบนเชนยังคงเดิม ตรวจ KUB Scan ก่อนส่งใหม่','Stopped tracking on this device. The transaction is unchanged. Check KUB Scan before trying again.'))
   })
  }
  if(!quiet)notice(r.status==='pending'?t('ยังรอการยืนยัน ตรวจซ้ำได้โดยไม่ต้องส่งใหม่','Waiting for confirmation. Check again without resending.'):r.status==='offline'?t('ติดต่อเครือข่ายไม่ได้ ลองตรวจอีกครั้งภายหลัง','Network unavailable. Try again later.'):t('ธุรกรรมไม่ตรงกับใบนี้หรือสัญญารุ่นนี้ ตรวจที่ KUB Scan ก่อนทำต่อ','Transaction does not match this score or contract. Check KUB Scan first.'),r.status!=='pending')
  return false
 }
 clearReview()
 el('address').value=state.address=r.address
 el('address').readOnly=false
 delete state[kind]
 state[kind+'Hash']=r.txHash;save();showPending(kind)
 if(kind==='deploy'){
  el('deploy-pending').replaceChildren(link(r.url,t('สร้างสัญญาแล้ว','Contract created')))
  el('new').open=false
  await status()
  notice(t('สร้างสัญญาแล้ว ทำขั้นที่ 2 เพื่อบันทึกคะแนนจากเกม','Contract created. Continue to step 2 to save your score.'))
 }else{
  el('prepare-register').disabled=true
  const box=el('evidence');box.replaceChildren()
  field(box,'Contract address',r.address,true)
  field(box,t('ธุรกรรมจากเกม tx hash','Game transaction hash'),r.txHash,true)
  field(box,t('คะแนน บล็อก','Score and block'),r.score+' #'+r.blockNumber+(r.holder?t(' ซองทอง USDT',' USDT gold seal'):''))
  const url=new URL('/book.html',location.origin)
  url.searchParams.set('id',id);url.searchParams.set('address',r.address);url.searchParams.set('tx',r.txHash)
  setTeamLinks(url.searchParams)
  field(box,t('ลิงก์ตรวจผล','Verification link'),url.href,true)
  box.append(document.createElement('hr'),link(r.url,t('เปิดธุรกรรม KUB Scan','View transaction on KUB Scan')))
  el('verified').hidden=false
  if(!quiet)el('verified').scrollIntoView({block:'start'})
 }
 return true
}
async function identity(provider,connect){
 const chain=await provider.request({method:'eth_chainId'})
 requireIt(Number(chain)===96,t('เลือก KUB Mainnet 96 ในกระเป๋าก่อนทำรายการ','Select KUB Mainnet (96) in your wallet.'))
 const accounts=await provider.request({method:connect?'eth_requestAccounts':'eth_accounts'})
 requireIt(address(accounts[0]),t('เชื่อมต่อบัญชีที่ต้องการใช้','Connect the account you want to use.'))
 return accounts[0]
}
const kub=wei=>String(wei/10n**18n)+'.'+String(wei%10n**18n).padStart(18,'0').replace(/0+$/,'').padEnd(1,'0')+' KUB'
async function prepare(kind){
 clearReview()
 const deploy=kind==='deploy',provider=window.ethereum
 requireIt(!state.register&&!state.deploy,t('มีรายการรอยืนยันอยู่ โปรดตรวจรายการเดิมก่อน','A transaction is pending. Check it first.'))
 requireIt(provider?.request,t('เปิดลิงก์นี้ในเบราว์เซอร์กระเป๋า EVM เช่น MetaMask แล้วเลือก KUB Mainnet (96)','Open this link in a wallet browser such as MetaMask and select KUB Mainnet (96).'))
 const from=await identity(provider,true)
 const addr=addressInput()
 if(deploy)requireIt(!addr,t('ตรวจสัญญาที่มีอยู่ก่อนสร้างใหม่','Check the existing contract before creating a new one.'))
 else requireIt(!(await status()).recorded,t('บันทึกคะแนนนี้แล้ว ไม่ต้องส่งซ้ำ','Score already saved. Don’t send again.'))
 const bytecode=deploy?data.deploy.data:data.registration.data
 const tx={from,...(deploy?{}:{to:addr}),data:bytecode,value:'0x0',chainId:'0x60',type:'0x0'}
 const rpc=(method,params)=>provider.request({method,params})
 const price=BigInt(await rpc('eth_gasPrice',[]))
 requireIt(price>0n,t('ยังตรวจค่าธรรมเนียมไม่ได้','Gas price unavailable.'))
 tx.gasPrice=toHex(price)
 const [estimate,balance]=await Promise.all([rpc('eth_estimateGas',[tx]),rpc('eth_getBalance',[from,'latest'])])
 const gas=BigInt(estimate),limit=(gas*12n+9n)/10n
 requireIt(gas>=21000n&&limit<5000000n&&addressInput()===addr,t('ค่าประมาณหรือที่อยู่เปลี่ยน กรุณาตรวจใหม่','Estimate or address changed. Check again.'))
 tx.gas=toHex(limit)
 const box=el('review');box.replaceChildren()
 el('headline').textContent=deploy?t('ตรวจรายการสร้างสัญญา','Review contract creation'):t('ตรวจรายการบันทึก ','Review score of ')+data.flight.score+t(' คะแนน',' points')
 field(box,t('KUB Mainnet 96  จาก','KUB Mainnet 96  From'),from)
 field(box,deploy?t('สร้างสัญญา รหัสไบต์โค้ด','Contract creation code hash'):t('ถึงสัญญา','To contract'),deploy?data.deploy.initHash:addr)
 field(box,t('มูลค่าโอน','Transfer amount'),'0 KUB 0 USDT')
 field(box,t('ค่าธรรมเนียมโดยประมาณ','Estimated gas fee'),kub(gas*price))
 field(box,t('วงเงินค่าธรรมเนียมที่ขอ (เผื่อ 20%)','Gas limit in KUB (20% buffer)'),kub(limit*price))
 field(box,t('ยอดในกระเป๋า','Wallet balance'),kub(BigInt(balance)))
 el('confirm').disabled=BigInt(balance)<limit*price
 if(el('confirm').disabled)field(box,t('ยอด KUB ไม่พอสำหรับวงเงินที่ขอ','Not enough KUB to cover gas'),t('ยังไม่ส่งรายการ','Nothing sent'))
 intent={kind,provider,tx,addr,expires:Date.now()+90000}
 el('preview').hidden=false;el('preview').scrollIntoView({block:'nearest'})
}
async function send(){
 const entry=intent
 requireIt(entry&&Date.now()<entry.expires,t('ข้อมูลค่าธรรมเนียมหมดอายุ กรุณาประเมินใหม่','Gas estimate expired. Get a new estimate.'))
 const {kind,provider,tx,addr}=entry
 const account=await identity(provider,false)
 requireIt(account.toLowerCase()===tx.from.toLowerCase()&&addressInput()===addr&&provider===window.ethereum,t('กระเป๋าหรือที่อยู่เปลี่ยน กรุณาตรวจใหม่','Wallet or address changed. Check again.'))
 if(kind==='register')requireIt(!(await status()).recorded,t('บันทึกคะแนนนี้แล้ว','Score already saved.'))
 requireIt(intent===entry&&Date.now()<entry.expires&&!state[kind],t('กรุณาตรวจรายการอีกครั้ง','Review the transaction again.'))
 clearReview()
 const txHash=await provider.request({method:'eth_sendTransaction',params:[tx]})
 requireIt(hash(txHash),t('ตรวจแฮชในประวัติกระเป๋าก่อนทำรายการอื่น','Check your wallet history for the transaction hash before continuing.'))
 state[kind]={txHash,address:addr};const stored=save()
 el('address').readOnly=true
 showPending(kind)
 notice(stored?t('กระเป๋าส่งรายการแล้ว รอการยืนยัน','Sent. Waiting for confirmation.'):t('เครื่องนี้จำข้อมูลไม่ได้ เก็บแฮชรายการและอย่าเพิ่งปิดหน้า','This device can’t store the hash. Save it and keep this page open.'))
 await verify(kind,txHash,addr)
}
function setTeamLinks(params){
 for(const a of document.querySelectorAll('a[href^="/team.html"]'))a.href='/team.html?'+params.toString()+'#mainnet'
}
async function init(){
 requireIt(/^[A-Z2-9]{18}$/.test(id),t('รหัสผลการเล่นไม่ถูกต้อง','Invalid score ID'))
 setTeamLinks(new URLSearchParams({id}))
 data=await api('prepare')
 el('score').textContent=data.flight.score.toLocaleString('en-US')+t(' คะแนน จากบล็อก #',' points from block #')+data.flight.block
 el('digest').textContent=data.flight.digest
 el('ticket').href='/?express='+id
 el('mobile-wallet').href='/kub.html?id='+id
 const addr=query.get('address')||state.address||data.saved?.address
 const receipt=query.get('tx')||state.registerHash||data.saved?.txHash
 if(address(addr))el('address').value=addr
 el('flight').hidden=false
 el('address').addEventListener('input',invalidate)
 invalidate()
 action('check',async()=>{invalidate();await status()})
 action('cancel',clearReview)
 action('prepare-deploy',()=>prepare('deploy'))
 action('prepare-register',()=>prepare('register'))
 action('confirm',send)
 for(const kind of ['deploy','register']){
  action('find-'+kind,()=>verify(kind,el('hash').value.trim(),addressInput()))
  if(hash(state[kind]?.txHash)){el('address').readOnly=true;showPending(kind)}
 }
 if(address(addr)){
  await status()
  if(hash(receipt))await verify('register',receipt,addr,true)
 }
}
init().catch(e=>{
 if(el('flight').hidden){el('score').textContent=t('ตรวจคะแนนไม่ได้ ลองเปิดคะแนนรอบงาน','Could not check score. Open the event score.');el('score').append(' ',link('/book.html',t('ลองอีกครั้ง','Try again')))}
 else reportError(e)
})
