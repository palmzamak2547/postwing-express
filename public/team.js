import {eventScore} from './event-score.js'
const get=id=>document.getElementById(id)
let index=0
function field(id,name,value,cap=0){
 const box=document.createElement('div'),row=document.createElement('div'),label=document.createElement('label'),button=document.createElement('button'),area=document.createElement('textarea')
 area.id='value'+(++index);area.readOnly=true;area.value=value;area.rows=id==='proof'?Math.ceil(value.length/18):value.length<30?1:Math.min(5,Math.max(2,Math.ceil(value.length/39)))
 label.htmlFor=area.id;label.textContent=name
 if(cap){
  const count=document.createElement('small')
  count.textContent=' '+value.length+' / '+cap
  label.append(count)
 }
 button.type='button';button.className='minor';button.textContent='คัดลอก'
 button.setAttribute('aria-label','คัดลอก '+name)
 button.onclick=async()=>{
  try{await navigator.clipboard.writeText(value);button.textContent='คัดลอกแล้ว ✓'}
  catch{area.focus();area.select();button.textContent='เลือกข้อความแล้ว'}
  setTimeout(()=>{button.textContent='คัดลอก'},2000)
 }
 row.className='row';box.className='field'
 row.append(label,button);box.append(row,area);get(id).append(box)
}
field('store-copy','Game title','POSTWING Twin Sky Express')
field('store-copy','Developer / studio','CosQueue')
field('store-copy','Genre','Strategy')
field('store-copy','Tags','strategy, arcade, casual, cats, couriers, time trial, KUB, multiplayer')
field('store-copy','Short description','Deliver five letters in a race across the sky. Time your gusts, beat 17.73 seconds and challenge a friend to fly the same route.',160)
field('store-copy','Full description','A bag of letters, a sky full of trouble and five deliveries to make. Pick your couriers, shield them from danger and time a gust to clear the lane. Start with Play with tips, then try Free play and send a friend your route by QR code. Merge couriers to discover new designs. Play free in your browser. A wallet is optional for recording a score or minting a collectible stamp on KUB Mainnet.')
field('store-copy','Game URL','https://postwing.vercel.app/?express=1&lang=en')
field('store-copy','Source code','https://github.com/palmzamak2547/postwing-express')
field('intro','ชื่อเกม','POSTWING Twin Sky Express')
field('intro','เกมในหนึ่งประโยค','ส่งจดหมาย 5 ฉบับให้เร็วที่สุด แล้วส่งโปสการ์ดให้เพื่อนสแกนมาแข่งกับคุณในด่านเดียวกัน',120)
field('intro','อธิบายเกม','ทีมเราส่งจดหมาย 5 ฉบับใน 17.73 วินาที คุณจะส่งได้เร็วกว่านี้ไหม? ลองกด Play with tips แล้วแตะตามลูกศรเพื่อฝึกกางโล่และเรียกผู้ช่วย จากนั้นเลือก Free play วางแผนเอง แล้วส่ง QR ท้าเพื่อนแข่งในด่านเดียวกัน เล่นฟรีโดยไม่ต้องต่อกระเป๋า\n\nทีมสร้าง Twin Sky Express ในงานโดยต่อยอดจากเกมเดิม ข้อมูลจาก KUB และ Solana กำหนดเกาะกับคลื่นศัตรู เซิร์ฟเวอร์เล่นซ้ำเพื่อตรวจคะแนนก่อนเซ็น ผู้เล่นเลือกบันทึกผลบน KUB ได้\n\nพิมพ์บอกว่าอยากได้ตัวละครแบบไหน จับคู่เพื่อลุ้นลูกผสม 1 ใน 5 แบบ แล้วดูในสมุดว่าใครค้นพบก่อน คุณส่งแสตมป์ NFT ให้เพื่อนได้โดยเก็บตัวละครไว้เล่นต่อ\n\nเกมหลักมีผู้ส่งสาร 72 ตัว 180 ด่านบน 12 เกาะ เราอยากลองจัดแข่งก่อนคอนเสิร์ต ให้ผู้จัดจ้างทำด่านกับแสตมป์ คนดูเล่นฟรี\n\nตรวจคะแนนและแสตมป์ https://postwing.vercel.app/evidence.html',1000)
field('urls','เกมที่เล่นได้','https://postwing.vercel.app/?express=1')
field('urls','Source code','https://github.com/palmzamak2547/postwing-express')
field('urls','วิดีโอเดโม (VT)','https://drive.google.com/file/d/1_Tvv7BUP3cqG_LJi6vd5TCIdzdHLzhKr/view')
field('deck','Pitch deck','https://postwing.vercel.app/pitch.html')
field('chain','อะไรอยู่บนเชนและทำไม','KUB กำหนดด่านประจำวัน เซิร์ฟเวอร์เล่นซ้ำและเซ็นผลด้วย EIP-712 สัญญา ExpressBook ตรวจลายเซ็น เก็บคะแนนกับแฮชรีเพลย์และกันเที่ยวซ้ำ ตารางอันดับแยกตามกติกาและตรวจผลกับ KUB ส่วน FamilyBook สร้างแสตมป์ ERC-721 ที่เก็บภาพ รหัสพ่อแม่และผู้ค้นพบคนแรก โอนแสตมป์ได้โดยไม่เสียตัวละคร ดูดวงแรกที่ https://postwing.vercel.app/stamp.html',400)
field('tools','AI ช่วยสร้างส่วนไหน','ใช้ Codex แยกงานระบบต่อสู้ การอ่านบล็อกสองเครือข่าย สัญญา Solidity และชุดทดสอบ ให้บอตเล่นทั้งขาไปกับขากลับ แล้วใช้รีเพลย์ตรวจว่าผลบนมือถือและเซิร์ฟเวอร์ตรงกัน ทดสอบการแก้คะแนน การส่งใบซ้ำ และการรับรองผู้ค้นพบลูกผสมบนเชนจำลอง ใช้เครื่องมือสร้างภาพช่วยออกแบบโลกกับตัวละคร และ ElevenLabs ผลิตเสียงพูดไว้ล่วงหน้า ตอนสร้างตัวละคร OpenAI API ช่วยเลือกหน้าตาและบทบาทตามคำบรรยายภาษาไทยหรืออังกฤษ เกมตรวจสกิลและกำหนดค่าพลังเอง หากโมเดลไม่ตอบ เกมยังจับคู่จากคลังในเครื่องได้',600)
field('sol','ฟีเจอร์ Solana','เลือกบล็อก Solana Mainnet ที่ finalized ใกล้เวลาเดียวกับ KUB ผสม blockhash ทั้งคู่เพื่อกำหนดคลื่นศัตรู ตรวจซ้ำได้จากใบรับรองคะแนน ตัวอย่างใช้ slot 481484566 ผู้เล่นเซ็นข้อความ Ed25519 เพื่อประทับตราพยานบนรีเพลย์ได้ ที่อยู่ด้านล่างใช้ตรวจลายเซ็นตัวอย่างนอกเชน ไม่มีการส่งธุรกรรมหรือย้ายเหรียญระหว่างเชน',400)
field('sol','หลักฐาน Solana ที่อยู่พยาน','5e772kLWbSSVfFVF6TjZH15GBMc2xPtRutp5jFqHp3u')
field('usdt','การใช้ USDT ในเกม','การโอน Bridged USDT ที่ยืนยันบน KUB ปลดล็อกผู้ช่วยฟรีหนึ่งครั้งต่อรอบให้ทุกคน เลขท้ายแฮชเลือกหนึ่งในแปดตัว ตัวอย่างวันงานได้โฟล ผู้ถือที่ยืนยันกระเป๋าได้รับลายซองทองบนใบรับรองคะแนน ExpressBook ตรวจยอดผู้บันทึกอีกครั้งด้วย balanceOf เพื่อเก็บตรา โดยไม่เพิ่มคะแนนหรือขอสิทธิ์โอน',400)
async function proof(){
 const q=new URLSearchParams(location.search)
 const id=q.get('id')||eventScore.id
 if(!/^[A-Z2-9]{18}$/.test(id))throw Error('invalid')
 const address=q.get('address'),txHash=q.get('tx')
 const incoming=/^0x[a-f0-9]{40}$/i.test(address)&&/^0x[a-f0-9]{64}$/i.test(txHash)
 const btn=document.querySelector('#mainnet a.primary')
 btn.href=(incoming?'/book.html?':'/kub.html?')+new URLSearchParams(incoming?{id,address,tx:txHash}:{id})
 if(q.has('id'))get('proof').textContent='ผลการเล่น '+id+' ใช้รหัสธุรกรรมบันทึกคะแนนหลังยืนยันครบ 3 บล็อก'
 if(id===eventScore.id)btn.textContent='ดูผลการบันทึกคะแนน'
 const api=async(action,params={})=>{
  const response=await fetch('/api/post',{method:'POST',headers:{'Content-Type':'application/json','X-Postwing':'1'},body:JSON.stringify({op:'express-book',action,id,...params}),signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('offline')
  return response.json()
 }
 const isEvent=id===eventScore.id&&!q.has('address')&&!q.has('tx')
 const saved=incoming?{address,txHash}:isEvent?{address:eventScore.address,txHash:eventScore.txHash}:(await api('prepare')).saved
 if(!saved)return
 const {receipt}=await api('register',saved)
 if(!receipt?.confirmed)throw Error('unconfirmed')
 if(receipt.address.toLowerCase()!==saved.address.toLowerCase()||receipt.txHash.toLowerCase()!==saved.txHash.toLowerCase())throw Error('mismatch')
 const own=receipt.address===eventScore.address&&receipt.txHash===eventScore.txHash&&id===eventScore.id
 get('proof').textContent=own?'บันทึก 2,902 คะแนนแล้ว ไม่ต้องเซ็นซ้ำ':'ยืนยันคะแนนรอบ '+id+' แล้ว เทียบที่อยู่กับสัญญาของทีมก่อนใช้'
 if(own){
  btn.href='https://kubscan.com/tx/'+eventScore.txHash
  btn.textContent='ดูธุรกรรมใน KUB Scan ↗'
  btn.target='_blank';btn.rel='noopener'
 }
 field('proof','Contract address',receipt.address)
 field('proof','ธุรกรรมจากเกม',receipt.txHash)
}
proof().catch(()=>{get('proof').textContent='ตรวจข้อมูลอัตโนมัติไม่ได้ เปิดหน้าบันทึกคะแนนเพื่อตรวจรายการอีกครั้ง'})
