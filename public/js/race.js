// A signed run is a playable challenge. No profile, wallet or settlement path
// is used here. In particular a borrowed courier can never enter a saved team.
import {HZ,replay,result,createBattle} from './battle.js'
import {lineup,resolveUnit} from './roster.js'
import {newProfile} from './progress.js'
import {stage} from './stages.js'
import {assemble} from './forge.js'

export function testFlight(unit,seed) {
 const {id,evolved}=unit
 const base=typeof id==='string'?{...assemble(unit,id),name:unit.name}:null
 const captain=resolveUnit(id,{level:evolved?20:1,evolved:!!evolved},base)
 const team=lineup(newProfile()).filter(u=>u.id!==id)
 if(team.length===5){
  const slot=team.findIndex(u=>u.role===captain.role)
  team.splice(slot<0?4:slot,1)
 }
 return {team:[captain,...team],stage:stage(0),seed}
}
export function trial(data) {
 const {card,v,payload}=data
 const config=card.kind==='mint'?testFlight(card.units[0],v.anchor?.seed??parseInt(card.pid.slice(0,8),16)):payload.config
 const g=card.kind==='mint'?createBattle(config):replay(config,payload.inputs)
 const original=card.kind==='mint'?null:JSON.parse(JSON.stringify(result(g)))
 const splits=[]
 for(const e of g.mailLog)for(let i=0;i<e.count&&splits.length<g.target;i++)splits.push(e.tick)
 return {config,original,splits,kind:card.kind,pid:card.pid}
}
export function compare(challenge,g) {
 const {original:o,kind}=challenge
 const success=g.outcome==='win'
 const used=kind==='usage'?g.usedHelper:kind!=='mint'||!!g.total[0]
 const lead=o?.outcome==='win'?o.ticks-g.tick:null
 const goal=used&&success&&(lead===null||lead>0)
 return {used,lead,goal,success}
}
export const seconds=ticks=>(ticks/HZ).toFixed(2)

