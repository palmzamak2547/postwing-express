// The album is not part of damage, matching, replays, or cash rewards.
// Each two-bit cell stores the highest campaign tier won on that island
// with a deployed captain. Replay uses the five original crew slots.
import {pay} from './economy.js'

export const bindings=Object.freeze([
  [0,0,'กระดาษงาช้าง','Ivory'],
  [1,800,'ฟ้าหลังฝน','After rain'],
  [4,3200,'ดอกชมพูพันธุ์ทิพย์','Pink trumpet'],
  [8,10000,'ทะเลเรืองแสง','Sea of stars'],
  [12,22000,'ปีกทอง','Goldwing']
])
export function passport(p,id){
 const a=p.seals?.[id]
 const grades=Array.from({length:12},(_,n)=>((a?.marks||0)>>>n*2)&3)
 return {id,grades,covered:grades.filter(Boolean).length,gold:grades.filter(v=>v===3).length,cover:a?.cover||0,owned:1|(a?.owned||0)}
}
function book(p,id){
 const books=p.seals??={}
 return books[id]??={marks:0,cover:0,owned:1}
}
export function awardSeal(p,g){
 if(g.stage.mode!=='campaign'||g.outcome!=='win'||!g.total?.[0])return
 const {island,tier}=g.stage,id=g.team[0].id
 if(!Object.hasOwn(p.units,id)||!(Number.isInteger(island)&&island>=0&&island<12&&[0,1,2].includes(tier)))return
 const a=book(p,id),offset=island*2,grade=tier+1,old=(a.marks>>>offset)&3
 if(grade<=old)return
 a.marks=(a.marks&~(3<<offset))|(grade<<offset)
 const n=passport(p,id).covered
 return {id,island,grade,covered:n,letter:!old&&(n===1||n===12)?n:0}
}
export function changeBinding(p,id,index){
 if(!Number.isInteger(index)||!bindings[index])throw Error('input')
 const {covered,owned}=passport(p,id)
 const [needed,coin]=bindings[index]
 if(covered<needed)throw Error('locked')
 const purchased=(owned&(1<<index))===0
 if(purchased)pay(p,{coin})
 const a=book(p,id)
 a.owned=owned|(1<<index)
 a.cover=index
 return {id,index,paid:purchased?coin:0}
}

