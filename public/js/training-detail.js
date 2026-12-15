import {TALENTS,HZ,text} from './battle/catalog.js'
import {talentFactor,rankFactor} from './battle/training.js'

// Show the coefficient before stage rules, team buffs and target resistance.
// Timed effects use the exact count of simulation ticks, then round for display.
const fmt=n=>String(Math.round(n*100)/100)
const pct=n=>fmt(n*100)+'%'
const secs=n=>fmt(Math.round(HZ*n)/HZ)
const effect={
 pip:['วิ่งเร็วขึ้นช่วงออกตัว','Initial speed bonus',p=>pct(.4*p)],
 moss:['ลดความเสียหาย','Damage reduction',p=>pct(.3*p)],
 lumi:['ฟื้นพลังชีวิต','Restores',p=>pct(4.05*p)],
 gale:['โจมตีหมู่','Area damage',p=>pct(1+.3*(p-1))],
 fenn:['โจมตีครั้งแรก','First hit',p=>fmt(1+2*p)+'×'],
 bao:['ฟื้นพลังชีวิต','Restores',p=>pct(.073*p)],
 drip:['ฟื้นพลังชีวิต','Restores',p=>pct(.82*p)],
 vesper:['พลังโจมตีทุกครั้งที่ 3','Third hit',p=>fmt(1+p)+'×'],
 taiko:['วิ่งเร็วขึ้นนาน','Speed boost lasts',p=>secs(3*p),true],
 floe:['ศัตรูช้าลงนาน','Slow lasts',p=>secs(2*p),true],
 rivet:['ซ่อมฐานได้','Base HP restored',p=>pct(.052*p)],
 nimbus:['โจมตีบอสแรงขึ้น','Extra damage to bosses',p=>pct(.55*p)],
 kibo:['พลังงานที่ได้คืน','Energy recovered',p=>fmt(12*p)],
 clover:['ลดความเสียหายให้ทีม','Damage blocked for allies',p=>pct(.2*p)],
 zip:['ลดเวลารอสกิล','Skill cooldown reduced by',p=>pct(.08*p)],
 sol:['เมื่อศัตรูเหลือพลังชีวิตต่ำกว่าครึ่ง โจมตีแรงขึ้น','Bonus damage below half enemy HP',p=>pct(.45*p)],
 pierce:['โจมตีศัตรูที่มีเกราะหรือโล่แรงขึ้น','Bonus damage against armor or shields',p=>pct(.28*p)],
 dive:['โจมตีศัตรูกลางอากาศแรงขึ้น','Bonus damage against flyers',p=>pct(.5*p)],
 mark:['ทำเครื่องหมายนาน','Mark lasts',p=>secs(2*p),true],
 echo:['พลังโจมตีกระจาย','Echo damage',p=>pct(.92*p)],
 pulse:['แรงผลักศัตรูทั่วไป','Push distance',p=>fmt(44*p)],
 ward:['รับเกราะ','Shield strength',p=>pct(.4*p)],
 harvest:['พลังงานที่ได้ต่อศัตรูที่ล้ม','Energy per knockout',p=>fmt(5*p)],
 dash:['วิ่งเร็วขึ้นหลังโจมตี','Speed bonus after attacking',p=>pct(.55*p)],
 thorn:['สะท้อนความเสียหาย','Damage reflected',p=>pct(.29*p)],
 renew:['ฟื้นพลังชีวิตทุกวินาที','Restores each second',p=>pct(.052*p)],
 gravity:['หยุดศัตรูทั่วไปนาน','Holds regular enemies for',p=>secs(1.65*p),true],
 relay:['วิ่งเร็วขึ้นนาน','Speed boost lasts',p=>secs(4*p),true],
 flurry:['ความเสียหายจากการโจมตีซ้ำ','Follow-up damage',p=>pct(.73*p)],
 mender:['ฟื้นพลังชีวิตให้ทีม','Restores to allies',p=>pct(.16*p)],
 gust:['แรงผลักศัตรูทั่วไป','Push distance',p=>fmt(87*p)],
 rally:['โจมตีแรงขึ้นนาน','Attack boost lasts',p=>secs(4*p),true],
 blaze:['ไฟเผาแต่ละครั้ง','Burn damage each second',p=>pct(.19*p)],
 vow:['รับเกราะ','Shield strength',p=>pct(.23*p)],
 parcel:['เพิ่มเกราะให้ทีม','Shield for each ally',p=>pct(.18*p)],
 surge:['ลดเวลารอสกิล','Skill cooldown reduced by',p=>pct(.19*p)]
}
export function trainingDetail(u,rank=u.rank||1) {
 const p=talentFactor(rank,u.evolved),atk=rankFactor(rank)
 const row=effect[u.skill],base=TALENTS[u.skill].desc
 const [th,en,measure,time]=row||['ตัวคูณพลังโจมตี','Attack multiplier',()=>pct(atk)]
 const v=measure(p)
 const value=time?text(v+' วิ',v+'s'):text(v.replace('×',' เท่า'),v)
 let desc=base
 if(['pip','moss','nimbus','sol'].includes(u.skill)){
   desc=text(base.th.replace(/\d+%/,v),base.en.replace(/\d+%/,v))
 }else if(u.skill==='taiko'||u.skill==='floe'){
   desc=text(base.th.replace(/\d+ วินาที/,v+' วินาที'),base.en.replace(/\d+s/,v+'s'))
 }else if(u.skill==='kibo'){
   desc=text(base.th.replace('12',v),base.en.replace('12',v))
 }else if(u.skill==='fenn')desc=text('การโจมตีครั้งแรกแรงเป็น '+value.th,'The first hit deals '+v+' damage.')
 else if(u.skill==='vesper')desc=text('โจมตีแรงเป็น '+value.th+' ทุกครั้งที่ 3','Every third hit deals '+v+' damage.')
 return {label:text(th,en),value,desc,attack:Math.max(1,Math.round(u.atk*atk)),factor:pct(atk),fixed:!row}
}

