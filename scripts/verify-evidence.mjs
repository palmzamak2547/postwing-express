// Node 24. Only bundled public fixtures are accepted. --live adds read-only KUB checks.
import {readFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'

const args=process.argv.slice(2)
const live=args.length===1&&args[0]==='--live'
const report={ok:false,mode:live?'live':'offline',rpc:'not-read',checks:[]}
const file=path=>readFileSync(new URL('../'+path,import.meta.url))
const expect=value=>{if(!value)throw Error('invalid')}
const confirmed=r=>{
 if(!r.confirmed)throw Error(r.status==='pending'?'pending':r.status==='offline'?'mobile':'invalid')
}

// Never print raw exceptions, RPC responses, signatures, or command-line arguments.
async function check(name,source,run){
 const row={name,...source}
 if(source.source==='rpc'&&!live)return {...row,status:'skipped',reason:'offline-mode'}
 try{return {...row,...await run(),status:'verified'}}
 catch(e){
  const status=e?.message==='mobile'?'unavailable':e?.message==='pending'?'pending':'invalid'
  return {...row,status}
 }
}

async function verify(){
 const [
  {checkExpress},{eventScore},{simulateRelay},{relayConfig},{rehearsal},{flightPlan},{HZ},{finishTime}
 ]=await Promise.all([
  import('./check-express.mjs'),import('../public/event-score.js'),import('../server/express.js'),
  import('../public/js/express-core.js'),import('../public/js/express-archive.js'),
  import('../public/js/director.js'),import('../public/js/battle.js'),import('../public/pitch-race.js')
 ])
 const original='docs/evidence/express-2026-12-15.json'
 const witnessed='docs/evidence/express-sol-2026-12-15.json'
 const ticket=JSON.parse(file(original)),witness=JSON.parse(file(witnessed))
 const {record,seal}=ticket
 const kub={network:'KUB Mainnet',chainId:96}
 const team=flightPlan(relayConfig(rehearsal,0))
 function timing(run){
  const {ticks,score,delivered,outcome}=run.result
  expect(HZ===30&&outcome==='win'&&delivered===5)
  return {ticks,hz:HZ,seconds:Number((ticks/HZ).toFixed(2)),score,delivered}
 }
 report.checks.push(...await Promise.all([
  check('signed-flight',{source:'fixture',file:original,...kub},async()=>{
   const r=await checkExpress(ticket)
   expect(r.exit===0&&r.guided&&r.id===eventScore.id&&r.digest===eventScore.digest&&!r.witnesses.length)
   return {id:r.id,digest:r.digest,blockNumber:r.kubBlock,solanaSlot:r.solanaSlot,replay:r.replay}
  }),
  check('solana-witness',{source:'fixture',file:witnessed,network:'Solana mainnet-beta'},async()=>{
   const r=await checkExpress(witness)
   const mark=witness.record.marks?.sol
   expect(r.exit===0&&isDeepStrictEqual(r.witnesses,['sol'])&&mark.parent===eventScore.id&&
    mark.digest===eventScore.digest&&isDeepStrictEqual(witness.record.replay,record.replay))
   return {id:r.id,parent:mark.parent,slot:r.solanaSlot,replay:r.replay,signature:'off-chain'}
  }),
  check('team-plan',{source:'replay'},()=>{
   const run=simulateRelay(rehearsal,0,team)
   expect(isDeepStrictEqual(run,record.replay)&&run.result.ticks===532&&run.result.score===eventScore.score)
   return timing(run)
  }),
  ...[[4,578],[7,500]].map(([second,ticks])=>check('gust-'+second,{source:'simulation'},()=>{
   const inputs=team.map(([tick,action])=>[action===8?second*HZ:tick,action]).sort((a,b)=>a[0]-b[0])
   const simulated=timing(simulateRelay(rehearsal,0,inputs))
   expect(simulated.ticks===ticks&&simulated.seconds.toFixed(2)===finishTime(second))
   return {gustSecond:second,...simulated}
  }))
 ]))

 const [{plan,read},{verifyMobileTx},{familyPlan,verifyFamilyTx},{stampQuery},{familyArtifact},viem]=
  await Promise.all([import('../server/mobile-plan.js'),import('../server/express-book.js'),
   import('../server/family-contract.js'),import('../server/stamp-api.js'),
   import('../server/family-artifact.js'),import('viem')])
 const creation='0x65191936b711a6da38fa3310e6fd798d8cdbd0e224cd3504eacae4307323c4f1'
 const mint='0xbb85ecfa94ae1f70c89fbe6837c8ad3ef64ba61b74cb29d5fdb02d97a9511875'
 const id='0x3be53353d1494d59a5b0bb833b8c3969aef38393bd76a55d22052d644ccab243'
 const {address,data,runtimeHash}=familyPlan
 const tx=(address,txHash)=>({source:'rpc',...kub,address,txHash})
 if(live)report.rpc='read-only'
 report.checks.push(...await Promise.all([
  check('expressbook-score',tx(plan.address,eventScore.txHash),async()=>{
   const r=await verifyMobileTx({record,seal,kind:'register',plan,txHash:eventScore.txHash})
   confirmed(r)
   expect(r.address===eventScore.address&&r.blockNumber===eventScore.blockNumber&&
    r.score===eventScore.score&&r.digest===eventScore.digest)
   return {blockNumber:r.blockNumber,score:r.score,digest:r.digest}
  }),
  check('familybook-creation',tx(address,creation),async()=>{
   // Public RPCs prune old state. Authenticate the canonical deployment payload
   // and current bytecode without claiming to prove the first block with code.
   const block=viem.toHex(37893487)
   const [header,code,deploy,receipt]=await read(['eth_getBlockByNumber',[block,false]],
    ['eth_getCode',[address,'latest']],['eth_getTransactionByHash',[creation]],['eth_getTransactionReceipt',[creation]])
   expect(header.number===block&&header.hash===receipt.blockHash&&header.hash===deploy.blockHash&&
    header.transactions[Number(receipt.transactionIndex)]===creation&&deploy.transactionIndex===receipt.transactionIndex&&
    deploy.hash===creation&&receipt.transactionHash===creation&&receipt.status==='0x1'&&deploy.blockNumber===block&&
    receipt.blockNumber===block&&deploy.input.includes(data.slice(2))&&viem.keccak256(code)===runtimeHash)
   return {blockNumber:Number(block),currentRuntimeHash:runtimeHash}
  }),
  check('familybook-mint',tx(address,mint),async()=>{
   const {stamp}=await stampQuery({action:'view',id})
   const {left,right,recipe,variant,share,discoverer,recipient}=stamp
   const fields={left,right,child:id,recipe,variant,share,discoverer,recipient}
   const r=await verifyFamilyTx({fields,txHash:mint})
   confirmed(r)
   expect(r.blockNumber===37893494&&r.child===id&&variant===1&&share===48)
   const {abi}=familyArtifact
   const input=viem.encodeFunctionData({abi,functionName:'tokenURI',args:[BigInt(id)]})
   const [result]=await read(['eth_call',[{to:address,data:input},viem.toHex(stamp.block)]])
   const uri=viem.decodeFunctionResult({abi,functionName:'tokenURI',data:result})
   expect(uri.startsWith('data:application/json;base64,'))
   const {image}=JSON.parse(Buffer.from(uri.split(',')[1],'base64'))
   expect(image===stamp.image&&image==='data:image/svg+xml;base64,'+file('public/art/first-stamp.svg').toString('base64'))
   return {blockNumber:r.blockNumber,tokenId:id,variant,share,imageMatches:true}
  })
 ]))
}

if(args.length&&!live){
 report.error='usage: node scripts/verify-evidence.mjs [--live]'
 process.exitCode=2
}else{
 try{
  await verify()
  const failed=report.checks.filter(c=>c.status!=='verified'&&!(c.status==='skipped'&&!live))
  report.ok=!failed.length
  if(!report.ok)process.exitCode=failed.some(c=>c.status==='invalid')?1:3
 }catch{
  report.error='unable-to-load-dependencies-or-fixtures'
  process.exitCode=1
 }
}
console.log(JSON.stringify(report))
