// Only imported by the verified receipt view after an explicit preview request.
import { $, dialog, esc, fmt, html, icon, popup, t, tr } from './ui.js'
import { drawQR } from './invite.js'
import { paintCourier, pose } from './courier.js'
import { GOLD, INK, PAPER, makeCanvas, pen } from './ink.js'
import { ROSTER } from './roster.js'
import { assemble } from './forge.js'
import { places } from './postmark.js'
import { ISLANDS } from './battle/world.js'
import { HZ, ROLES, TALENTS } from './battle/catalog.js'

const ivory = '#fff9e9', red = '#c73832', blue = '#1768ac'
const separator = '  ·  '

// Public art and catalog labels only. Never print player input, bios, records
// from the current save, recipient addresses or details from the relay.
function describe({kind,units,stage,result,score}) {
  const [u] = units
  const title = units.map(unit => tr((typeof unit.id === 'string' ? assemble(unit,unit.id) : ROSTER[unit.id]).name)).join('  VS  ')
  if (kind === 'mint') {
    const place = places[u.origin-1]
    const origin = place ? t(...place) : ''
    const detail = [tr(ROLES[u.role].name),tr(TALENTS[u.skill].name),origin].filter(Boolean).join(separator)
    return {title,detail,heading:u.evolved ? t('ตราผู้สร้าง · ร่างพิเศษ','Creator · Evolved') : t('ตราผู้สร้าง','Creator stamp'),
      scene:typeof u.id==='string' ? 'forge' : 'port'}
  }
  const island = ISLANDS[stage.island], scene = 'isle'+island.id
  const outcome = result.outcome==='win' ? t('ชนะ','Victory') : result.outcome==='draw' ? t('เสมอ','Draw') : t('แพ้','Defeat')
  if (kind === 'usage') {
    const route = tr(island.name)+' '+(island.id+1)+'–'+(stage.index+1)
    const mail = result.delivered+'/'+stage.target+t(' ฉบับ',' letters')
    const time = (result.ticks/HZ).toFixed(1)+t(' วิ','s')
    return {title,scene,heading:t('ผู้ช่วย','On loan')+separator+outcome,detail:[route,mail,time].join(separator)}
  }
  return {title,scene,heading:t('อารีนา','Arena')+separator+outcome,
    detail:[tr(island.name),fmt(result.score)+t(' แต้ม',' pts'),t('เรตติ้ง ','Rating ')+fmt(score)].join(separator)}
}

async function art(name) {
  const img = new Image()
  img.src = '/art/'+name
  await img.decode()
  return img
}

