import {direct,directorSeed} from './director.js'
import {resolveUnit} from './roster.js'

// KUB chooses the island. Solana + KUB choose waves. A verified public transfer
// summons one rescue courier. There is no currency, profile or PvP reward here.
export const EXPRESS_VERSION=1
export const passId=x=>typeof x==='string'&&/^[A-Z2-9]{18}$/.test(x)
export const relayAddress=x=>typeof x==='string'&&/^0x[0-9a-fA-F]{40}$/.test(x)
export const relayMessage=(digest,kind,address)=>[
 'POSTWING • Twin Sky Express', 'postwing.vercel.app', 'KUB Mainnet (96) + Solana Mainnet',
 'Add a public '+(kind==='sol'?'Solana signature':'USDT holder seal')+' to this flight.',
 'No transfer, approval or wallet access.', address, digest
].join('\n')
// Campaign live tuning must never invalidate a ticket already in circulation.
const expressCourier=id=>resolveUnit(id,{level:6,gear:1},null,{})
export function relayConfig({kub,sol,usdt},leg=0){
 if(![0,1].includes(leg))throw Error('input')
 const team=[0,1,2,3,16].map(expressCourier)
 const id=(directorSeed('daily',kub.seed&0x7fffffff)+leg*75)%180
 const variant=(sol.seed^(leg?0x36c7abe1:0))&0x7fffffff
 let route
 for(let i=0;i<8;i++){
  route=direct('daily',(variant+i)&0x7fffffff,team,0,{id,target:leg?7:5})
  if(route.certified)break
 }
 // No player-selected modifier. Both parties compute the same certified course.
 if(!route.certified)throw Error('locked')
 const tx=usdt?.transfer
 const guest=tx?[4,5,6,7,8,9,10,11][parseInt(tx.tx.slice(-2),16)%8]:null
 const helper=guest===null?null:expressCourier(guest)
 return {stage:route,team,helper,seed:route.directorSeed}
}
