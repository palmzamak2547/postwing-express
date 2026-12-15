const get=id=>document.getElementById(id)
let index=0
function field(id,name,value,cap=0){
 const box=document.createElement('div'),row=document.createElement('div'),label=document.createElement('label'),button=document.createElement('button'),area=document.createElement('textarea')
 area.id='value'+(++index);area.readOnly=true;area.value=value;area.rows=Math.min(8,Math.max(2,Math.ceil(value.length/44)))
 label.htmlFor=area.id;label.textContent=name
 if(cap){
  const count=document.createElement('small')
  count.textContent=' · '+value.length+' / '+cap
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
field('intro','ชื่อเกม','POSTWING · Twin Sky Express')
field('intro','เกมนี้คืออะไรในประโยคเดียว','เกมวางแผนส่งจดหมายข้ามเกาะลอยฟ้า จัดทีมสัตว์ส่งสาร ฝ่าคลื่นศัตรูจาก KUB และ Solana แล้วท้าเพื่อนด้วยใบส่งใบเดียวกัน',120)
field('intro','อธิบายเกม','คุณเป็นนายไปรษณีย์บนเกาะลอยฟ้า ต้องพาจดหมายห้าฉบับข้ามสะพานให้ทัน เลือกบินตามคำแนะนำเพื่อเรียนรู้ในหนึ่งรอบ แล้วลองเล่นอิสระ เก็บพลังไว้เรียกคนส่งเพิ่มหรือใช้โล่รับคลื่นใหญ่ เลือกจังหวะเรียกผู้ช่วยฟรีได้เพียงครั้งเดียว ถ้ารอจนเพื่อนบาดเจ็บอาจพลิกเกมได้ แต่ช้าไปหนึ่งจังหวะก็เสียขบวนทั้งชุด\n\nโหมด Twin Sky Express ที่เราพัฒนาที่งานใช้บล็อกจากสองเครือข่ายจัดสนามร่วมกัน เมื่อจบเที่ยว เซิร์ฟเวอร์เล่นซ้ำจากคำสั่งจริงและลงนามผล ส่ง QR ให้เพื่อนเปิดดูรีเพลย์หรือแข่งบนสนามเดียวกันโดยไม่ต้องสมัครหรือมีกระเป๋า ขากลับเปลี่ยนเกาะและเพิ่มเป้าหมายเป็นเจ็ดฉบับ\n\nในเกมหลัก พิมพ์หนึ่งประโยคเพื่อสร้างเพื่อนร่วมทีมที่มีเสียงของตัวเอง จัดทีมจากผู้ส่งสาร 72 ตัว บุก 12 เกาะ 180 ด่าน 3 ระดับ เล่นบอสคู่หรือท้าทีมป้องกันของผู้เล่นอื่น',1000)
field('urls','เกมที่เล่นได้','https://postwing.vercel.app/?express=1')
field('urls','Source code','https://github.com/palmzamak2547/postwing-express')
field('deck','Pitch deck','https://postwing.vercel.app/pitch.html')
field('chain','อะไรอยู่บนเชนและทำไม','เกมใช้แฮชบล็อก KUB Mainnet ตั้งสนามให้ทุกคนแข่งโจทย์เดียวกัน เซิร์ฟเวอร์ทวนคำสั่งแล้วลงนาม EIP-712 ให้ตรวจผลได้ สัญญา ExpressBook ตรวจลายเซ็นและแฮชรีเพลย์ อ่านคะแนนจากผลที่เซ็น เก็บคะแนนคู่กับ digest และตราผู้ถือ USDT พร้อมกันการบันทึกเที่ยวเดิมซ้ำ ผู้เล่นเลือกบันทึกเมื่อจบเกม จึงเล่นได้ทันทีโดยไม่ต้องเสียแก๊สทุกครั้งที่แตะ',400)
field('tools','AI ช่วยสร้างส่วนไหน','ใช้ Codex แยกงานระบบต่อสู้ การอ่านบล็อกสองเครือข่าย สัญญา Solidity และชุดทดสอบ ให้บอตเล่นทั้งขาไปกับขากลับ แล้วใช้รีเพลย์ตรวจว่าผลบนมือถือและเซิร์ฟเวอร์ตรงกัน ทดสอบการเปลี่ยนคะแนนและการส่งใบซ้ำบนเชนจำลอง ใช้เครื่องมือสร้างภาพช่วยออกแบบโลกกับตัวละคร และ ElevenLabs ผลิตเสียงพูดไว้ล่วงหน้า ในโรงพิมพ์ DeepSeek แปลงคำบรรยายภาษาไทยเป็นลักษณะและบทบาทจากชุดที่เกมรองรับ เช่น นกฮูกที่คอยพันแผลได้บทบาทพยาบาล หากโมเดลไม่ตอบ เกมยังจับคู่จากคลังในเครื่องได้',600)
field('sol','ฟีเจอร์ Solana','เลือกบล็อก Solana Mainnet ที่ finalized ใกล้เวลาเดียวกับ KUB ผสม blockhash ทั้งคู่เพื่อกำหนดคลื่นศัตรู ตรวจซ้ำได้จากใบส่ง ตัวอย่างใช้ slot 481484566 ผู้เล่นเซ็นข้อความ Ed25519 เพื่อประทับตราพยานบนรีเพลย์ได้ ที่อยู่ด้านล่างใช้ตรวจลายเซ็นตัวอย่างนอกเชน ไม่มีการส่งธุรกรรมหรือย้ายเหรียญระหว่างเชน',400)
field('sol','หลักฐาน Solana · ที่อยู่พยาน','5e772kLWbSSVfFVF6TjZH15GBMc2xPtRutp5jFqHp3u')
field('usdt','การใช้ USDT ในเกม','การโอน Bridged USDT ที่ยืนยันบน KUB ปลดล็อกผู้ช่วยฟรีหนึ่งครั้งต่อรอบให้ทุกคน เลขท้ายแฮชเลือกหนึ่งในแปดตัว ตัวอย่างวันงานได้โฟล ผู้ถือที่ยืนยันกระเป๋าได้รับลายซองทองบนใบส่ง ExpressBook ตรวจยอดผู้บันทึกอีกครั้งด้วย balanceOf เพื่อเก็บตรา โดยไม่เพิ่มคะแนนหรือขอสิทธิ์โอน',400)
async function proof(){
 const api=async(action,params={})=>{
  const response=await fetch('/api/post',{method:'POST',headers:{'Content-Type':'application/json','X-Postwing':'1'},body:JSON.stringify({op:'express-book',action,...params}),signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('offline')
  return response.json()
 }
 const {saved}=await api('prepare')
 if(!saved)return
 const {receipt}=await api('register',saved)
 if(!receipt?.confirmed)return
 get('proof').textContent='ตรวจพบการบันทึกใบตัวอย่างสาธารณะแล้ว โปรดเทียบที่อยู่กับสัญญาที่ทีมสร้างก่อนใช้'
 field('proof','Contract address',receipt.address)
 field('proof','ธุรกรรมจากเกม',receipt.txHash)
}
proof().catch(()=>{get('proof').textContent='ตรวจข้อมูลอัตโนมัติไม่ได้ เปิดหน้าบันทึกคะแนนเพื่อตรวจรายการอีกครั้ง'})
