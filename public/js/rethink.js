// Local counterfactual replay. This module has no access to a profile, network
// or rewards. The caller passes only the flight record and resolved owned units.
import {createBattle,act,step,result,replay,HZ} from './battle.js'

function formations(config,bench){
  const {stage:s,team}=config
  const choices=[]
  const roleCount=kind=>team.filter(u=>u.role===kind).length
  // Only one seat may change, or two occupied seats may trade places.
  for(let slot=1;slot<team.length;slot++){
    const proposed=[...team]
    ;[proposed[0],proposed[slot]]=[proposed[slot],proposed[0]]
    choices.push({team:proposed,swap:[slot,0]})
  }
  const focus=[...new Set([...(s.counters||[]),'guard','medic','ace','area','trick','runner'])]
  const steady=u=>u.level*4+u.rank*3+u.gear*2+(u.evolved?32:0)
  const reserves=bench.filter(u=>!team.some(a=>a.id===u.id)).sort((a,b)=>steady(b)-steady(a))
  const priority=k=>(roleCount(k)===0?20:0)+(s.counters?.includes(k)?12:0)
  const order=focus.sort((a,b)=>priority(b)-priority(a))
  for(const role of order){
    const player=reserves.find(u=>u.role===role)
    if(!player)continue
    const cost=(u,i)=>(roleCount(u.role)>1?-18:0)+(u.role===role?-10:priority(u.role))+
      (u.role==='guard'||u.role==='medic'?10:0)+(i===0?6:0)+steady(u)/32
    const slot=team.map((u,i)=>[cost(u,i),i]).sort(([a],[b])=>a-b)[0][1]
    const proposed=team.map((u,i)=>i===slot?player:u)
    choices.push({team:proposed,replace:slot})
  }
  return choices
}

// Keep the human's deployments, boosts, helper call and auto toggles at their
// original ticks. When a team cannot afford that exact log, discard that trial.
// The second policy replaces ONLY active skills with reactions on green.
function play(config,inputs,timeIt){
  const g=createBattle(config),greens=[]
  g.silent=true
  let index=0
  while(g.outcome==='playing'&&g.tick<g.stage.limit*HZ){
    while(index<inputs.length&&inputs[index][0]===g.tick){
      const code=inputs[index++][1]
      if(timeIt&&code>=7&&code<=10)continue
      if(!act(g,code))return null
    }
    const w=g.warning
    if(timeIt&&w&&!w.perfect&&g.tick>=w.perfectTick+5){
      if(act(g,w.counter))greens.push([g.tick,w.counter,w.perfectTick,w.endTick])
      else if(w.counter!==7&&act(g,7))greens.push([g.tick,7,w.perfectTick,w.endTick])
    }
    step(g)
  }
  if(g.outcome==='playing')return null
  return {result:result(g),inputs:g.inputs,stamps:g.stamps,greens}
}

// Keep the stage demonstration honest even when a new balance table or
// a different seed changes the winner. Never substitute a better team.
export function compareTiming(config,inputs){
 const g=replay(config,inputs),res=result(g)
 const trial=play(config,inputs,true)
 if(!trial||result(replay(config,trial.inputs)).digest!==trial.result.digest)throw Error('prediction')
 return {g,res,best:{...trial,config,timeIt:true}}
}

function rank(after,before){
  const a=after.result,b=before.result
  if(a.outcome==='win')return 1000000+a.stars*10000+a.hp-a.ticks/100
  const mail=a.delivered-b.delivered,marks=after.stamps-before.stamps,time=(a.ticks-b.ticks)/HZ
  // An extra parry alone cannot justify telling the player the run improved.
  if(mail<0||marks<0||time< -1||(!mail&&!marks&&time<3))return 0
  return mail*10000+marks*1000+Math.max(0,time)+Math.min(1,a.held/Math.max(1,a.ticks))
}

export function reviewFlight({config,inputs,digest,bench=[]}){
  if(!config||config.stage.mode==='arena'||config.defense||!Array.isArray(bench)||bench.length>128)throw Error('ineligible')
  const g=replay(config,inputs),r=result(g)
  if(r.digest!==digest||r.outcome!=='loss')throw Error('unverified')
  const before={result:r,stamps:g.stamps}
  const teams=formations(config,bench)
  let count=0,best=null,score=0
  const trial=(change,timeIt)=>{
    const next=change?{...config,team:change.team}:config
    const after=play(next,inputs,timeIt)
    if(!after)return
    count++
    if(after.result.digest===digest)return
    const value=rank(after,before)
    if(value<=score)return
    score=value
    best={...after,config:next,timeIt,swap:change?.swap,replace:change?.replace}
  }
  const timing=g.stats.missed>0||g.nextStamp||g.stats.warningHits>0
  if(timing)trial(null,true)
  // Prefer a single teachable change over a combined intervention.
  if(best?.result.outcome!=='win'){
    for(const row of teams)trial(row,false)
    if(timing&&best?.result.outcome!=='win')for(const row of teams)trial(row,true)
  }
  if(best){
    const checked=result(replay(best.config,best.inputs))
    if(checked.digest!==best.result.digest)throw Error('prediction')
  }
  return {count,best}
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  self.onmessage=({data})=>{
    try{self.postMessage(reviewFlight(data))}catch{self.postMessage({error:true})}
  }
}
