// The KUB Wallet smart account can call a contract but cannot send a bare
// creation transaction. Use the same permissionless CREATE2 address for the team.
import {concatHex, encodeFunctionData, getAddress, getContractAddress, keccak256, toHex,
 toEventSelector, decodeFunctionResult, zeroAddress} from 'viem'
import {bookArtifact as book} from './express-book-artifact.js'
import {bookRegister,verifyMobileTx} from './express-book.js'

const factory=getAddress('0x4e59b44847b379578588920cA78FbF26c0B4956C')
const salt=keccak256(toHex('POSTWING/ExpressBook/v1/KUB/96/CosQueue/44'))
const address=getContractAddress({opcode:'CREATE2',from:factory,salt,bytecodeHash:book.initHash})
const factoryCode='0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffe03601600081602082378035828234f58015156039578182fd5b8082525050506014600cf3'
const genesis='0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'
const registered=toEventSelector(book.abi.find(x=>x.name==='Registered'))
export const plan=Object.freeze({factory,factoryCode,address,data:concatHex([salt,book.data])})
const ok=x=>{if(!x)throw Error('mobile')}
const amount=x=>{ok(typeof x==='string'&&/^0x[0-9a-f]{1,64}$/.test(x));return BigInt(x)}
const endpoints=['https://rpc.kubchain.io','https://rpc.bitkubchain.io']
export async function read(...items){
 const batch=[['eth_chainId'],['eth_getBlockByNumber',['0x0',false]],...items]
 const body=JSON.stringify(batch.map(([method,params=[]],id)=>({jsonrpc:'2.0',method,params,id})))
 let result
 for(const rpc of endpoints){
  try{
   const reply=await fetch(rpc,{method:'POST',headers:{'content-type':'application/json'},redirect:'error',signal:AbortSignal.timeout(3800),body})
   if(!reply.ok)continue
   const values=await reply.json()
   if(!Array.isArray(values)||values.length!==batch.length)continue
   result=batch.map((_,i)=>values.find(x=>x?.id===i))
   break
  }catch{}
 }
 ok(result?.every(x=>x?.jsonrpc==='2.0'&&!x.error&&Object.hasOwn(x,'result')))
 const [chain,first,...rest]=result.map(x=>x.result)
 ok(chain==='0x60'&&first?.number==='0x0'&&first.hash===genesis)
 return rest
}
export async function mobilePlan({record,seal},from){
 const call=await bookRegister(record,seal)
 const flight={id:record.id,score:call.score,digest:call.digest,block:record.kub.number}
 return prepareMobile(plan,book.runtimeHash,flight,call.data,from,async()=>{
  const data=encodeFunctionData({abi:book.abi,functionName:'entries',args:[seal.digest]})
  const [output]=await read(['eth_call',[{to:address,data},'latest']])
  const [who,score]=decodeFunctionResult({abi:book.abi,functionName:'entries',data:output})
  if(who===zeroAddress)return null
  ok(score===call.score)
  return {submitter:who}
 })
}

// Both books pin the same KUB factory and genesis. Only server modules choose
// the target, runtime and calldata. A browser can supply its own balance address.
export async function prepareMobile(target,runtimeHash,flight,registration,from,lookup,deployCap=1000000){
 const {address}=target
 const sender=from?getAddress(from):null
 ok(sender!==zeroAddress)
 const [proxy,code,priceHex,headHex,balance]=await read(
  ['eth_getCode',[factory,'latest']],['eth_getCode',[address,'latest']],
  ['eth_gasPrice'],['eth_blockNumber'],...sender?[['eth_getBalance',[sender,'latest']]]:[])
 ok(proxy===factoryCode)
 const live=code!=='0x',price=amount(priceHex),head=amount(headHex)
 ok(head>2n&&price>0n&&(!live||keccak256(code)===runtimeHash))
 const info={address,factory,flight,head:Number(head),balance:sender?amount(balance).toString():null,price:price.toString()}
 if(live){
  const [[codeBefore],entry]=await Promise.all([read(['eth_getCode',[address,toHex(head-2n)]]),lookup()])
  if(codeBefore==='0x')return {...info,stage:'confirming'}
  ok(codeBefore===code)
  if(entry)return {...info,stage:'recorded',...entry}
 }
 // Only create a recipient-bound mint signature after a wallet has been chosen.
 if(live&&typeof registration==='function'&&!sender)return {...info,stage:'connect'}
 const stage=live?'register':'deploy'
 const data=!live?target.data:typeof registration==='function'?await registration(sender):registration
 const tx={to:live?address:factory,data,value:'0x0'}
 const probe={...tx,from:sender||'0x20234853898b0d33489d2F1b9a8B40985D4E897c'}
 // No private key, funding or broadcast. Simulate only the fixed method.
 const [output,estimate]=await read(['eth_call',[probe,'latest']],['eth_estimateGas',[probe]])
 ok(live?output==='0x':output===address.toLowerCase())
 const gas=amount(estimate)
 ok(gas>=21000n&&gas<(live?400000n:BigInt(deployCap)))
 return {...info,stage,tx,gas:Number(gas),fee:(gas*price).toString()}
}

// If the OS suspended the browser at approval, recover the canonical tx from
// the contract's indexed event. A log is only a candidate until full verification.
export async function recoverMobile(ticket,info){
 const head=BigInt(info.head)
 const [logs]=await read(['eth_getLogs',[{address,topics:[registered,ticket.seal.digest],
   fromBlock:toHex(head>1500n?head-1500n:0n),toBlock:toHex(head)}]])
 if(!Array.isArray(logs)||logs.length!==1||logs[0].removed)return null
 return verifyMobileTx({...ticket,kind:'register',plan,txHash:logs[0].transactionHash})
}
