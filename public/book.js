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
function requireIt(ok,message){if(!ok)throw new Error(message)}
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
  btn.className='minor';btn.textContent='คัดลอก'
  btn.onclick=async()=>{
   try{await navigator.clipboard.writeText(String(value));btn.textContent='คัดลอกแล้ว'}
   catch{const r=document.createRange();r.selectNodeContents(c);getSelection().removeAllRanges();getSelection().addRange(r);btn.textContent='เลือกข้อความแล้ว'}
  }
  parent.append(btn)
 }
}
async function api(action,params={}){
 const response=await fetch('/api/post',{method:'POST',credentials:'same-origin',cache:'no-store',
  headers:{'Content-Type':'application/json','X-Postwing':'1'},signal:AbortSignal.timeout(16000),
  body:JSON.stringify({op:'express-book',action,id,...params})})
 const r=await response.json()
 requireIt(response.ok&&!r.error,r.error==='rate'?'ตรวจบ่อยเกินไป พักหนึ่งนาทีแล้วลองอีกครั้ง':'ตรวจใบส่งไม่ได้ ลองเปิดใบเดิมอีกครั้งหรือใช้ใบวันงาน')
 return r
}
function reportError(e){
 const text=e.code===4001?'ยกเลิกคำขอในกระเป๋าแล้ว':
  e.code===-32000?'ประเมินไม่ได้ ตรวจยอดแก๊สและสถานะสัญญาอีกครั้ง':
  /^[ก-๙]/.test(e.message)?e.message:'ตรวจไม่สำเร็จ เช็กอินเทอร์เน็ต เครือข่าย และประวัติกระเป๋าก่อนทำรายการอีกครั้ง'
 notice(text,true)
}
function action(button,fn){
 el(button).onclick=async()=>{
  if(busy)return
  busy=true;el(button).setAttribute('aria-busy','true')
  try{notice();await fn()}catch(e){reportError(e)}
  finally{el(button).removeAttribute('aria-busy');busy=false}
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
 msg.textContent='ส่งคำขอแล้ว เก็บแฮชนี้ไว้ รอครบ 3 การยืนยันแล้วกดตรวจอีกครั้ง'
 const check=document.createElement('button')
 check.id='poll-'+kind;check.textContent='ตรวจรายการอีกครั้ง'
 box.append(msg,link(txLink(entry.txHash),entry.txHash),check)
 action(check.id,()=>verify(kind,entry.txHash,entry.address))
 el('prepare-'+kind).disabled=true
}
async function status(){
 const addr=addressInput()
 requireIt(address(addr),'ใส่ที่อยู่สัญญา KUB 0x ตามด้วยเลขฐานสิบหก 40 ตัว')
 const {status:s}=await api('status',{address:addr})
 requireIt(addressInput()===addr,'ที่อยู่เปลี่ยนไป กรุณาตรวจอีกครั้ง')
 requireIt(s.valid,s.status==='offline'?'ติดต่อ KUB ไม่ได้ ยังไม่ควรส่งรายการ':'ไม่พบโค้ด ExpressBook รุ่นที่ถูกต้องที่ที่อยู่นี้')
 el('contract-state').replaceChildren(link(s.url,s.address))
 el('contract-state').append(s.recorded?' บันทึกใบนี้แล้ว '+s.score+' คะแนน'+(s.holder?' ตราซองทอง USDT':''):' โค้ดสัญญาตรงกัน')
 state.address=s.address;save()
 el('prepare-register').disabled=!!s.recorded||!!state.register||!!state.deploy
 el('prepare-deploy').disabled=true
 return s
}
async function verify(kind,txHash,addr,quiet=false){
 requireIt(hash(txHash),'ใส่แฮชธุรกรรม 0x ตามด้วยเลขฐานสิบหก 64 ตัว')
 if(kind==='register')requireIt(address(addr),'ใส่ที่อยู่สัญญาก่อนตรวจคะแนน')
 const {receipt:r}=await api(kind,{txHash,address:addr})
 if(!r.confirmed){
  if(r.status==='invalid'&&state[kind]?.txHash===txHash&&!el('dismiss-'+kind)){
   const reset=document.createElement('button')
   reset.id='dismiss-'+kind;reset.className='minor'
   reset.textContent='ตรวจประวัติแล้ว เลิกรอรายการนี้'
   el(kind+'-pending').append(reset)
   action(reset.id,()=>{
    delete state[kind];save();showPending(kind)
    el('address').readOnly=false;invalidate()
    notice('หยุดติดตามบนเครื่องแล้ว ธุรกรรมบนเชนยังคงเดิม ตรวจ KUB Scan ก่อนส่งใหม่')
   })
  }
  if(!quiet)notice(r.status==='pending'?'ยังรอการยืนยัน ตรวจซ้ำได้โดยไม่ต้องส่งใหม่':r.status==='offline'?'โหนดไม่ตอบ ลองตรวจอีกครั้งภายหลัง':'ธุรกรรมไม่ตรงกับใบนี้หรือสัญญารุ่นนี้ ตรวจที่ KUB Scan ก่อนทำต่อ',r.status!=='pending')
  return false
 }
 clearReview()
 el('address').value=state.address=r.address
 el('address').readOnly=false
 delete state[kind]
 state[kind+'Hash']=r.txHash;save();showPending(kind)
 if(kind==='deploy'){
  el('deploy-pending').replaceChildren(link(r.url,'สร้างสัญญาแล้ว'))
  el('new').open=false
  await status()
  notice('สร้างสัญญาแล้ว ทำขั้นที่ 2 เพื่อบันทึกคะแนนจากเกม')
 }else{
  el('prepare-register').disabled=true
  const box=el('evidence');box.replaceChildren()
  field(box,'Contract address',r.address,true)
  field(box,'ธุรกรรมจากเกม tx hash',r.txHash,true)
  field(box,'คะแนน บล็อก',r.score+' #'+r.blockNumber+(r.holder?' ซองทอง USDT':''))
  const url=new URL('/book.html',location.origin)
  url.searchParams.set('id',id);url.searchParams.set('address',r.address);url.searchParams.set('tx',r.txHash)
  setTeamLinks(url.searchParams)
  field(box,'ลิงก์ตรวจผล',url.href,true)
  box.append(document.createElement('hr'),link(r.url,'เปิดธุรกรรม KUB Scan'))
  el('verified').hidden=false
  if(!quiet)el('verified').scrollIntoView({block:'start'})
 }
 return true
}
async function identity(provider,connect){
 const chain=await provider.request({method:'eth_chainId'})
 requireIt(Number(chain)===96,'เลือก KUB Mainnet 96 ในกระเป๋าก่อนทำรายการ')
 const accounts=await provider.request({method:connect?'eth_requestAccounts':'eth_accounts'})
 requireIt(address(accounts[0]),'เชื่อมต่อบัญชีที่ต้องการใช้')
 return accounts[0]
}
const kub=wei=>String(wei/10n**18n)+'.'+String(wei%10n**18n).padStart(18,'0').replace(/0+$/,'').padEnd(1,'0')+' KUB'
async function prepare(kind){
 clearReview()
 const deploy=kind==='deploy',provider=window.ethereum
 requireIt(!state.register&&!state.deploy,'มีรายการรอยืนยันอยู่ โปรดตรวจรายการเดิมก่อน')
 requireIt(provider?.request,'เปิดลิงก์นี้ในเบราว์เซอร์กระเป๋า EVM เช่น MetaMask แล้วเลือก KUB Mainnet (96)')
 const from=await identity(provider,true)
 const addr=addressInput()
 if(deploy)requireIt(!addr,'ตรวจสัญญาที่มีอยู่ก่อนสร้างใหม่')
 else requireIt(!(await status()).recorded,'บันทึกใบนี้แล้ว ไม่ต้องส่งรายการซ้ำ')
 const bytecode=deploy?data.deploy.data:data.registration.data
 const tx={from,...(deploy?{}:{to:addr}),data:bytecode,value:'0x0',chainId:'0x60',type:'0x0'}
 const rpc=(method,params)=>provider.request({method,params})
 const price=BigInt(await rpc('eth_gasPrice',[]))
 requireIt(price>0n,'ยังอ่านราคาแก๊สไม่ได้')
 tx.gasPrice=toHex(price)
 const [estimate,balance]=await Promise.all([rpc('eth_estimateGas',[tx]),rpc('eth_getBalance',[from,'latest'])])
 const gas=BigInt(estimate),limit=(gas*12n+9n)/10n
 requireIt(gas>=21000n&&limit<5000000n&&addressInput()===addr,'ค่าประมาณหรือที่อยู่เปลี่ยน กรุณาตรวจใหม่')
 tx.gas=toHex(limit)
 const box=el('review');box.replaceChildren()
 el('headline').textContent=deploy?'ทวนการสร้าง ExpressBook':'ทวนการบันทึก '+data.flight.score+' คะแนน'
 field(box,'KUB Mainnet 96  จาก',from)
 field(box,deploy?'สร้างสัญญา รหัสไบต์โค้ด':'ถึงสัญญา',deploy?data.deploy.initHash:addr)
 field(box,'มูลค่าโอน','0 KUB 0 USDT')
 field(box,'ค่าแก๊สโดยประมาณ',kub(gas*price))
 field(box,'วงเงินค่าแก๊สที่ขอ (เผื่อ 20%)',kub(limit*price))
 field(box,'ยอดในกระเป๋า',kub(BigInt(balance)))
 el('confirm').disabled=BigInt(balance)<limit*price
 if(el('confirm').disabled)field(box,'ยอด KUB ไม่พอสำหรับวงเงินที่ขอ','ยังไม่ส่งรายการ')
 intent={kind,provider,tx,addr,expires:Date.now()+90000}
 el('preview').hidden=false;el('preview').scrollIntoView({block:'nearest'})
}
async function send(){
 const entry=intent
 requireIt(entry&&Date.now()<entry.expires,'ข้อมูลค่าแก๊สหมดอายุ กรุณาประเมินใหม่')
 const {kind,provider,tx,addr}=entry
 const account=await identity(provider,false)
 requireIt(account.toLowerCase()===tx.from.toLowerCase()&&addressInput()===addr&&provider===window.ethereum,'กระเป๋าหรือที่อยู่เปลี่ยน กรุณาตรวจใหม่')
 if(kind==='register')requireIt(!(await status()).recorded,'บันทึกใบนี้แล้ว')
 requireIt(intent===entry&&Date.now()<entry.expires&&!state[kind],'กรุณาตรวจรายการอีกครั้ง')
 clearReview()
 const txHash=await provider.request({method:'eth_sendTransaction',params:[tx]})
 requireIt(hash(txHash),'ตรวจแฮชในประวัติกระเป๋าก่อนทำรายการอื่น')
 state[kind]={txHash,address:addr};const stored=save()
 el('address').readOnly=true
 showPending(kind)
 notice(stored?'กระเป๋าส่งรายการแล้ว รอการยืนยัน':'เครื่องนี้จำข้อมูลไม่ได้ เก็บแฮชรายการและอย่าเพิ่งปิดหน้า')
 await verify(kind,txHash,addr)
}
function setTeamLinks(params){
 for(const a of document.querySelectorAll('a[href^="/team.html"]'))a.href='/team.html?'+params.toString()+'#mainnet'
}
async function init(){
 requireIt(/^[A-Z2-9]{18}$/.test(id),'รหัสใบส่งไม่ถูกต้อง')
 setTeamLinks(new URLSearchParams({id}))
 data=await api('prepare')
 el('score').textContent=data.flight.score.toLocaleString('en-US')+' คะแนน จากบล็อก #'+data.flight.block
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
 if(el('flight').hidden){el('score').textContent='ตรวจใบส่งไม่ได้ เปิดใบวันงาน';el('score').append(' ',link('/book.html','ลองอีกครั้ง'))}
 else reportError(e)
})
