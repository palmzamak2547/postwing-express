import {text} from './battle/catalog.js'
import {stage} from './stages.js'
import {direct} from './director.js'
import {resolveUnit} from './roster.js'
export const modes={
 campaign:text('ด่านเนื้อเรื่อง','Story'),tower:text('หอคอย','Tower'),raid:text('บุกบอส','Boss raid'),
 daily:text('ด่านประจำวัน','Daily challenge'),weekly:text('ด่านประจำสัปดาห์','Weekly challenge'),event:text('เทศกาล','Festival'),arena:text('ประลอง','Arena')
}
export const TIERS=[text('ปกติ','Normal'),text('ท้าทาย','Hard'),text('ตำนาน','Legend')]
export const themes=['#268edf','#ac487e','#1f9872','#6240a0','#509132','#0c91b8','#7290bc','#ba6b32','#c64039','#315989','#4656bd','#c2703c']
export const dayNumber=(ms=Date.now())=>Math.floor((ms+7*3600e3)/86400e3)
export const dayString=n=>new Date(n*86400e3).toISOString().slice(0,10)
export const seasonFor=n=>'S'+Math.floor((n-4)/28)
export const weekFor=n=>Math.floor((n+3)/7)
export const EVENTS=[
 ['ตลาดโคมลอย','Floating lights',22,'tide',1,['Aa','CE','Db','C?','ED','C!#'],'ยึดสะพานไว้เพื่อฟื้นพลังงานให้ทันศัตรูชุดสุดท้าย','Hold the bridge to refill Energy before the last wave.'],
 ['ปีกเหนือเมฆ','Above the clouds',38,'wind',12,['DD','aC','AB','BD','D?','C!#'],'ศัตรูบินมาทีละคู่ ใช้ตาเหยี่ยวคอยดัก','Flying enemies come in pairs. Bring an Ace.'],
 ['จดหมายหลังฝน','After the rain',142,'storm',9,['AB','cD','E!','D?','EC','A#'],'กางโล่ตอนแถบเขียวเพื่อกันฟ้าผ่า','Save Guard for the lightning.'],
 ['แก้วกลางคลื่น','Sea glass',83,'reef',5,['EC','CC','aD','A?','Bb','D#E'],'เจาะเกราะฟองอากาศก่อนศัตรูกลุ่มใหญ่จะมาถึง','Break the bubble shields before the big wave.'],
 ['ตู้จดหมายยามดึก','Midnight post',54,'shade',3,['Ca','DB','cC','A?','Be','A!#'],'ส่งตัวถือโล่ฝ่าหมอกก่อนส่งตาเหยี่ยว','Deploy a Guard before your Ace to see through the fog.'],
 ['กลิ่นมะม่วงสุก','Mango season',65,'sap',4,['Ae','CB','EC','C?','E!','cD#'],'กดรักษาก่อนพลังชีวิตเหลือต่ำกว่าครึ่ง ทีมจะได้วิ่งเร็วเหมือนเดิม','Use Heal before your team drops below half HP.'],
 ['หิมะแรก','First snow',96,null,6,['CA','Dd','Ee','C?','CE','D#'],'เตรียมรับตัวบินและแม่ทัพน้ำแข็ง','Bring an Ace for flying enemies and an ice boss.'],
 ['ระฆังทองเหลือง','Brass bells',111,'clock',7,['AC','DD','ED','D?','CC','E#'],'กดเร่งพลังเมื่อตัวละครเริ่มวิ่ง','Tap Boost once your team starts moving.'],
 ['เทศกาลเชิดสิงโต','Lion parade',125,null,15,['AB!','CA','aE','CB','DA?','A#'],'ใช้สายกวาดกลุ่มโจมตีศัตรูหลายตัวพร้อมกัน','Deploy a Sweeper to hit groups of enemies.'],
 ['ดาวตกในขวดแก้ว','Starlight in a jar',156,null,10,['Ec','CB','A!','D?','bC','D#C'],'กางโล่ป้องกันทีมตอนฝนดาวตก','Tap Guard when the meteors fall.'],
 ['ไปรษณีย์รุ่งอรุณ','Sunrise special',171,null,17,['CA','Ed','AA!','B?','CC','E#'],'สลับสายตัวละครตอนลงสนาม บอสจำได้ถ้าใช้สายเดิมซ้ำ','Switch roles often. The fox learns your pattern.'],
 ['เส้นทางกลับบ้าน','Homeward bound',12,'sun',0,['AA','BC','dD','A?','aC','B#'],'ใช้สายลมกรด พอผ่านครึ่งทางจะวิ่งเร็วขึ้นอีก','Runners speed up after the halfway point.']
].map(([th,en,id,rule,boss,groups,ht,he])=>({id,...(rule?{rule}:{}),boss,groups,name:text(th,en),hint:text(ht,he)}))
export const defaultAnchor={day:'2026-12-15',number:37384260,hash:'0x3582dce731a36237ac58686e9d468bcf0681745275fa6b188980c9eca2678ce6',timestamp:1797267600,seed:897768679}
export function calendar(day=dayNumber(),anchor=null,content={}){
 const a=anchor?.day===dayString(day)?anchor:dayString(day)===defaultAnchor.day?defaultAnchor:null
 const variants={daily:(a?.seed??day)&0x7fffffff,weekly:weekFor(day),event:Math.floor(day/3)}
 return {day,variants,season:seasonFor(day),anchor:a,event:content?.event??EVENTS[variants.event%EVENTS.length],revision:content?.revision||1,rules:content?.rules||{},stages:content?.stages||{}}
}
const group=(level)=>[0,1,2,3,16].map(id=>resolveUnit(id,{level,rank:1+Math.floor(level/7),gear:Math.min(12,Math.floor(level/4)),evolved:level>=20}))
export function challenge(mode,cal,tier=0){
 const level=mode==='daily'?6:mode==='weekly'?18:12
 return direct(mode,cal.variants[mode],group(level),tier,mode==='event'?cal.event:null)
}
export function routeFor(req,p,cal){
 if(!Number.isInteger(req.tier)||req.tier<0||req.tier>2||!Number.isInteger(req.id))throw Error('locked')
 const {mode,tier,id}=req
 if(mode==='campaign'){
  if(id<0||id>=180||id>p.unlocked[tier]||(tier>0&&!p.stars[(tier-1)*180+id]))throw Error('locked')
  return stage(id,tier,mode,0,cal.stages[id]||null)
 }
 if(mode==='tower')return stage((p.floor-1)%180,tier,mode,p.floor)
 if(mode==='raid'){
  if(id<0||id>=18)throw Error('locked')
  return stage((id%12)*15+14,tier,mode,id)
 }
 if(['daily','weekly','event'].includes(mode)){
  const route=challenge(mode,cal,tier)
  if(!route.certified)throw Error('locked')
  return route
 }
 if(mode==='arena')return stage((cal.day%12)*15,0,'arena',cal.day)
 throw Error('locked')
}

