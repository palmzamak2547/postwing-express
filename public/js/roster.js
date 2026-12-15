import rows from './crew.js'
import {baseStats,ROLES,TALENTS,text} from './battle/catalog.js'
const exceptions=['goggles','cap','nurse','wizard','scarf','cap','doctor','cape','band','cap','mechanic','star','backcap','leaf','visor','crown']
export const HATS=['cap','band','visor','pilot','flower','goggles','leaf','wizard','star','crown','nurse','horn','backcap','doctor','mechanic','scarf','cape']
const specialties=['boots','bag','bell']
export const ROSTER=rows.map(([key,th,kind,role,skill,rarity,hue,accent,bio,story],id)=>({
 id,key,name:text(th,key==='post'?'Postmaster':key[0].toUpperCase()+key.slice(1)),kind,role,skill,rarity,hue,accent,bio:text(bio,story),
 hat:exceptions[id]||HATS[(id*7+Math.floor(id/4))%HATS.length],
 variant:id<4?0:(id*7+Math.floor(id/6)+rarity)%12,signature:specialties[id%3]
}))
// A signed English biography stores a mood, optional hometown and story
// as separate fragments. Join them only when displaying the courier.
export function displayBio(u){
 const bio=u.bio
 if(!bio?.en||!u.mood)return bio
 const parts=bio.en.split(/\s+\u00b7\s+/)
 if(parts.length<2||!/^(Bold|Gentle|Playful|Calm)\b/.test(parts[0]))return bio
 const story=parts.pop()
 let who=parts[0].replace(/^./,c=>c.toLowerCase())
 if(!who.includes(' '))who+=' courier'
 if(parts[1]?.startsWith('From '))who+=' '+parts[1].replace(/^From /,'from ')
 // The outfit is visible on the portrait. Keep the sentence about the courier.
 who=who.split(', ')[0]
 return {...bio,en:'This '+who+' '+story.replace(/^./,c=>c.toLowerCase())}
}
export const KINDS=[...new Set(ROSTER.map(r=>r.kind))]
export const CLASSES=Object.keys(ROLES)
export const rankTitle=[null,text('ทั่วไป','Common'),text('พิเศษ','Rare'),text('ยอดฝีมือ','Epic'),text('ตำนาน','Legendary')]
export const gearTitles={bag:text('กระเป๋ากันฝน','Storm bag'),bell:text('กระดิ่งเรียกพลัง','Power bell'),boots:text('รองเท้าติดลม','Wind shoes')}
export const gearHint={bag:text('เพิ่มพลังชีวิต','More health'),bell:text('เพิ่มพลังโจมตี','More attack'),boots:text('เพิ่มความเร็ว','More movement speed')}
let tweaks={}
export function setBalance(rules={}){
 tweaks={}
 for(const [id,entry] of Object.entries(rules))if(ROSTER[id]&&entry){
   const patch={}
   for(const k of ['atk','hp','cd','cost','range','speed'])if(entry[k]>=.85&&entry[k]<=1.15&&Number.isFinite(entry[k]))patch[k]=entry[k]
   tweaks[id]=patch
 }
}
export function resolveUnit(id,progress={},spec=null,balance=tweaks){
 const row=spec||ROSTER[id]
 if(!row||!Object.hasOwn(ROLES,row.role)||!Object.hasOwn(TALENTS,row.skill))throw Error('unit')
 const {level=1,rank=1,evolved=false,gear=0,gearType='bag'}=progress
 const v=baseStats(row.role,row.variant)
 const scale=1+(level-1)*.026+(evolved?.23:0)+gear*.016
 v.hp=Math.round(v.hp*(scale+(gearType==='bag'?gear*.0075:0)))
 v.atk=Math.round(v.atk*(scale+(gearType==='bell'?gear*.0075:0)))
 v.speed=Math.round(v.speed*(1+(gearType==='boots'?gear/150:0)))
 for(const [key,mul] of Object.entries(balance[id]||{}))v[key]=key==='cd'?Math.round(v[key]*mul*10)/10:Math.round(v[key]*mul)
 return {...row,...v,id,level,rank,evolved,gear,gearType}
}
export function fromBook(p,id){return resolveUnit(id,p.units[id],p.forged[id])}
export const ownsUnit=(p,id)=>((Number.isInteger(id)&&!!ROSTER[id])||(typeof id==='string'&&/^f[a-z0-9]{4,18}$/.test(id)&&Object.hasOwn(p.forged,id)))&&Object.hasOwn(p.units,id)
export function lineup(p,ids=p.team){return ids.map(id=>fromBook(p,id))}
export function teamPower(units){return Math.round(units.reduce((t,u)=>t+100*((u.level-1)*.026+1+u.gear*.019+(u.evolved?.23:0)+(u.rank-1)*.01),0))}

