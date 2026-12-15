// Reconstruct one counter from the same successful prefix as a coach trial.
// Each attempt has a fresh engine state. It can never continue into a match.
import {HZ,createBattle,act,step} from './battle.js'

export function makeBeat(best,index){
 const pair=best?.timeIt&&best.greens?.[index]
 if(!pair||!Number.isInteger(index)||best.config.defense)throw Error('input')
 const [tick,code,green=tick-5,until=green+24]=pair,at=best.inputs.findIndex(([n,k])=>n===tick&&k===code)
 if(at<0||code<7||code>10)throw Error('proof')
 const pre=best.inputs.slice(0,at)
 const start=Math.max(0,tick-3*HZ)
 const g=createBattle(best.config)
 let cursor=0,end=null,answer=null
 function feed(){
   while(cursor<pre.length&&pre[cursor][0]===g.tick){
    if(!act(g,pre[cursor++][1]))throw Error('proof')
   }
 }
 g.silent=true
 while(g.tick<start){feed();step(g);if(g.outcome!=='playing')throw Error('proof')}
 g.silent=false
 feed()
 const state={
  g,tick,code,index,green,until,len:best.greens.length,
  get outcome(){return answer},
  get finished(){return end!==null&&g.tick>=end||g.outcome!=='playing'},
  get target(){return !answer&&g.warning?.perfectTick===green},
  press(k){
    if(k!==code||answer||g.outcome!=='playing')return false
    const delta=g.tick-green
    if(delta>=0&&g.wait[code]>0)return false
    if(delta<0){
      // Do not spend the skill or award a relaxed-mode stamp on a mistimed
      // tap. Stop this exercise, then replay a clean prefix on retry.
      answer={kind:'early',delta}
    }else{
      const p=g.stats.perfect
      const ok=state.target&&act(g,k)&&g.stats.perfect>p
      answer={kind:ok?'hit':'late',delta}
    }
    end=g.tick+(answer.kind==='hit'?24:8)
    return true
  },
  advance(){
    step(g)
    if(!answer){
      if(g.tick<=tick)feed()
      if(g.outcome!=='playing'||g.tick>=until||g.tick>=tick&&!state.target){
        answer={kind:'miss',delta:null}
        end=g.tick+10
      }
    }
  }
 }
 return state
}

