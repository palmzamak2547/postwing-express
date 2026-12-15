// Run before integrating the economy, and again when pricing or grants change.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {EXCHANGES,START,STARTERS,MAX_LEVEL,MAX_RANK,MAX_GEAR,emptyUnit,draw,duplicate,improve,canPay,earn,pay,cost,reward,SUMMON_COST,PITY,HIRE,recruitment,missionReward,featReward} from '../public/js/economy.js'
const pool=readFileSync(new URL('../public/data/crew.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).slice(1).map(row=>{const r=row.split('\t');return {id:+r[0],rarity:+r[6]}})
const max=u=>u.level===MAX_LEVEL&&u.rank===MAX_RANK&&u.gear===MAX_GEAR&&u.evolved
function rng(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function next(u){
 if(u.level<20)return 'level'
 if(!u.evolved)return 'evolve'
 if(u.rank<MAX_RANK&&u.rank*5<u.level)return 'rank'
 if(u.gear<MAX_GEAR&&u.gear*4<u.level)return 'gear'
 if(u.level<MAX_LEVEL)return 'level'
 if(u.rank<MAX_RANK)return 'rank'
 if(u.gear<MAX_GEAR)return 'gear'
 return null
}
function capCost(){
 const p={coin:1e7,stamp:0,plume:1e7,thread:1e7},u=emptyUnit()
 while(next(u))improve(p,u,next(u))
 assert(max(u))
 return Object.fromEntries(['coin','plume','thread'].map(k=>[k,1e7-p[k]]))
}
function simulate(days,attempts,adapt,seed){
 const random=rng(seed),p={...START},units=new Map(STARTERS.map(id=>[id,emptyUnit()]))
 let cleared=0,pity=0,pulls=0,won=0,firstEvo=0,firstMax=0,stall=0,miss=0,peakMiss=0
 const history=[]
 function recruit(id){if(!units.has(id))units.set(id,emptyUnit());else earn(p,duplicate(pool[id].rarity))}
 for(let d=1;d<=days;d++){
   let daily=0
   for(let b=0;b<attempts;b++){
     // Success rates below are declared sensitivities, not observed player data.
     const farming=b%5===4||miss>=3||cleared>=540
     const difficulty=Math.min(1,cleared/445)
     const rate=farming?.98:(.91-.34*difficulty)*adapt
     if(random()>rate){miss++;peakMiss=Math.max(miss,peakMiss);continue}
     won++;daily++;miss=0
     const first=!farming,id=first?cleared%180:Math.max(0,Math.min(179,cleared-1)),tier=first?Math.floor(cleared/180):0
     const mode=daily===5?'raid':daily===8?'tower':'campaign'
     const story=mode==='campaign'&&first
     const stars=1+Number(random()<.69)+Number(random()<.45)
     earn(p,reward({id,tier,mode,first:story,firstMode:mode!=='campaign',best:story?0:3,stars}))
     if(story){
       if(tier===0&&recruitment(id)!=null)recruit(recruitment(id))
       cleared++
     }
     if([1,3,5].includes(daily))earn(p,missionReward([1,3,5].indexOf(daily)))
     if(won<=600&&won%10===0)earn(p,featReward(Math.floor(won/100)))
     while(p.stamp>=SUMMON_COST&&units.size<pool.length){
       if(units.size>60){
         const target=pool.find(x=>!units.has(x.id));const c={stamp:HIRE[target.rarity-1]}
         if(!canPay(p,c))break
         pay(p,c);recruit(target.id);continue
       }
       pay(p,{stamp:SUMMON_COST})
       const pick=draw(pool,pity,random);recruit(pick.id);pulls++
       pity=pick.rarity===4?0:pity+1
       assert(pity<PITY)
     }
     for(const [mat,[rate,target]] of Object.entries(EXCHANGES)){
       if(mat==='stamp'&&units.size<pool.length)continue
       const batches=Math.max(0,Math.floor((p[mat]-100)/rate))
       p[mat]-=batches*rate;p.coin+=batches*target
     }
     const party=[...units.values()]
     let spent=false
     for(let j=0;j<80;j++){
       const focus=party.slice(0,5).find(u=>u.level<10)||party.find(u=>!max(u))
       if(!focus)break
       const k=next(focus),price=cost(focus,k)
       if(!canPay(p,price))break
       improve(p,focus,k);spent=true
       if(focus.evolved&&!firstEvo)firstEvo=won
       if(max(focus)&&!firstMax)firstMax=won
     }
     if(spent||party.every(max))stall=0;else stall++
     assert(stall<60,'too many wins without an affordable upgrade')
     for(const v of Object.values(p))assert(Number.isSafeInteger(v)&&v>=0)
     if(won===1||won===30)history.push(snapshot(d))
   }
   if([1,7,30,60,90,180,365].includes(d))history.push(snapshot(d))
 }
 function snapshot(day){
   const party=[...units.values()],focus=party.find(u=>!max(u))
   return {day,won,cleared,owned:party.length,evolved:party.filter(u=>u.evolved).length,maxed:party.filter(max).length,next:focus?next(focus):'records',coin:p.coin,stamp:p.stamp}
 }
 return {attempts,adapt,seed,won,firstEvo,firstMax,pulls,peakMiss,history}
}
const price=capCost()
const profiles=[[6,.68],[20,.87],[50,1]]
const results=profiles.map(([n,a])=>simulate(180,n,a,20261215))
const runs=profiles.flatMap(([n,a])=>Array.from({length:24},(_,j)=>simulate(180,n,a,1701+j)))
const summary=profiles.map(([attempts])=>{
 const r=runs.filter(t=>t.attempts===attempts)
 const range=f=>[Math.min(...r.map(f)),Math.max(...r.map(f))]
 return {attempts,firstEvoWins:range(t=>t.firstEvo),firstMaxWins:range(t=>t.firstMax),ownedDay30:range(t=>t.history.find(x=>x.day===30&&x.won!==30)?.owned||t.history.at(-1).owned),maxedDay180:range(t=>t.history.at(-1).maxed)}
})
const random=rng(4905),counts=[0,0,0,0];let pity=0,maxGap=0
for(let i=0;i<1e5;i++){const a=draw(pool,pity,random);counts[a.rarity-1]++;pity=a.rarity===4?0:pity+1;assert(pity<PITY);maxGap=Math.max(pity,maxGap)}
assert(pool.length===72&&maxGap===14)
assert(results.every(r=>r.history.at(-1).maxed<72&&r.firstEvo&&r.firstMax))
const report={days:180,seedsPerProfile:24,price,draws:1e5,counts,maxGap,summary,examples:results}
console.log(JSON.stringify({price,counts,maxGap,summary}))
if(process.argv.includes('--save'))writeFileSync(new URL('../docs/economy-model.json',import.meta.url),JSON.stringify(report,null,2)+'\n')

