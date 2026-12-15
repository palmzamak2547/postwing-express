import {t,tr,fmt,dialog,html,$,button,icon} from './ui.js'
import {BOSSES} from './stages.js'
import {pen} from './ink.js'
import {pose,paintCourier} from './courier.js'

async function asset(src){
 const img=new Image()
 img.src=src
 try{await img.decode();return img}catch{return null}
}
function draw(i,pair,me,other,bot,sky,wordmark){
 const paper=document.createElement('canvas')
 paper.width=1200;paper.height=780
 const c=paper.getContext('2d'),p=pen(c)
 const dark='#102748',cream='#fff5d9',sun='#ffce55',mint='#86f1db'
 const text=(v,x,y,sz,w,col=dark,border=false)=>{
   c.textAlign='center';c.textBaseline='middle';c.font='800 '+sz+'px Post, sans-serif'
   if(border){c.lineWidth=9;c.strokeStyle=dark;c.strokeText(v,x,y,w)}
   c.fillStyle=col;c.fillText(v,x,y,w)
 }
 c.fillStyle=cream;c.fillRect(0,0,1200,780)
 c.save()
 for(let n=-11;n<27;n++){
  c.fillStyle=n%2?'#ef4f3e':'#1e68ab'
  c.beginPath();const x=n*71;c.moveTo(x,0);c.lineTo(x+41,0);c.lineTo(x+681,780);c.lineTo(x+640,780);c.fill()
 }
 c.restore()
 p.rect(18,18,1164,744,26,cream,dark,5)
 c.save();c.beginPath();c.roundRect(36,36,1128,556,21);c.clip()
 c.fillStyle='#91dcff';c.fillRect(36,36,1128,556)
 if(sky){
  const q=Math.max(1128/sky.width,556/sky.height)
  c.drawImage(sky,600-sky.width*q/2,314-sky.height*q/2,sky.width*q,sky.height*q)
 }
 const haze=c.createLinearGradient(0,30,0,586)
 haze.addColorStop(0,'#02194490');haze.addColorStop(.48,'#fff6d022');haze.addColorStop(.76,'#06143b22');haze.addColorStop(1,'#06143bda')
 c.fillStyle=haze;c.fillRect(36,36,1128,556)
 if(wordmark)c.drawImage(wordmark,61,61,303,96)
 else text('POSTWING',220,101,45,302,cream,true)
 p.rect(842,67,292,70,33,dark,cream,3)
 text((bot?t('ซ้อม','Practice'):t('คู่หู','Raid duo'))+' '+String(i+1).padStart(2,'0')+' / 09',988,103,32,257,cream)
 const paint=(u,x,dir)=>{
   c.save();c.translate(x,489)
   p.oval(0,0,112,15,'#0c204f70',null)
   paintCourier(c,u,pose('victory',.34,.28,.34,.68,u.evolved),.28,.34,{dir,size:2.44,quality:3,calm:true})
   c.restore()
 }
 paint(me,284,1);paint(other,916,-1)
 for(const [x,y,r] of [[455,206,16],[746,176,10],[481,393,12],[792,371,19],[131,312,13],[1075,210,18]])p.star(x,y,r,sun,cream,2)
 p.oval(600,283,104,104,dark,cream,8)
 p.oval(600,283,90,90,null,sun,4)
 p.envelope(600,282,129,-.14,cream)
 p.star(655,223,25,sun,dark,1.5)
 p.rect(425,414,350,75,36,dark,cream,4)
 text(fmt(pair.points),600,454,49,310,sun)
 for(const [x,u,n,col] of [[284,me,pair.own,mint],[916,other,pair.other,sun]]){
  text(tr(u.name)+' '+fmt(n),x,543,34,454,col,true)
 }
 c.restore()
 text(tr(BOSSES[pair.me].name)+'   ×   '+tr(BOSSES[pair.friend].name),600,647,43,1078)
 text(t('บุกบอสเป็นคู่','Duo raids')+' '+(bot?t('ซ้อมกับบอต','Bot practice'):t('คะแนนของทั้งคู่','Our best scores'))+' postwing.vercel.app',600,714,28,1060,'#275584')
 return paper.toDataURL('image/png')
}
export async function postcard(i,pair,me,other,bot){
 const title=t('โปสการ์ดคู่หู','Duo postcard')
 dialog(title,html`<div id="duo-print" class="stack"><p>${t('กำลังสร้างโปสการ์ด…','Making postcard…')}</p></div>`,'wide')
 const box=$('duo-print')
 const [sky,mark]=await Promise.all([asset('/art/isle'+(pair.me%12)+'.webp'),asset('/art/wordmark.svg'),document.fonts.ready])
 if(!box?.isConnected)return
 const url=draw(i,pair,me,other,bot,sky,mark)
 box.innerHTML=html`<img alt="${title} ${fmt(pair.points)}" class="duo-print">
 <p class="muted">${t('ใช้ภาพหัวหน้าทีมปัจจุบันและซ่อนรหัสเพื่อน แตะภาพค้างไว้เพื่อบันทึก','The postcard shows your current Captains and hides friend codes. Press and hold to save it.')}</p>
 <a class="btn gold full" download="POSTWING-duo-${i+1}.png">${icon('download')}${t('บันทึกรูป','Save image')}</a>
 ${button('close',t('กลับไปบุกบอส','Back to raids'),'trim','replay')}`
 box.querySelector('img').src=url
 box.querySelector('a').href=url
}

