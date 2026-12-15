// Local pitch experiment only. No profile, API call, score submission or wallet.
import {HZ,replay,result} from './js/battle.js'
import {relayConfig} from './js/express-core.js'
import {rehearsal} from './js/express-archive.js'
import {flightPlan} from './js/director.js'

const config=relayConfig(rehearsal,0)
const original=flightPlan(config)
const baseline=result(replay(config,original))
const gust=8
export function finishTime(second){
 if(![4,7].includes(second)||baseline.ticks!==532||baseline.score!==2902||
    original.filter(([,action])=>action===gust).length!==1)throw Error('venue plan changed')
 const plan=original.map(([tick,action])=>[action===gust?second*HZ:tick,action]).sort((a,b)=>a[0]-b[0])
 const run=result(replay(config,plan))
 if(run.outcome!=='win'||run.delivered!==5)throw Error('incomplete run')
 return (run.ticks/HZ).toFixed(2)
}
