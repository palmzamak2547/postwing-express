import {drawQR} from './qr.js'
import {eventScore} from './event-score.js'

// Default to today's playable route if the shared replay is near expiry or scripts are unavailable.
const challenge=document.querySelector('#challenge')
const qr=document.createElement('canvas')
qr.width=qr.height=328
const target='https://postwing.vercel.app/?express='+eventScore.id+'&lang=en'
if(Date.now()<Date.parse('2027-01-14T00:00:00+07:00')&&drawQR(qr,target)){
 challenge.href=target
 challenge.querySelector('img').src=qr.toDataURL()
 challenge.querySelector('img').alt='ท้าเวลา 17.73 วินาทีในด่านนี้'
 document.querySelector('#next figcaption').textContent='Play this stage → Free play'
 document.querySelector('#race-link').href=target
}

const vote=document.querySelector('#timing')
const status=vote.querySelector('output')
vote.hidden=false
vote.addEventListener('click',async e=>{
 const pick=e.target.closest('button')
 if(!pick||vote.ariaBusy==='true')return
 vote.ariaBusy='true'
 status.textContent='กำลังเล่นซ้ำ…'
 try{
  const {finishTime}=await import('./pitch-race.js')
  const time=finishTime(Number(pick.value))
  pick.querySelector('b').textContent=time+' วิ'
  pick.classList.add('revealed')
  status.textContent='กดวินาทีที่ '+pick.value+' ส่งครบใน '+time+' วิ'
 }catch{
  status.textContent='ลองใหม่อีกครั้ง หรือเปิดเกมด้านล่าง'
 }finally{vote.ariaBusy='false'}
})

const film=document.querySelector('#play video.demo')
if(film && 'IntersectionObserver' in window){
 const observer=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting)film.play().catch(()=>{})
  else film.pause()
 },{threshold:0.25})
 observer.observe(film)
}
