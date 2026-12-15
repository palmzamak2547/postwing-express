import {awardSeal,changeBinding} from './flightbook.js'
import {ROSTER,fromBook,lineup,resolveUnit,ownsUnit as known} from './roster.js'
import {FORGE_LIMIT,isMergeId} from './merge.js'
import {MAX_LEVEL,MAX_RANK,MAX_GEAR,START,STARTERS,HIRE,GEAR,EXCHANGES,emptyUnit,improve,canPay,earn,pay,reward,duplicate,draw,SUMMON_COST,recruitment,missionReward,featReward} from './economy.js'
import {dayNumber,seasonFor,weekFor,calendar,routeFor} from './events.js'
import {text} from './battle/catalog.js'
import {replay,result,coach} from './battle.js'
export const joinId=(mode,id,tier)=>mode+'-'+id+'-'+tier
const sum=arr=>arr.reduce((a,b)=>a+b,0)
export function newProfile(demo=false,day=dayNumber()){
 const units={}
 for(const id of STARTERS)units[id]=emptyUnit()
 const profile={schema:1,demo,...START,units,team:[0,1,2,3,16],defense:[],style:'counter',helper:'',friends:[],sets:[],
   unlocked:[0,0,0],stars:{},best:{},floor:1,raid:{},seals:{},tickets:{},pity:0,forged:{},totalStars:0,last:0,seq:0,
   season:seasonFor(day),rating:1000,ledger:[],seasonWins:0,seasonMatches:0,seasonArchive:[],history:[],
   totals:{wins:0,tries:0,kills:0,sent:0,perfect:0,levels:0,ranks:0,evolved:0,summons:0,crafted:0,gear:0,raids:0,ranked:0,streak:0,borrow:0,modes:0,clear:0,three:0},
   claim:[],days:[],daily:{},eventBest:{},day,chain:{},profile:0,helperUses:0}
 if(demo){
   for(const u of ROSTER)units[u.id]={level:60,rank:10,gear:12,evolved:true,gearType:u.signature}
   Object.assign(profile,{coin:268900,stamp:12000,plume:1300,thread:2400,unlocked:[179,179,179],floor:48,last:179})
   for(let i=0;i<540;i++)profile.stars[i]=3
   profile.totalStars=1620
   for(const u of ROSTER)profile.seals[u.id]={marks:0xffffff,cover:0,owned:31}
   profile.totals.evolved=72
   profile.sets=[[1,0,3,17,2],[17,41,14,16,7],[15,68,53,16,20]]
 }
 return profile
}
export function syncDay(p,day){
 const season=seasonFor(day)
 if(p.season!==season){
   p.seasonArchive=[{id:p.season,rating:p.rating,wins:p.seasonWins,matches:p.seasonMatches},...p.seasonArchive].slice(0,12)
   p.season=season;p.rating=1000;p.seasonWins=0;p.seasonMatches=0
 }
 if(p.day!==day){
   p.day=day
   p.daily={}
 }
 return p
}
export const starsOf=(p,island,tier)=>sum(Array.from({length:15},(_,i)=>p.stars[tier*180+island*15+i]||0))
const tasks={
 wins:['ชนะการต่อสู้','Win battles'],sent:['ส่งจดหมายในรอบที่ชนะ','Deliver letters in battles you win'],kills:['กำจัดศัตรูในรอบที่ชนะ','Defeat enemies in battles you win'],
 tries:['เล่นจนจบรอบ','Finish battles'],perfect:['สะท้อนการโจมตีในรอบที่ชนะ','Reflect attacks in battles you win'],levels:['อัปเลเวลตัวละคร','Level up couriers'],ranks:['อัปเลเวลสกิล','Upgrade skills'],
 summons:['เปิดซอง','Open envelopes'],gear:['อัปเกรดอุปกรณ์','Upgrade gear'],crafted:['สร้างตัวละคร','Create a courier'],
 evolved:['เปลี่ยนร่าง','Evolve couriers'],raids:['ชนะในโหมดบุกบอส','Win raids'],ranked:['ประลองกับผู้เล่นอื่น','Play against other teams'],three:['คว้าสามดาว','Earn 3 stars in a stage'],modes:['ชนะด่านพิเศษ','Win special stages'],
 borrow:['เรียกตัวช่วยแล้วชนะ','Win with Assist'],clear:['ผ่านด่านครั้งแรก','Clear new stages'],owned:['สะสมตัวละคร','Collect couriers'],stars:['สะสมดาว','Collect stars'],tower:['ผ่านด่านในหอคอย','Clear tower floors']
}
export function missions(p){
 const picks=[['wins',1],['sent',8],['tries',5],['kills',15],['perfect',1],['levels',1],['three',1],['modes',1],['gear',1],['ranks',1]]
 let bonus=picks[4+(p.day*7)%6]
 const key=bonus[0],cap=({levels:['level',MAX_LEVEL],gear:['gear',MAX_GEAR],ranks:['rank',MAX_RANK]})[key]
 // Keep an earned badge after the last upgrade. Give fully trained rosters a battle task instead.
 if(cap&&!p.daily[key]&&Object.values(p.units).every(u=>u[cap[0]]>=cap[1]))bonus=picks[6]
 const list=[picks[0],picks[1+p.day%3],bonus]
 return list.map(([key,goal],n)=>({id:'d'+n,name:text(...tasks[key]),key,goal,value:p.daily[key]||0,price:missionReward(n),claimed:!!p.daily['d'+n]}))
}
const levels=[1,3,5,10,20,35,60,100,180,300,500,1000]
const goals={
 wins:levels,sent:levels.map(n=>n*8),kills:levels.map(n=>n*25),perfect:levels,
 gear:levels.slice(0,-1),ranks:levels.slice(0,-1),levels:levels.map(n=>n*4),summons:levels,
 evolved:[1,2,3,5,10,20,30,45,60,72],raids:levels,ranked:levels,three:levels,modes:levels,crafted:[1,2,4,6,8,12,16,20],
 clear:[1,5,15,30,45,60,90,135,180,270,360,540],owned:[7,9,12,16,24,36,42,48,60,66,72],
 stars:[3,9,15,30,60,120,180,270,400,540,810,1080,1350,1620],tower:[1,5,10,20,30,40,60,80,100,125,150,200],
 borrow:[1,3,5,10,20,30,50,100]
}
export const achievementCount=sum(Object.values(goals).map(x=>x.length))
export function achievements(p){
 const a=[]
 for(const [key,thresholds] of Object.entries(goals)){
   const value=key==='stars'?p.totalStars:key==='tower'?p.floor-1:key==='owned'?Object.keys(p.units).filter(x=>Number.isInteger(+x)).length:p.totals[key]||0
   const index=thresholds.findIndex((_,i)=>!p.claim.includes(key+i))
   const i=index<0?thresholds.length-1:index
   a.push({id:key+i,key,name:text(...tasks[key]),goal:thresholds[i],value,price:featReward(i),claimed:index<0,band:i+1,of:thresholds.length})
 }
 return a
}
export const pending=p=>[...missions(p),...achievements(p)].filter(x=>!x.claimed&&x.value>=x.goal)
// One milestone row can contain several earned tiers. Count all of them for
// the badge without granting rewards or modifying the server-owned profile.
export const pendingCount=p=>pending(p).reduce((n,q)=>{
 if(!q.band)return n+1
 return n+goals[q.key].reduce((k,goal,i)=>k+Number(q.value>=goal&&!p.claim.includes(q.key+i)),0)
},0)
export function awardTasks(p,one='all'){
 const grants={}
 let n=0
 // One claim atomically collects every completed tier, even after months away.
 for(let ready=pending(p);ready.length;ready=pending(p)){
   for(const item of ready){
     if(one!=='all'&&item.id!==one)continue
     earn(grants,item.price)
     if(/^d\d$/.test(item.id))p.daily[item.id]=1
     else p.claim.push(item.id)
     n++
   }
   if(one!=='all')break
 }
 if(n===0)throw Error('used')
 earn(p,grants)
 return {grants,n}
}
export function count(p,key,n=1){
 if(!Number.isSafeInteger(n)||n<0)throw Error('input')
 p.totals[key]=(p.totals[key]||0)+n
 p.daily[key]=(p.daily[key]||0)+n
}
function recruit(p,id){
 const owned=Object.hasOwn(p.units,id)
 const bonus=owned?duplicate(ROSTER[id].rarity):null
 if(owned)earn(p,bonus)
 else p.units[id]=emptyUnit()
 return {id,owned,bonus}
}
export function validateTeam(p,ids){
 if(!Array.isArray(ids)||ids.length!==5||new Set(ids).size!==5||!ids.every(id=>known(p,id)))throw Error('unit')
 return [...ids]
}
export function assignForge(p,spec){
 if(isMergeId(spec?.id))throw Error('unit')
 return addCourier(p,spec)
}
export function forgeCourier(p,spec){
 if(p.demo)return assignForge(p,spec)
 const count=p.forgeDay?.day===p.day?p.forgeDay.count:0
 if(count>=FORGE_LIMIT)throw Error('limit')
 const info=assignForge(p,spec)
 p.forgeDay={day:p.day,count:count+1}
 return info
}
export function addCourier(p,spec){
 if(!/^f[a-z0-9]{4,18}$/.test(spec?.id)||Object.hasOwn(p.units,spec.id))throw Error('unit')
 if(Object.keys(p.forged).length>=40)throw Error('limit')
 p.forged[spec.id]=spec
 p.units[spec.id]=p.demo?{level:60,rank:10,gear:12,evolved:true,gearType:'bell'}:emptyUnit()
 count(p,'crafted')
 const replaces=p.team.findIndex(id=>fromBook(p,id).role===spec.role)
 // Place at the front of the ribbon, keep the user's other roles.
 p.team.splice(replaces<0?4:replaces,1)
 p.team.unshift(spec.id)
 return {id:spec.id}
}
export function change(p,cmd,random){
 const {type,id}=cmd
 switch(type){
   case 'merge':throw Error('offline')
   case 'cover':
    if(!known(p,id))throw Error('unit')
    return changeBinding(p,id,cmd.index)
   case 'team':p.team=validateTeam(p,cmd.ids);return {}
   case 'preset':{
     if(![0,1,2].includes(id))throw Error('unit')
     p.sets[id]=validateTeam(p,cmd.ids);return {}
   }
   case 'defense':{
    if(!['rush','counter','hold'].includes(cmd.style))throw Error('unit')
    p.defense=validateTeam(p,cmd.ids);p.style=cmd.style
    return {}
   }
   case 'withdraw':p.defense=[];return {}
   case 'helper':
    if(id!==''&&!p.friends.includes(id))throw Error('friend')
    p.helper=id;return {}
   case 'unfriend':
    p.friends=p.friends.filter(x=>x!==id);if(p.helper===id)p.helper=''
    return {}
   case 'claim':return awardTasks(p,id)
   case 'upgrade':{
    const {kind,amount=1}=cmd
    if(!known(p,id)||!['rank','gear','level','evolve'].includes(kind)||![1,5,10].includes(amount))throw Error('unit')
    const u=p.units[id];let done=0
    for(let i=0;i<amount;i++){
      try{improve(p,u,kind);done++}catch(e){if(!i)throw e;break}
    }
    count(p,({level:'levels',rank:'ranks',gear:'gear',evolve:'evolved'})[kind],done)
    return {done}
   }
   case 'equip':{
    if(!known(p,id)||!GEAR.includes(cmd.gearType))throw Error('unit')
    p.units[id].gearType=cmd.gearType
    return {}
   }
   case 'exchange':{
    if(typeof id!=='string'||!Object.hasOwn(EXCHANGES,id))throw Error('input')
    const {lots=1}=cmd
    if(![1,5,10].includes(lots))throw Error('input')
    const [amount,price]=EXCHANGES[id],coin=price*lots
    pay(p,{[id]:amount*lots});earn(p,{coin})
    return {grants:{coin}}
   }
   case 'hire':{
    if(!Number.isInteger(id)||!ROSTER[id]||known(p,id))throw Error('used')
    pay(p,{stamp:HIRE[ROSTER[id].rarity-1]})
    return recruit(p,id)
   }
   case 'pull':{
    if(!random||![1,5,10].includes(cmd.n))throw Error('offline')
    pay(p,{stamp:SUMMON_COST*cmd.n})
    const rolls=[]
    for(let i=0;i<cmd.n;i++){
      const pick=draw(ROSTER,p.pity,random)
      p.pity=pick.rarity===4?0:p.pity+1
      rolls.push(recruit(p,pick.id))
    }
    count(p,'summons',cmd.n)
    return {rolls}
   }
   default:throw Error('input')
 }
}
export function publicCard(p,id){
 const defense=p.defense.length===5?lineup(p,p.defense):[]
 return {id,test:!!p.demo,stars:p.totalStars,raid:Array.from({length:18},(_,i)=>p.raid?.[i]||0),crew:Object.keys(p.units).length,stage:p.unlocked[0],floor:p.floor,hero:fromBook(p,p.team[0]),defense,style:p.style,season:p.season,rating:p.seasonMatches?p.rating:null,wins:p.seasonWins,matches:p.seasonMatches}
}
export const seedFor=(n,i,t)=>((Math.imul(n+3,73856093)^Math.imul(i+101,19349663)^Math.imul(t+3,83492791))>>>0)&0x7fffffff
export function configFor(p,req,cal,helper=null){
 const stage=routeFor(req,p,cal)
 if(stage.mode==='arena')throw Error('locked')
 if(req.seq!==p.seq)throw Error('conflict')
 if(helper&&stage.mode!=='campaign')throw Error('friend')
 const team=lineup(p,validateTeam(p,req.ids))
 return {stage,team,seed:stage.directorSeed??seedFor(p.seq,stage.id,stage.tier),practice:stage.mode==='campaign'&&req.practice===true,helper}
}
export function settle(p,g,res=result(g)){
 if(g.outcome==='playing')throw Error('input')
 const {id,tier,mode,variant}=g.stage,key=id+180*tier
 const success=res.outcome==='win',hp=Math.max(0,res.hp),record={id,tier,mode,variant,won:success,stars:res.stars,time:res.ticks,score:res.score,digest:res.digest}
 p.seq++
 count(p,'tries')
 p.history=[record,...p.history].slice(0,18)
 if(mode==='arena')count(p,'ranked')
 if(!success)return {grants:{},record}
 count(p,'wins');count(p,'kills',res.kills);count(p,'sent',res.delivered);count(p,'perfect',res.perfect)
 if(res.stars===3)count(p,'three')
 if(g.usedHelper)count(p,'borrow')
 const story=mode==='campaign',best=story?(p.stars[key]||0):0
 const first=story&&best===0
 const firstMode=!story&&mode!=='arena'&&!p.daily['finished'+mode]
 const grants=reward({id,tier,mode,best,first,firstMode,stars:res.stars})
 let direct=null
 if(story){
   if(first){
     p.unlocked[tier]=Math.max(p.unlocked[tier],Math.min(id+1,179))
     count(p,'clear')
     const unlock=tier===0?recruitment(id):null
     if(unlock!==null)direct=recruit(p,unlock)
   }
   p.last=Math.min(179,id+1)
   p.stars[key]=Math.max(best,res.stars)
   p.totalStars+=p.stars[key]-best
   p.best[key]=Math.min(p.best[key]||99999,res.ticks)
 }else{
   count(p,'modes')
   p.daily['finished'+mode]=1
   if(mode==='tower')p.floor++
   if(mode==='raid'){count(p,'raids');p.raid[variant]=Math.max(p.raid[variant]||0,res.score)}
   if(['daily','weekly','event'].includes(mode))p.eventBest[mode]={variant,score:Math.max(p.eventBest[mode]?.variant===variant?p.eventBest[mode].score:0,res.score)}
 }
 p.days=[...new Set([p.day,...p.days])].slice(0,60)
 earn(p,grants)
 const seal=awardSeal(p,g)
 return {record,grants,direct,first,firstMode,...(seal?{seal}:{})}
}
export function recheck(p,cmd,cal,helper=null){
 const config=configFor(p,cmd.req,cal,helper)
 const g=replay(config,cmd.inputs)
 const res=result(g)
 if(res.digest!==cmd.digest)throw Error('conflict')
 return {config,g,res}
}

