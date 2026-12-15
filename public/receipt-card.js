import {drawQR} from './qr.js'
import {t} from './wallet-locale.js'

const el=id=>document.getElementById(id)
const host='https://postwing.vercel.app'
const ink='#112748',paper='#fff6dd'
async function picture(src){
 const img=new Image()
 img.src=src
 await img.decode()
 return img
}

// Only public proof references leave the browser. No wallet session, local
// player, current query string, private account, or destination is printed.
export async function postcard({id,image,score,block}){
 const stamp=!!image
 if(stamp?!/^0x[0-9a-f]{64}$/.test(id)||!/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(image):
    !/^[A-Z2-9]{18}$/.test(id)||!Number.isSafeInteger(score)||score<1||!Number.isSafeInteger(block))throw Error('proof')
 const link=host+(stamp?'/kub.html?s='+id.slice(2):'/?express='+id)
 const qr=document.createElement('canvas')
 qr.width=qr.height=stamp?360:328
 if(!drawQR(qr,link,stamp))throw Error('qr')
 const [art,logo,collectible]=await Promise.all([
  picture('/art/sky-s.webp'),picture('/art/wordmark.svg'),
  stamp?picture(image):null,
  document.fonts.load('600 60px Post',t('ไปรษณีย์','POSTWING')),
  document.fonts.ready
 ])
 const canvas=document.createElement('canvas')
 canvas.width=1200;canvas.height=1500
 const c=canvas.getContext('2d')
 function rect(x,y,w,h,color,r=0){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 }
 function label(value,x,y,width,size,color=ink,display=true){
  c.fillStyle=color;c.font=(display?'600 ':'800 ')+size+'px '+(display?'Post, ':'')+'Note,sans-serif'
  c.fillText(value,x,y,width)
 }
 rect(0,0,1200,1500,ink)
 rect(20,20,1160,1460,paper,38)
 c.save()
 rect(36,36,1128,stamp?655:760,ink,28);c.clip()
 const k=Math.max(1128/art.naturalWidth,(stamp?655:760)/art.naturalHeight)
 c.drawImage(art,1164-k*art.naturalWidth,36,art.naturalWidth*k,art.naturalHeight*k)
 const shade=c.createLinearGradient(36,0,800,0)
 shade.addColorStop(0,'#0b265ee0');shade.addColorStop(1,'#0b265e00')
 rect(36,36,1128,760,shade)
 c.restore()
 c.drawImage(logo,86,80,470,151)
 label('KUB MAINNET',100,292,440,41,'#ffdb69',false)
 if(stamp){
  label(t('แสตมป์','Family'),97,423,500,101,paper)
  label(t('ลูกผสม','stamp'),97,529,470,101,paper)
  c.save()
  c.translate(838,776);c.rotate(.075)
  c.shadowColor='#06183c4a';c.shadowBlur=19;c.shadowOffsetY=12
  c.drawImage(collectible,-267,-267,534,534)
  c.restore()
  label('FAMILYBOOK',84,812,422,44,'#08675a',false)
  label('#'+id.slice(2,10).toUpperCase(),80,926,452,77)
 }else{
  label(t('คะแนนของฉัน','My score'),95,438,520,78,paper)
  label(score.toLocaleString('en-US'),86,642,603,186,'#ffd15b')
  label('EXPRESSBOOK    /    #'+block,87,892,1020,45,'#076557',false)
  label(t('เที่ยวบิน ','Flight ')+id,83,992,1030,75)
 }
 for(let i=0;i<23;i++)rect(73+i*47,1073,32,8,i%2?'#e56451':'#317dba')
 const size=qr.width
 c.drawImage(qr,1120-size,1101+(360-size)/2)
 label(stamp?t('สแกนดูแสตมป์','Scan to view'):t('สแกนมาท้าแข่ง','Beat my score'),78,1250,648,85)
 label('postwing.vercel.app',81,1352,603,49,'#26587e',false)
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))
 if(!blob)throw Error('image')
 const file=new File([blob],'POSTWING-'+id.slice(0,10)+'.jpg',{type:'image/jpeg'})
 const dialog=el('postcard'),save=el('download'),send=el('send-card')
 const url=URL.createObjectURL(file)
 save.download=file.name;save.href=el('print').src=url
 const payload={title:'POSTWING',files:[file]}
 send.hidden=!(navigator.share&&navigator.canShare?.(payload))
 send.onclick=async()=>{
  try{await navigator.share(payload)}
  catch(e){if(e.name!=='AbortError')send.hidden=true}
 }
 el('dismiss').onclick=()=>dialog.close()
 dialog.onclose=()=>{URL.revokeObjectURL(url);el('print').removeAttribute('src');save.removeAttribute('href');send.onclick=null}
 dialog.showModal()
}
