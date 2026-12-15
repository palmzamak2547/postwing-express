import {tapes} from './duo-tapes.js'
import {stage} from './stages.js'
import {resolveUnit} from './roster.js'

// Only the 18 best clears are visible. Old public cards have no raid field.
const score=value=>Number.isSafeInteger(value)&&value>0?value:0
export const partnerScores=tapes.map(t=>t.score)
export function raidPairs(mine={},theirs={},self='',partner=''){
 const same=self&&self===partner
 return Array.from({length:9},(_,i)=>{
   const a=i*2,b=a+1
   const pair=(me,friend)=>{
     const own=score(mine?.[me]),other=same?0:score(theirs?.[friend])
     const count=Number(own>0)+Number(other>0)
     return {me,friend,own,other,count,complete:count===2,points:own+other}
   }
   const first=pair(a,b),second=pair(b,a)
   // Finish a pair before chasing points. Both phones break ties the same way.
   if(first.count!==second.count)return first.count>second.count?first:second
   if(first.points!==second.points)return first.points>second.points?first:second
   return self<=partner?first:second
 })
}
export function raidTape(id){
 const r=tapes[id]
 if(!r||r.id!==id)throw Error('input')
 const s=stage((id%12)*15+14,0,'raid',id)
 return {config:{stage:s,team:r.ids.map(n=>resolveUnit(n,r.training)),seed:r.seed},inputs:r.inputs,
   result:{digest:r.digest,score:r.score,ticks:r.ticks}}
}
