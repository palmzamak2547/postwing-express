// All changes on a networked profile run through this same table on the server.
export const MAX_LEVEL=60, MAX_RANK=10, MAX_GEAR=12, EVOLVE_LEVEL=20, PITY=15
export const SUMMON_COST=100, RATES=[.49,.34,.14,.03], HIRE=[180,360,680,1150]
export const STARTERS=[0,1,2,3,16,17]
export const GEAR=['bag','bell','boots']
export const START={coin:1200,stamp:300,plume:6,thread:4}
export const emptyUnit=()=>({level:1,rank:1,gear:0,gearType:'bag',evolved:false})
export function cost(u,kind){
  const {level:l,rank:r,gear:g}=u
  if(kind==='level' && l<MAX_LEVEL)return {coin:Math.round(50+10*l+.23*l*l)}
  if(kind==='rank' && r<MAX_RANK)return {coin:120+85*r,plume:r}
  if(kind==='gear' && g<MAX_GEAR)return {coin:125+76*g,thread:1+g}
  if(kind==='evolve' && !u.evolved && l>=EVOLVE_LEVEL)return {coin:1500,plume:25,thread:10}
  return null
}
export function canPay(p,c){return !!c&&Object.keys(c).every(k=>p[k]>=c[k])}
export function earn(p,c){for(const [k,v] of Object.entries(c)) p[k]=(p[k]||0)+v}
export function pay(p,c){if(!canPay(p,c))throw new Error('funds');for(const [k,v] of Object.entries(c))p[k]-=v}
export function improve(p,u,k){
  const bill=cost(u,k)
  if(!bill)throw new Error('limit')
  pay(p,bill)
  if(k==='evolve')u.evolved=true
  else u[k]++
}
// Preview the same partial batches the server accepts. Show one button per
// distinct, affordable outcome. A single unaffordable step explains its cost.
export function trainingQuotes(p,u,kind){
  if(!['level','rank','gear'].includes(kind))return []
  const wallet={coin:p.coin,plume:p.plume,thread:p.thread},probe={...u},total={},rows=[]
  let done=0
  for(const amount of kind==='level'?[1,5,10]:[1,5]){
    while(done<amount){
      const bill=cost(probe,kind)
      if(!bill||!canPay(wallet,bill)){
        if(!done&&bill)return [{amount:1,done:0,price:bill}]
        break
      }
      improve(wallet,probe,kind)
      earn(total,bill)
      done++
    }
    if(done>(rows.at(-1)?.done||0))rows.push({amount,done,price:{...total}})
    if(done<amount)break
  }
  return rows
}
export function draw(pool,pity,random){
  const r=random()
  const rarity=pity>=PITY-1||r>=.97?4:r>=.83?3:r>=.49?2:1
  const list=pool.filter(x=>x.rarity===rarity)
  return list[Math.floor(random()*list.length)]
}
export function duplicate(rarity){return {coin:100+rarity*100,stamp:8+rarity*4,plume:rarity,thread:rarity}}
export function reward({id,tier,mode,stars,best=0,first=false,firstMode=false}){
  // No idle time, streak or account power appears in the repeatable yield.
  const i=Math.min(11,Math.max(0,Math.floor(id/15)))
  const bonus=firstMode?1:0
  const medal=mode==='campaign'?Math.max(0,stars-best):0
  return {
    coin:140+9*i+35*tier+20*stars+Number(first)*120+bonus*150,
    stamp:3+tier+medal*4+Number(first)*4+bonus*15,
    plume:1+Number(id%3===1||mode==='raid')+Number(stars===3)+Number(first),
    thread:1+Number(id%3===2||mode==='tower')+tier+bonus
  }
}
export function recruitment(id){return (id+1)%9===0&&id<180?[...Array(72).keys()].filter(n=>!STARTERS.includes(n))[Math.floor(id/9)]??null:null}
export const EXCHANGES={stamp:[100,500],plume:[20,180],thread:[20,180]}
export const missionReward=(n)=>({coin:120+n*40,stamp:10+n*3})
export const featReward=(band)=>({coin:200+band*40,stamp:20+band*4,plume:2+band})
