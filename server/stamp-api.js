// Public, read-only KUB adapter. The wallet makes the actual transfer.
// No player session, private profile, approval or operator permission is used here.
import {encodeFunctionData,getAddress,isAddress,keccak256,padHex,toEventSelector,toHex,zeroAddress} from 'viem'
import {decodeFamilyEntry,familyPlan} from './family-contract.js'
import {familyArtifact} from './family-artifact.js'
import {stampPreview} from './stamp-preview.js'
import {read} from './mobile-plan.js'
import {reserve} from './store.js'

const {address,runtimeHash}=familyPlan
const {abi}=familyArtifact
const transfer=toEventSelector(abi.find(x=>x.name==='Transfer'))
const hash=x=>typeof x==='string'&&/^0x[0-9a-f]{64}$/i.test(x)&&BigInt(x)!==0n
const ok=(test,msg='input')=>{if(!test)throw Error(msg)}
const addr=v=>{
 ok(typeof v==='string'&&isAddress(v)&&getAddress(v)!==zeroAddress)
 return getAddress(v)
}
const quantity=x=>{ok(typeof x==='string'&&/^0x[0-9a-f]+$/i.test(x),'offline');return BigInt(x)}
const encode=(functionName,args)=>encodeFunctionData({abi,functionName,args})
const call=(name,args,block)=>['eth_call',[{to:address,data:encode(name,args)},block]]
const topics=(id,from,to)=>[transfer,padHex(from).toLowerCase(),padHex(to).toLowerCase(),id]
function entryOf(id,data){
 try{return decodeFamilyEntry(id,data)}catch{throw Error('proof')}
}

// Share only unfinished reads from the same transport. Every later view
// gets a fresh head. A result for one block can never serve another block.
const pending=new WeakMap()
function viewing(rpc,key,...requests){
 if(!pending.has(rpc))pending.set(rpc,new Map())
 const calls=pending.get(rpc)
 if(!calls.has(key))calls.set(key,Promise.resolve(rpc(...requests)).finally(()=>calls.delete(key)))
 return calls.get(key)
}
async function view(id,rpc){
 const [head]=await viewing(rpc,'head',['eth_blockNumber'])
 const height=quantity(head)
 if(height<3n)return null
 const block=toHex(height-2n)
 const [code,data]=await viewing(rpc,id+block,['eth_getCode',[address,block]],call('entries',[id],block))
 if(code==='0x')return null
 ok(keccak256(code)===runtimeHash,'proof')
 const entry=entryOf(id,data)
 if(!entry)return null
 // This exact runtime generates its SVG solely from the immutable entry.
 // tests/family-book.mjs checks byte parity with tokenURI for all five types.
 return {id,address,...entry,block:Number(block),image:stampPreview({...entry,child:id})}
}
async function quote(id,from,to,rpc){
 const [code,head,price,balance,record]=await rpc(['eth_getCode',[address,'latest']],['eth_blockNumber'],
  ['eth_gasPrice'],['eth_getBalance',[from,'latest']],call('entries',[id],'latest'))
 ok(keccak256(code)===runtimeHash,'proof')
 ok(entryOf(id,record)?.owner===from,'account')
 const tx={to:address,value:'0x0',data:encode('safeTransferFrom',[from,to,BigInt(id)])}
 const probe={...tx,from}
 const [output,estimate]=await rpc(['eth_call',[probe,'latest']],['eth_estimateGas',[probe]])
 const gas=quantity(estimate),unit=quantity(price)
 ok(output==='0x'&&gas>=21000n&&gas<400000n&&unit>0n,'proof')
 return {stage:'transfer',address,from,to,id,tx,head:Number(quantity(head)),gas:Number(gas),
  fee:String(gas*unit),price:String(unit),balance:String(quantity(balance))}
}
async function check(id,from,to,after,hashHint,rpc){
 const [latest]=await rpc(['eth_blockNumber'])
 const head=quantity(latest)
 if(head<=BigInt(after))return null
 const expected=topics(id,from,to)
 let txHash=hashHint
 if(!txHash){
  const start=BigInt(after)+1n
  const [logs]=await rpc(['eth_getLogs',[{address,topics:expected,
   fromBlock:toHex(head-start>1500n?head-1500n:start),toBlock:latest}]])
  const found=logs.filter(e=>!e.removed)
  if(found.length!==1)return null
  txHash=found[0].transactionHash
 }
 ok(hash(txHash))
 const [receipt]=await rpc(['eth_getTransactionReceipt',[txHash]])
 if(!receipt)return null
 ok(receipt.transactionHash===txHash&&hash(receipt.blockHash),'proof')
 if(receipt.status==='0x0')return {failed:true,txHash}
 const height=quantity(receipt.blockNumber)
 if(head-height<2n)return null
 const log=receipt.logs.find(e=>!e.removed&&getAddress(e.address)===address&&e.transactionHash===txHash&&
  e.blockHash===receipt.blockHash&&e.blockNumber===receipt.blockNumber&&e.topics.length===4&&
  expected.every((topic,i)=>e.topics[i]===topic))
 ok(height>BigInt(after)&&receipt.status==='0x1'&&log,'proof')
 const [block,code]=await rpc(['eth_getBlockByNumber',[receipt.blockNumber,false]],['eth_getCode',[address,receipt.blockNumber]])
 ok(block?.hash===receipt.blockHash&&block.transactions[Number(quantity(receipt.transactionIndex))]===txHash&&keccak256(code)===runtimeHash,'proof')
 return {kind:'transfer',id,address,from,to,txHash,confirmed:true,blockNumber:Number(height),confirmations:Number(head-height+1n)}
}

// The transport for production is always the chain-checked read() above.
export async function stampQuery(body,rpc=read){
 const {id,action}=body
 ok(hash(id)&&id===id.toLowerCase()&&['view','quote','check'].includes(action))
 const allowed=['op','id','action',...action==='view'?[]:['from','to'],...action==='check'?['after','txHash']:[]]
 ok(Object.keys(body).every(k=>allowed.includes(k)))
 if(action==='view')return {stamp:await view(id,rpc)}
 const from=addr(body.from),to=addr(body.to)
 ok(from!==to&&to!==address&&to!==familyPlan.factory&&BigInt(to)>65535n)
 if(action==='quote')return {mobile:await quote(id,from,to,rpc)}
 ok(Number.isSafeInteger(body.after)&&body.after>0&&(!Object.hasOwn(body,'txHash')||hash(body.txHash)))
 return {receipt:await check(id,from,to,body.after,body.txHash,rpc)}
}
export async function stampRequest(body,net){
 ok(await reserve('stamp.'+net,240,60),'rate')
 try{return await stampQuery(body)}
 catch(e){if(['account','input','proof'].includes(e.message))throw e;throw Error('offline')}
}
