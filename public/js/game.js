import {S,$,query,view,on,go,execute,save,local,sound} from './ui.js'
import {initNetwork,switchJudge} from './net.js'
import './shell.js'
import './harbor.js'
import './teams.js'
import './market-view.js'
import './duo.js'
import './notary.js'
import './express.js'
import {launch} from './travel.js'
import {cacheMessage} from './community.js'

let begun=false,warmed=false
// Keep a spectator on venue Wi-Fi light. A played route or explicit rehearsal
// opts into background downloads. The core is installed by the worker itself.
async function warmPack(){
 if(warmed||!navigator.onLine||navigator.connection?.saveData||!('serviceWorker'in navigator))return
 warmed=true
 try{await navigator.serviceWorker.ready;warmed=await cacheMessage('cache-all')}catch{warmed=false}
}
on('warmPack',warmPack)
export function init(){
 if(begun)return
 begun=true
 initNetwork()
 if('serviceWorker'in navigator&&location.protocol==='https:'){
   const run=()=>setTimeout(()=>{
    if(S.judge||S.leaveShow||query.get('stage')==='1'||S.p?.totals?.tries)void warmPack()
    else cacheMessage('cache-count')
   },2200)
   navigator.serviceWorker.ready.then(run).catch(()=>{})
 }
}
export async function enter(dest){
 init()
 // A link or QR can enter without a gesture. Let the first tap/key unlock
 // the audio bank instead of competing with the opening screen.
 if(navigator.userActivation?.hasBeenActive)sound.unlock()
 S.matchReturn=null;S.swap=null;S.filter='all'
 if(dest==='stage'){const {startShow}=await import('./show.js');startShow();return}
 if(dest==='judge'){void warmPack();switchJudge(true);go('home');return}
 if(S.judge)switchJudge(false)
 if(dest==='express'){go('express',new URLSearchParams(location.search).get('express'));return}
 if(dest==='lab'){go('lab');return}
 if(dest==='proof'){go('proof',query.get('proof'));return}
 if(dest==='friends'||dest==='daily'||dest==='forge'||dest==='merge'||dest==='profile'||dest==='market'){go(dest);return}
 if(dest==='start'&&!S.p.totals.tries){
  const id=S.p.team[0]
  launch('campaign',0,0,typeof id==='string'?'forge':'learn');return
 }
 go('home')
}
