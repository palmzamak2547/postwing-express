import {t,WalletNotice} from './wallet-locale.js'

// Public collectible link. The only way to set a destination is to type or
// paste it in this page and review it before the separate signing action.
export function stampController(ui){
 const {id,book,share,api,el,msg,show,text,valid,addr,hash,units,copy,run,button,
  refresh,connect,finish,waiting,sign,setView}=ui
 const word=x=>x.toLowerCase().slice(2).padStart(64,'0')
 el('stamp-link').onclick=()=>copy('stamp-link',share)
 const zoom=el('stamp-zoom')
 zoom.onclick=()=>zoom.setAttribute('aria-expanded',zoom.getAttribute('aria-expanded')!=='true')
 el('stamp-scan').href='https://kubscan.com/address/'+book
 el('change-recipient').onclick=()=>run(refresh)
 async function quote(from,to){
  valid(addr(from)&&addr(to)&&to.toLowerCase()!==from&&!/^0x0{40}$/i.test(to),
   t('กรอกที่อยู่กระเป๋าเพื่อนบน KUB Mainnet','Enter your friend’s KUB Mainnet address.'))
  const {mobile:m}=await api('quote',{from,to})
  valid(m&&m.stage==='transfer'&&m.address===book&&m.id===id&&m.from.toLowerCase()===from&&
   m.to.toLowerCase()===to.toLowerCase()&&m.tx.to===book&&m.tx.value==='0x0'&&
   m.tx.data==='0x42842e0e'+word(from)+word(to)+id.slice(2).toLowerCase()&&
   Number.isSafeInteger(m.head)&&m.head>0&&BigInt(m.price)>0n&&Number.isSafeInteger(m.gas)&&
   m.gas>=21000&&m.gas<400000&&m.balance!==null&&BigInt(m.fee)===BigInt(m.price)*BigInt(m.gas))
  return m
 }
 async function check(p){
  const {receipt}=await api('check',{from:p.from,to:p.to,after:p.after,...p.hash?{txHash:p.hash}:{}})
  if(receipt?.failed)throw new WalletNotice(t('การโอนไม่สำเร็จ ตรวจประวัติกระเป๋า','Transfer failed. Check your wallet history.'))
  if(receipt?.confirmed){
   valid(hash(receipt.txHash)&&(!p.hash||receipt.txHash===p.hash)&&receipt.blockNumber>p.after)
   return {stage:'recorded',receipt}
  }
  return {stage:'pending'}
 }
 function card(data){
  valid(data?.id===id&&data.address===book&&addr(data.owner)&&addr(data.recipient)&&
   hash(data.left)&&hash(data.right)&&hash(data.discoverer)&&
   /^data:image\/svg\+xml;base64,[a-z0-9+/]+=*$/i.test(data.image))
  if(el('stamp-image').getAttribute('src')!==data.image)el('stamp-image').src=data.image
  ui.cardAction('stamp-card-save',{id,image:data.image})
  el('stamp-image').alt='POSTWING #'+id.slice(2,10).toUpperCase()
  text('stamp-type',t('แบบที่ ','Type ')+data.variant)
  text('stamp-shares',data.share+'% + '+(100-data.share)+'%')
  for(const [key,value] of Object.entries({owner:data.owner,origin:data.recipient,
   id:BigInt(id).toString(),left:data.left,right:data.right,first:data.discoverer}))text('stamp-'+key,value)
  show('stamp-card');show('stamp-data')
 }
 async function render({pending,wallet,from,relayWallet,hasWallet}){
  for(const name of ['options','next','cost','change-recipient','recipient-edit','recipient-review','pending','release','recovery'])show(name,false)
  show('disconnect',!!wallet&&relayWallet&&!pending)
  if(pending){
   const state=await check(pending)
   if(state.receipt)return finish(state.receipt)
   return waiting()
  }
  const {stamp}=await api('view')
  if(!stamp){
   show('stamp-card',false);show('stamp-data',false)
   text('step',t('ยังไม่พบ NFT','NFT not found'))
   msg(t('เพิ่งสร้างใช่ไหม รอให้ครบ 3 บล็อกแล้วลองอีกครั้ง','Just minted? Wait for 3 confirmations and try again.'))
   return button(t('ตรวจอีกครั้ง','Check again'),refresh)
  }
  card(stamp)
  text('step',t('ส่ง NFT ให้เพื่อน','Send NFT to a friend'))
  if(!wallet){
   msg(t('หากต้องการโอน ให้เชื่อมกระเป๋าที่ถือแสตมป์','To send this stamp, connect its owner’s wallet.'))
   if(hasWallet)button(t('เชื่อมกระเป๋า','Connect wallet'),connect)
   else show('options')
   return
  }
  if(stamp.owner.toLowerCase()!==from){
   msg(t('กระเป๋านี้ไม่ได้ถือ NFT ชิ้นนี้','This wallet doesn’t own this NFT.'),true)
   return button(t('ตรวจเจ้าของอีกครั้ง','Check owner again'),refresh)
  }
  show('recipient-edit')
  msg('')
  button(t('ตรวจรายละเอียด','Review transfer'),async()=>{
   const input=el('recipient')
   const to=input.value.trim()
   input.readOnly=true
   let m
   try{
    m=await quote(from,to)
   }catch(e){
    msg(e instanceof WalletNotice?e.message:t('ยังตรวจการโอนไม่ได้','Could not check the transfer.'),true)
    return
   }finally{input.readOnly=false}
   text('destination',m.to)
   show('recipient-edit',false);show('recipient-review');show('change-recipient')
   text('step',t('ตรวจการโอน NFT','Review NFT transfer'))
   text('gas',units(m.fee));text('balance',units(m.balance))
   show('cost');show('balance-line')
   if(BigInt(m.balance)<BigInt(m.price)*BigInt(Math.ceil(m.gas*1.2))){
    msg(t('ยอด KUB ไม่พอสำหรับค่าธรรมเนียม','Not enough KUB for gas.'),true)
    return button(t('ตรวจอีกครั้ง','Check again'),refresh)
   }
   msg('');setView(m)
   button(t('เซ็นเพื่อส่ง NFT','Sign to send NFT'),sign)
  })
 }
 return {quote,check,refresh:render}
}
