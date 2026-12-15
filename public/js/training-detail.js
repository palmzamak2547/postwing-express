import {TALENTS,HZ,text} from './battle/catalog.js'
import {talentFactor,rankFactor} from './battle/training.js'

// Show the coefficient before stage rules, team buffs and target resistance.
// Timed effects use the exact count of simulation ticks, then round for display.
const fmt=n=>String(Math.round(n*100)/100)
const pct=n=>fmt(n*100)+'%'
const secs=n=>fmt(Math.round(HZ*n)/HZ)
const effect={
 pip:['ความเร็วช่วงออกตัว','Initial speed bonus',p=>pct(.4*p)],
 moss:['ลดความเสียหาย','Damage reduction',p=>pct(.3*p)],
 lumi:['รักษาเทียบพลังโจมตี','Healing per ATK',p=>pct(4.05*p)],
 gale:['ตัวคูณโจมตีหมู่','Sweep damage',p=>pct(1+.3*(p-1))],
 fenn:['โจมตีครั้งแรก','First hit',p=>fmt(1+2*p)+'×'],
 bao:['ฟื้นจากชีวิตสูงสุด','Max HP restored',p=>pct(.073*p)],
 drip:['รักษาเทียบพลังโจมตี','Healing per ATK',p=>pct(.82*p)],
 vesper:['โจมตีครั้งที่ 3','Third hit',p=>fmt(1+p)+'×'],
 taiko:['เวลาเร่งฝีเท้า','Haste duration',p=>secs(3*p),true],
 floe:['เวลาลดความเร็ว','Slow duration',p=>secs(2*p),true],
 rivet:['ฟื้นพลังฐาน','Base HP restored',p=>pct(.052*p)],
 nimbus:['โจมตีบอสเพิ่ม','Extra boss damage',p=>pct(.55*p)],
 kibo:['พลังที่ได้คืน','Energy returned',p=>fmt(12*p)],
 clover:['ลดความเสียหายให้เพื่อน','Ally protection',p=>pct(.2*p)],
 zip:['ลดเวลารอสกิล','Cooldown reduction',p=>pct(.08*p)],
 sol:['โจมตีปิดฉากเพิ่ม','Finisher bonus',p=>pct(.45*p)],
 pierce:['โจมตีเกราะเพิ่ม','Armor damage bonus',p=>pct(.28*p)],
 dive:['โจมตีตัวบินเพิ่มจากท่า','Talent bonus vs flyers',p=>pct(.5*p)],
 mark:['เวลาติดเครื่องหมาย','Mark duration',p=>secs(2*p),true],
 echo:['พลังโจมตีกระจาย','Echo damage',p=>pct(.92*p)],
 pulse:['แรงผลักศัตรูทั่วไป','Normal knockback',p=>fmt(44*p)],
 ward:['เกราะจากชีวิตสูงสุด','Barrier per max HP',p=>pct(.4*p)],
 harvest:['พลังต่อศัตรูที่ล้ม','Energy per knockout',p=>fmt(5*p)],
 dash:['เร่งหลังปะทะ','Speed after clash',p=>pct(.55*p)],
 thorn:['สะท้อนความเสียหาย','Damage returned',p=>pct(.29*p)],
 renew:['ฟื้นชีวิตต่อวินาที','Max HP per second',p=>pct(.052*p)],
 gravity:['ตรึงศัตรูทั่วไป','Normal root duration',p=>secs(1.65*p),true],
 relay:['เวลาเร่งฝีเท้า','Haste duration',p=>secs(4*p),true],
 flurry:['พลังโจมตีซ้ำ','Follow-up damage',p=>pct(.73*p)],
 mender:['ฟื้นชีวิตให้ทีม','Ally HP restored',p=>pct(.16*p)],
 gust:['แรงผลักศัตรูทั่วไป','Normal knockback',p=>fmt(87*p)],
 rally:['เวลาเพิ่มพลัง','Rally duration',p=>secs(4*p),true],
 blaze:['ไฟต่อครั้งเทียบพลังโจมตี','Burn per ATK',p=>pct(.19*p)],
 vow:['เกราะจากชีวิตสูงสุด','Barrier per max HP',p=>pct(.23*p)],
 parcel:['เกราะจากชีวิตสูงสุด','Ally barrier per max HP',p=>pct(.18*p)],
 surge:['ลดเวลารอสกิล','Cooldown reduction',p=>pct(.19*p)]
}
export function trainingDetail(u,rank=u.rank||1) {
 const p=talentFactor(rank,u.evolved),atk=rankFactor(rank)
 const row=effect[u.skill],base=TALENTS[u.skill].desc
 const [th,en,measure,time]=row||['ตัวคูณพลังโจมตี','Attack multiplier',()=>pct(atk)]
 const v=measure(p)
 const value=time?text(v+' วิ',v+'s'):text(v,v)
 let desc=base
 if(['pip','moss','nimbus','sol'].includes(u.skill)){
   desc=text(base.th.replace(/\d+%/,v),base.en.replace(/\d+%/,v))
 }else if(u.skill==='taiko'||u.skill==='floe'){
   desc=text(base.th.replace(/\d+ วินาที/,v+' วินาที'),base.en.replace(/\d+s/,v+'s'))
 }else if(u.skill==='kibo'){
   desc=text(base.th.replace('12',v),base.en.replace('12',v))
 }else if(u.skill==='fenn')desc=text('โจมตีครั้งแรกแรง '+v,'First strike deals '+v+' damage.')
 else if(u.skill==='vesper')desc=text('โจมตีทุกครั้งที่ 3 แรง '+v,'Every third strike deals '+v+' damage.')
 return {label:text(th,en),value,desc,attack:Math.max(1,Math.round(u.atk*atk)),factor:pct(atk),fixed:!row}
}

