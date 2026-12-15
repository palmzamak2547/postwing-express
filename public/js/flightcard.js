import {S,t,tr,dialog,html,esc,icon,popup} from './ui.js'
import {portrait} from './portrait.js'
import {cancel,bindingInk} from './cancellations.js'
import {drawQR} from './invite.js'
import {ISLANDS} from './stages.js'
import {TIERS} from './events.js'
import {bindings} from './flightbook.js'
import {INK,PAPER} from './ink.js'

const paper=['#fcedcc','#bbefe4','#ffd4dc','#cfc9ff','#ffe795']
async function postcard(unit,b){
 const art=new Image()
 const island=Math.max(0,b.grades.lastIndexOf(Math.max(...b.grades)))
 art.src='/art/isle'+island+'.webp'
 await Promise.all([art.decode().catch(()=>{}),document.fonts.ready])
 const el=document.createElement('canvas'),ink=bindingInk[b.cover],card=paper[b.cover]
 el.width=1080;el.height=1350
 const c=el.getContext('2d')
 const rect=(x,y,w,h,rad,bg,stroke,lw=4)=>{
   c.beginPath();c.roundRect(x,y,w,h,rad);c.fillStyle=bg;c.fill()
   if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
 }
 const label=(s,x,y,sz,max,col=INK,align='center')=>{
   c.font='800 '+sz+'px Post, Note, sans-serif'
   const a=c.measureText(s)
   if(a.width>max)c.font='800 '+Math.floor(sz*max/a.width)+'px Post, Note, sans-serif'
   c.textAlign=align;c.fillStyle=col
   const z=c.measureText(s)
   c.fillText(s,x,y+(z.actualBoundingBoxAscent-z.actualBoundingBoxDescent)/2)
 }
 c.fillStyle=ink;c.fillRect(0,0,1080,1350)
 rect(25,25,1030,1300,41,card,INK,8)
 c.save();c.beginPath();c.roundRect(49,50,982,346,26);c.clip()
 if(art.naturalWidth){
   const scale=Math.max(982/art.naturalWidth,346/art.naturalHeight),w=art.naturalWidth*scale,h=art.naturalHeight*scale
   c.drawImage(art,540-w/2,223-h/2,w,h)
 }else{c.fillStyle='#82d8ff';c.fillRect(49,50,982,346)}
 c.restore()
 rect(82,82,490,79,17,INK)
 label('POSTWING  /  '+t('สมุดเดินทาง','FLIGHT BOOK'),327,122,37,446,PAPER)
 rect(86,231,630,137,27,PAPER,INK,6)
 label(tr(unit.name),116,278,61,530,ink,'left')
 label(t('หัวหน้าทีม','CAPTAIN')+'   ·   Lv.'+unit.level+'   ·   '+t(...bindings[b.cover].slice(2)),116,333,27,542,INK,'left')
 c.save();rect(674,77,310,310,155,card,INK,9);c.clip()
 portrait(c,unit,676,77,306,306);c.restore()
 rect(49,422,982,616,34,'#fff8e7',ink,5)
 for(let i=0;i<12;i++){
    const x=183+(i%4)*238,y=510+Math.floor(i/4)*199
    cancel(c,i,b.grades[i],x,y,150)
    label(tr(ISLANDS[i].name),x,y+93,29,220,b.grades[i]?INK:'#725d4b')
 }
 label(b.covered+' / 12   '+t('เกาะ','ISLANDS'),92,1126,64,674,ink,'left')
 label(TIERS.map((tier,i)=>tr(tier)+' '+b.grades.filter(g=>g===i+1).length).join('   ·   '),92,1207,36,648,INK,'left')
 label((S.judge?'DEMO   ·   ':'')+'POSTWING.VERCEL.APP',92,1270,29,644,ink,'left')
 const qr=document.createElement('canvas');qr.width=qr.height=328
 if(!drawQR(qr,'https://postwing.vercel.app/'))throw Error('qr')
 c.imageSmoothingEnabled=false
 rect(767,1048,264,264,16,'white',ink,4)
 c.drawImage(qr,776,1057,246,246)
 return new Promise(done=>el.toBlob(done,'image/png'))
}
export async function previewBook(unit,b){
 const file=await postcard(unit,b)
 if(!file||S.view!=='passport'||S.args[0]!==b.id||popup.open)return
 const url=URL.createObjectURL(file)
 popup.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
 dialog(t('โปสการ์ดของ','Postcard from')+' '+esc(tr(unit.name)),html`
  <img class="log-card" src="${url}" width="1080" height="1350" alt="${esc(tr(unit.name))} · ${b.covered}/12">
  <a class="btn gold full" id="log-png" download="POSTWING-${unit.key||'Captain'}-${b.covered}.png" href="${url}">${icon('download')}${t('บันทึก PNG','Save PNG')}</a>
  <p class="small muted">${t('คิวอาร์เปิดเกม ไม่มีข้อมูลบัญชี ถ้าปุ่มไม่ทำงาน ให้กดรูปค้างเพื่อบันทึก','The QR opens the game. No account details. You can also hold the image to save it.')}</p>`,'log-print')
}