// Optical centering keeps Thai vowels and tone marks inside their allotted line.
function label(c,text,x,y,size,maxWidth,color=INK,family='Post',maxHeight=Infinity) {
  c.fillStyle=color
  c.textAlign='center'
  c.font='700 '+size+'px '+family+', Note, sans-serif'
  const natural=c.measureText(text)
  const scale=Math.min(maxWidth/natural.width,maxHeight/(natural.actualBoundingBoxAscent+natural.actualBoundingBoxDescent))
  if(scale<1)c.font='700 '+Math.floor(size*scale)+'px '+family+', Note, sans-serif'
  const box=c.measureText(text)
  c.fillText(text,x,y+(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2)
}

function paper(p) {
  const {c,rect}=p
  const wash=c.createLinearGradient(0,650,0,1350)
  wash.addColorStop(0,ivory)
  wash.addColorStop(1,'#ffeac5')
  c.fillStyle=ivory
  c.fillRect(0,0,1080,1350)
  for(let x=-810;x<1110;x+=54) {
    c.beginPath()
    c.moveTo(x,1350)
    c.lineTo(x+760,0)
    c.lineWidth=29
    c.strokeStyle=x%108?red:blue
    c.stroke()
  }
  rect(19,19,1042,1312,10,wash,ivory,6)
  rect(34,34,1012,1282,9,null,'#bd9462',2)
  c.setLineDash([10,15])
  p.line('M78 948H1002','#b58b55',3)
  c.setLineDash([])
}

// Pose the same courier that crossed the bridge, including its pin, equipment
// and form at the time of signing. Back the silhouette with die-cut paper.
function sticker(p,u,x,dir,pair) {
  const {c}=p
  const layer=makeCanvas(664,510),ctx=layer.getContext('2d')
  const size=pair ? (u.parasol||u.mount ? 2.32 : 2.72) : 3.04
  const a=pose('victory',.21,.3,.45)
  a.mood=4
  ctx.translate(332,480)
  paintCourier(ctx,u,a,.3,.45,{dir,size,quality:2,calm:true})
  const outline=makeCanvas(664,510),mask=outline.getContext('2d')
  mask.drawImage(layer,0,0)
  mask.globalCompositeOperation='source-in'
  mask.fillStyle=ivory
  mask.fillRect(0,0,664,510)
  p.group(x,620,0,()=>{
    p.oval(0,11,122,17,'#081e4b55',null)
    for(let i=0;i<16;i++)c.drawImage(outline,-332+9*Math.cos(i*Math.PI/8),-480+9*Math.sin(i*Math.PI/8))
    c.drawImage(layer,-332,-480)
  })
}

function panorama(p,scene,logo,units) {
  const {c,star,envelope,line,rect}=p
  c.save()
  rect(51,51,978,644,6,INK,null)
  c.clip()
  const w=scene.width*644/scene.height
  c.drawImage(scene,540-w/2,51,w,644)
  const shade=c.createLinearGradient(0,51,0,695)
  shade.addColorStop(0,'#152d5766')
  shade.addColorStop(.35,'#1c509400')
  shade.addColorStop(.7,'#1048ad00')
  shade.addColorStop(1,'#0d315996')
  c.fillStyle=shade
  c.fillRect(51,51,978,644)
  c.setLineDash([14,17])
  line('M8 530C220 580 143 265 283 304S471 658 665 525S872 159 1080 282','#fffdf2dd',5)
  c.setLineDash([])
  c.drawImage(logo,320,74,440,140)
  const pair=units.length===2
  for(const [x,y,r] of [[189,201,21],[233,170,10],[851,534,23],[908,505,11],[750,240,12],[253,581,16]]) {
    star(x,y,r,r>17?GOLD:ivory,INK,1.2)
  }
  if (pair) {
    sticker(p,units[0],313,1,true)
    sticker(p,units[1],767,-1,true)
    p.group(540,445,-.12,()=>{
      p.bolt(0,0,63,GOLD,ivory)
      label(c,'VS',0,0,74,95)
    })
  } else {
    sticker(p,units[0],units[0].parasol?568:540,1,false)
    envelope(185,459,104,.24)
    envelope(885,287,90,-.32)
  }
  c.restore()
  rect(51,51,978,644,6,null,INK,5)
}

function banner(p,heading) {
  p.group(540,692,0,()=>{
    for (const side of [-1,1]) p.group(0,0,0,()=>{
      p.shape('M226 -14L367 -14L336 23L367 60L234 60Z',red,INK,5)
      p.shape('M234 60L278 38L234 25Z','#8f2732',INK,5)
    },side,1)
    p.rect(-278,-45,556,88,12,INK,INK,5)
    p.rect(-271,-38,542,74,7,null,GOLD,3)
    for(const x of [-232,232])p.star(x,0,15,GOLD,null)
    label(p.c,heading,0,-2,46,404,ivory)
  })
}

function cancellation(p) {
  p.group(213,1127,-.21,()=>{
    const {c,oval,rect,line,shape,star}=p
    for(const r of [126,115,78])oval(0,0,r,r,null,red,r===126?7:3)
    for(const side of [-1,1])p.group(0,0,0,()=>{
      star(97,0,11,red,null)
      shape('M32 -15H69Q64 -2 32 -2ZM32 3H59Q53 14 32 14Z',red,null)
    },side,1)
    rect(-32,-21,64,42,4,null,red,5)
    line('M-30 -18L0 2L30 -18M-29 18L-9 -3M29 18L9 -3',red,4)
    oval(0,1,8,8,red,null)
    for(const [word,dir] of [['POSTWING',1],['AIR MAIL',-1]]) {
      Array.from(word).forEach((ch,i)=>{
        const a=(i-(word.length-1)/2)*.252
        p.group(96*Math.sin(a),-dir*96*Math.cos(a),a*dir,()=>label(c,ch,0,0,28,23,red))
      })
    }
  })
}

function receipt(p,pid,practice) {
  const {c}=p
  cancellation(p)
  for(let i=0;i<3;i++)p.group(376,1015+i*14,0,()=>{
    p.line('M0 0Q23 -14 46 0T92 0T138 0T184 0T230 0T276 0',blue,3)
  })
  label(c,practice?t('สแกนท้าทีมเดิม','Race this team'):t('สแกนดูใบรับรอง','Scan receipt'),515,1103,41,290)
  label(c,'#'+pid.slice(0,8).toUpperCase(),515,1166,41,286,blue)
  label(c,'postwing.vercel.app',515,1227,28,298,INK,'Note')
  // The production URL is intentionally independent of the current location,
  // sign-in state, language, preview host and any links attached to the record.
  const qr=document.createElement('canvas')
  qr.width=qr.height=328
  if(!drawQR(qr,'https://postwing.vercel.app/?proof='+pid))throw Error('qr')
  p.rect(690,963,336,336,13,'white',INK,4)
  c.drawImage(qr,694,967)
  return qr
}

async function printPostcard(card,copy) {
  const [scene,logo]=await Promise.all([
    art(copy.scene+'.webp'),art('wordmark.svg'),
    document.fonts.load('700 44px Post','POSTWING '+copy.heading+copy.title),
    document.fonts.load('700 38px Note','POSTWING '+copy.detail)
  ])
  const canvas=document.createElement('canvas')
  canvas.width=1080
  canvas.height=1350
  const p=pen(canvas.getContext('2d',{alpha:false}))
  paper(p)
  panorama(p,scene,logo,card.units)
  banner(p,copy.heading)
  label(p.c,copy.title,540,809,94,915,INK,'Post',84)
  label(p.c,copy.detail,540,898,42,915,'#244f6c','Note')
  const qr=receipt(p,card.pid,copy.practice)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw Error('png')
  return {blob,qr}
}

// A practice postcard is a local keepsake. Its QR always opens the original
// signed proof, never the time on this phone or a newly-issued credential.
export async function preview(card,practice=null) {
  dialog(practice?t('ส่งคำท้าด้วยเวลาของฉัน','My practice challenge'):t('โปสการ์ดที่ระลึก','Souvenir postcard'),html`
    <div id="nt-postcard" role="status">${t('กำลังพิมพ์โปสการ์ด…','Printing postcard…')}</div>`, 'nt-modal nt-souvenir-modal')
  const target=$('nt-postcard')
  try {
    const copy=describe(card)
    if(practice){
      const name=copy.title
      copy.practice=true
      copy.heading=t('เวลาซ้อมของฉัน','My practice time')
      copy.title=(practice.ticks/HZ).toFixed(2)+t(' วินาที',' seconds')
      copy.detail=[name,practice.delivered+'/'+practice.target+t(' ฉบับ',' letters'),t('สะท้อน ','Parries ')+practice.perfect].join(separator)
    }
    const {blob,qr}=await printPostcard(card,copy)
    if (!target.isConnected)return
    const url=URL.createObjectURL(blob)
    popup.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
    const alt=[copy.heading,copy.title,copy.detail].join(separator)
    const enlarge=t('ขยาย QR','Enlarge QR')
    target.removeAttribute('role')
    target.innerHTML=html`
      <div id="nt-card-art"><img src="${url}" alt="${esc(alt)}" width="1080" height="1350"></div>
      <div class="stack">
        <div class="nt-card-buttons">
          <a class="btn gold" href="${url}" download="POSTWING-${practice?'practice-'+practice.ticks+'-':''}${card.pid.slice(0,10)}.png">
            ${icon('download')}${t('บันทึก PNG','Save PNG')}
          </a>
          <button class="btn" type="button" aria-expanded="false" aria-controls="nt-card-qr">${enlarge}</button>
        </div>
        <p class="muted">${practice?t('เวลาซ้อมในเครื่อง ไม่จัดอันดับ · QR เปิดใบต้นฉบับให้เพื่อนลองทีมเดียวกัน','Local practice time, unranked. The QR opens the original receipt so friends can try the same team.'):t('สร้างภาพในเครื่องนี้ · QR เปิดใบรับรองสาธารณะ','Made on this device. The QR opens a public receipt.')}</p>
      </div>`
    // Enlarge the exact code from the PNG without re-rendering the artwork.
    qr.hidden=true
    qr.id='nt-card-qr'
    qr.setAttribute('role','img')
    qr.setAttribute('aria-label',t('QR ใบรับรองสาธารณะ','Public receipt QR'))
    $('nt-card-art').append(qr)
    const zoom=target.querySelector('button')
    zoom.addEventListener('click',()=>{
      qr.hidden=!qr.hidden
      target.classList.toggle('nt-zoomed',!qr.hidden)
      zoom.setAttribute('aria-expanded',String(!qr.hidden))
      zoom.textContent=qr.hidden?enlarge:t('ดูการ์ด','Show card')
    })
  } catch {
    if(target.isConnected)target.textContent=t('โหลดภาพไม่ครบ ลองเปิดโปสการ์ดอีกครั้งเมื่อออนไลน์','Art unavailable. Please try again when online.')
  }
}
