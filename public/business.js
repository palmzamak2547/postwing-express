// Illustrative only. No analytics, wallet, payment or remote storage.
const output=document.querySelector('output')
const goal=document.querySelector('#goal-result')
const money=n=>n.toLocaleString('th-TH',{maximumFractionDigits:2})+' บาท'
function number(id,min=0){
 const el=document.getElementById(id),raw=el.value.trim()
 const valid=/^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})$/.test(raw)
 const n=valid?Number(raw.replaceAll(',','')):NaN
 el.setAttribute('aria-invalid',String(!(n>=min)))
 return n>=min?n:NaN
}
function calculate(){
 const price=number('price'),cost=number('cost'),players=number('players'),limit=number('budget',1)
 output.classList.remove('loss')
 if(![price,cost,players].every(Number.isSafeInteger)){
  output.textContent='กรอกจำนวนเต็มตั้งแต่ 0 ขึ้นไปให้ครบทั้งสามช่อง'
  goal.textContent=''
  return
 }
 const net=price-cost
 output.classList.toggle('loss',net<0)
 const amount=document.createElement('strong'),rate=document.createElement('span')
 amount.textContent=money(Math.abs(net))
 rate.textContent=players?'ผู้จัดจ่าย '+money(price/players)+' ต่อบัญชีที่เล่นจบ':'ยังไม่มีบัญชีที่เล่นจบ จึงคำนวณค่าใช้จ่ายต่อบัญชีไม่ได้'
 output.replaceChildren(net<0?'ต้นทุนสูงกว่าค่าจ้าง':'เหลือหลังหักต้นทุนงานนี้',amount,rate)
 if(!limit){goal.textContent='กรอกงบเป็นจำนวนเต็มตั้งแต่ 1 บาทขึ้นไป';return}
 if(!price){goal.textContent='ผู้จัดไม่มีค่าใช้จ่ายส่วนนี้';return}
 const target=Math.ceil(price/limit)
 goal.textContent='ต้องมีอย่างน้อย '+target.toLocaleString('th-TH')+' บัญชีเล่นจบ'+
  (players<target?' ยังขาดอีก '+(target-players).toLocaleString('th-TH')+' บัญชี':' ตัวอย่างนี้ถึงเป้าแล้ว')
}
for(const el of document.querySelectorAll('input'))el.addEventListener('input',calculate)
calculate()
