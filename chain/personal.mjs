// Bounded, read-only verification of a specific signed POSTWING receipt.
// The caller cannot select an RPC, target, calldata, state override or ABI.
import {encodeDeployData,encodeFunctionData,getContractAddress,keccak256,toHex} from 'viem'
import {CHAIN_ID,DEPLOYER,SIGNER,TARGET,HASH,ZERO} from './protocol.js'
import {readProof,stamp,mintEvents,decodeSimulation,executePlan,guard,eq,toNumber,event,hash} from './simulate-kub.mjs'

const method='eth_simulateV1'
export function personalPlan(artifact,record,origins=[]){
 const {abi,bytecode}=artifact
 guard(Array.isArray(abi)&&bytecode.length<99000&&keccak256(bytecode)===artifact.initHash&&
   HASH.test(artifact.maskedRuntimeHash)&&getContractAddress({from:DEPLOYER,nonce:0n})===TARGET,'artifact')
 const kind=record.voucher?.kind||record.kind
 guard(['mint','result','usage'].includes(kind)&&Array.isArray(origins)&&origins.length<=6,'kind')
 const v=readProof(record,kind),m=v.typedData.message
 const byToken=new Map()
 for(const file of origins){
   const source=readProof(file,'mint')
   guard(!byToken.has(source.tokenId),'duplicate')
   byToken.set(source.tokenId,source)
 }
 const tokens=Array.from(new Set(m.uses||[]))
 guard(tokens.length===origins.length&&tokens.every(id=>byToken.has(id)),'tokens')
 if(kind==='usage')guard(origins.length===1&&byToken.get(m.uses[0]).typedData.message.player!==m.player,'self')
 const called={mint:'mint',result:'record',usage:'credit'}[kind]
 const anchor=v.anchor
 const creation=encodeDeployData({abi,bytecode,args:[SIGNER]})
 const calls=[],steps=[]
 function add(id,fn,args=[],error=null){
   const data=fn?encodeFunctionData({abi,functionName:fn,args}):creation
   calls.push({from:DEPLOYER,...(fn?{to:TARGET}:{}),gas:toHex(fn?fn==='tokenURI'?1600000:900000:3800000),data})
   steps.push({id,fn,error,to:TARGET})
 }
 add('create',null)
 add('domain','eip712Domain')
 add('signer','signer')
 for(const [i,token] of tokens.entries()){
   const src=byToken.get(token)
   add('source.'+i,'mint',[src.typedData.message,src.signature])
 }
 add('badNonce',called,[{...m,nonce:ZERO},v.signature],'InvalidClaim')
 add('receipt',called,[m,v.signature])
 add('repeat',called,[m,v.signature],'AlreadyStamped')
 add('stamped','stamped',[m.nonce])
 add('supply','supply')
 if(kind==='result'){
   add('score','standings',[m.season,m.player])
   add('rank','rankPage',[m.season,m.player,0n])
 }
 const mints=kind==='mint'?[v]:tokens.map(token=>byToken.get(token))
 for(const [i,src] of mints.entries()){
   add('owner.'+i,'ownerOf',[BigInt(src.tokenId)])
   add('courier.'+i,'couriers',[src.tokenId])
   add('credits.'+i,'creatorCredits',[src.typedData.message.player])
   if(kind!=='mint')add('used.'+i,'credited',[m.matchId,src.tokenId])
   if(!i)add('token','tokenURI',[BigInt(src.tokenId)])
 }
 const request={jsonrpc:'2.0',id:1,method,params:[{blockStateCalls:[{calls}],validation:false,traceTransfers:false,returnFullTransactions:false},'latest']}
 return {request,steps,artifact,anchor,v,mints,creationHash:keccak256(creation)}
}
function metadata(uri,src,uses){
 const prefix='data:application/json;base64,'
 guard(typeof uri==='string'&&uri.startsWith(prefix)&&uri.length<20000,'uri')
 const token=JSON.parse(Buffer.from(uri.slice(prefix.length),'base64').toString('utf8'))
 const msg=src.typedData.message,form=msg.form===1?'Evolved':'First flight'
 guard(token.name==='POSTWING 0x'+src.tokenId.slice(-8)&&eq(token.creator,msg.recipient)&&
   eq(token.spec,msg.spec)&&token.attributes?.[0]?.value===form&&token.attributes?.[1]?.value===uses,'metadata')
 guard(/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(token.image)&&token.image.length<8000,'image')
 // The SVG comes only from the runtime-checked contract, displayed as an image.
 const svg=Buffer.from(token.image.split(',')[1],'base64').toString('utf8')
 guard(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')&&svg.endsWith('</svg>')&&
  !/<(script|foreignObject|style|a|image)\b|on\w+=|href=|url\(/i.test(svg)&&svg.includes(form+' / '+uses+' relays'),'svg')
 return {name:token.name,image:token.image,form:msg.form,uses}
}
export function inspectPersonal(plan,raw){
 const {v,mints,anchor}=plan,m=v.typedData.message
 const {block,simulatedBlock,values,checks,runtimeHashes,logs}=decodeSimulation(plan,raw)
 const [,name,version,chain,address]=values.domain
 guard(name==='POSTWING'&&version==='1'&&toNumber(chain)===CHAIN_ID&&eq(address,TARGET)&&eq(values.signer,SIGNER),'domain')
 guard(toNumber(values.stamped)===simulatedBlock&&toNumber(values.supply)===mints.length,'state')
 stamp(logs.receipt,v)
 const expected=new Map()
 for(const source of mints){
   const creator=source.typedData.message.player
   if(v.kind!=='mint'&&creator!==m.player)expected.set(creator,(expected.get(creator)||0)+1)
 }
 const loanEvents=logs.receipt.filter(x=>x.eventName==='OutOnLoan').map(x=>x.args)
 let credits=0,preview=null,standing=null
 for(const [i,source] of mints.entries()){
   const msg=source.typedData.message
   mintEvents(v.kind==='mint'?logs.receipt:logs['source.'+i],source)
   const [creator,spec,owner,uses,form]=values['courier.'+i]
   guard(creator===msg.player&&spec===msg.spec&&eq(owner,msg.recipient)&&eq(values['owner.'+i],owner)&&form===msg.form,'owner')
   const credited=v.kind!=='mint'&&creator!==m.player
   guard(uses===Number(credited)&&toNumber(values['credits.'+i])===(expected.get(creator)||0),'uses')
   if(v.kind!=='mint')guard(values['used.'+i]===credited,'credited')
   if(credited){
     guard(loanEvents.some(e=>e.matchId===m.matchId&&e.player===m.player&&e.creator===creator&&e.token===source.tokenId),'credit')
     ++credits
   }
   if(!i)preview=metadata(values.token,source,uses)
 }
 guard(credits===loanEvents.length,'extra-events')
 if(v.kind==='result'){
   const row=event(logs.receipt,'Rated')
   const [time,score,wins,losses,last]=values.score,[ahead,next,total]=values.rank
   guard(row.player===m.player&&row.season===m.season&&row.matchId===m.matchId&&row.replay===m.replay&&
     row.score===m.score&&row.won===m.won&&toNumber(row.time)===m.time&&toNumber(time)===m.time&&score===m.score&&
     wins===Number(m.won)&&losses===Number(!m.won)&&last===m.matchId&&ahead===0n&&next===1n&&total===1n,'standing')
   standing={score,wins,losses}
 }
 return {simulated:true,broadcast:false,method,chainId:CHAIN_ID,kind:v.kind,digest:v.digest,
   parentBlock:simulatedBlock-1,parentHash:block.parentHash,simulatedBlock,anchorBlock:anchor.number,
   signed:true,repeatRejected:true,nonceRejected:true,supply:mints.length,credits,preview,standing,
   calls:checks.length,reverted:2,checks,runtimeHashes,requestHash:hash(plan.request),creationHash:plan.creationHash}
}
export function runPersonal(artifact,record,origins,options){
 return executePlan(personalPlan(artifact,record,origins),inspectPersonal,options)
}

