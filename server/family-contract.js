// Only pass fields derived from the server's authenticated merge and first-discovery records.
// No wallet or transaction submission. The attestation is scoped to this specific CREATE2 book.
import {concatHex, decodeEventLog, decodeFunctionResult, encodeFunctionData, getAddress,
  getContractAddress, hashTypedData, keccak256, toEventSelector, toHex} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {HASH,SIGNER,ZERO} from '../chain/protocol.js'
import {familyArtifact as book} from './family-artifact.js'
import {plan,read} from './mobile-plan.js'

const {factory,factoryCode}=plan
const salt=keccak256(toHex('POSTWING/FamilyBook/v1/KUB/96/CosQueue/44'))
const address=getContractAddress({opcode:'CREATE2',from:factory,salt,bytecodeHash:book.initHash})
export const familyPlan=Object.freeze({factory,factoryCode,address,
  data:concatHex([salt,book.data]),runtimeHash:book.runtimeHash})
export const familyTopic=toEventSelector(book.abi.find(x=>x.name==='Registered'))
const domain={name:'POSTWING FamilyBook',version:'1',chainId:96,verifyingContract:address,
  salt:'0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'}
const names=['left','right','child','recipe','variant','share','discoverer']
const types={Family:names.map(name=>({name,type:['variant','share'].includes(name)?'uint8':'bytes32'}))}
const hash=x=>typeof x==='string'&&HASH.test(x)&&x!==ZERO
const ok=x=>{if(!x)throw Error('family-proof')}
const call=(functionName,args)=>encodeFunctionData({abi:book.abi,functionName,args})
const decode=(functionName,data)=>decodeFunctionResult({abi:book.abi,functionName,data})

function fieldsOf(input){
  ok(input&&typeof input==='object'&&!Array.isArray(input)&&Object.keys(input).length===names.length)
  const f=Object.fromEntries(names.map(key=>[key,input[key]]))
  ok([f.left,f.right,f.child,f.recipe,f.discoverer].every(hash)&&new Set([f.left,f.right,f.child]).size===3)
  ok(Number.isInteger(f.variant)&&f.variant>=1&&f.variant<=5&&
    Number.isInteger(f.share)&&f.share>=30&&f.share<=70)
  return f
}

export async function familyRegister(fields){
  const message=fieldsOf(fields),typed={domain,types,primaryType:'Family',message}
  const key=process.env.POSTWING_PROOF_KEY
  ok(/^0x[0-9a-fA-F]{64}$/.test(key))
  const account=privateKeyToAccount(key)
  ok(account.address===SIGNER)
  const signature=await account.signTypedData(typed)
  ok(/^0x[0-9a-f]{128}1[bc]$/.test(signature)&&
    BigInt('0x'+signature.slice(66,130))<=0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0n)
  return {data:call('register',[...names.map(k=>message[k]),signature]),digest:hashTypedData(typed)}
}

export async function familyEntry(fields){
  const f=fieldsOf(fields)
  const query=(fn,args)=>['eth_call',[{to:address,data:call(fn,args)},'latest']]
  const [code,entry,founder]=await read(['eth_getCode',[address,'latest']],
    query('entries',[f.child]),query('first',[f.recipe,f.variant]))
  ok(keccak256(code)===book.runtimeHash)
  const first=decode('first',founder)
  ok(first===ZERO||first===f.discoverer)
  const [left,right,recipe,variant,share,discoverer]=decode('entries',entry)
  const recorded=discoverer!==ZERO
  if(recorded)ok(left===f.left&&right===f.right&&recipe===f.recipe&&variant===f.variant&&
    share===f.share&&discoverer===f.discoverer&&first===discoverer)
  return {recorded,first:first===ZERO?null:first}
}

function quantity(hex){
  ok(typeof hex==='string'&&/^0x(0|[1-9a-f][0-9a-f]*)$/.test(hex)&&Number.isSafeInteger(+hex))
  return Number(hex)
}

// The pinned contract verifies the complete signed record before emitting.
// Its event identifies the discovery, even when a relay submits a batch.
export async function verifyFamilyTx(input){
  const candidate=input?.txHash
  const txHash=typeof candidate==='string'&&hash(candidate.toLowerCase())?candidate.toLowerCase():null
  const result=(status,extra={})=>({kind:'register',status,confirmed:status==='confirmed',txHash,address,
    url:txHash&&'https://kubscan.com/tx/'+txHash,addressUrl:'https://kubscan.com/address/'+address,...extra})
  try{
    const f=fieldsOf(input.fields)
    ok(txHash)
    const [tx,receipt,head]=await read(['eth_getTransactionByHash',[txHash]],
      ['eth_getTransactionReceipt',[txHash]],['eth_blockNumber'])
    if(tx===null&&receipt===null)return result('pending')
    ok(tx?.hash===txHash&&tx.value==='0x0'&&(tx.chainId==null||quantity(tx.chainId)===96)&&
      (tx.type==null||tx.type==='0x0')&&['0xe3','0xe4'].includes(tx.v))
    if(!receipt)return result('pending')
    ok(receipt.transactionHash===txHash&&receipt.status==='0x1'&&receipt.contractAddress==null&&
      getAddress(receipt.from)===getAddress(tx.from)&&getAddress(receipt.to)===getAddress(tx.to)&&
      hash(tx.blockHash)&&receipt.blockHash===tx.blockHash&&receipt.blockNumber===tx.blockNumber&&
      receipt.transactionIndex===tx.transactionIndex)
    const blockNumber=quantity(tx.blockNumber),index=quantity(tx.transactionIndex)
    const confirmations=quantity(head)-blockNumber+1
    ok(blockNumber>0&&confirmations>=1)
    if(confirmations<3)return result('pending',{blockNumber,confirmations})
    const logs=receipt.logs.filter(l=>l.topics?.[0]===familyTopic&&l.topics[1]===f.child&&
      getAddress(l.address)===address)
    const log=logs[0]
    ok(logs.length===1&&!log.removed&&log.blockNumber===tx.blockNumber&&log.blockHash===tx.blockHash&&
      log.transactionHash===txHash&&log.transactionIndex===tx.transactionIndex&&
      log.topics.length===4&&log.data.length===2+5*64)
    const event=decodeEventLog({abi:book.abi,topics:log.topics,data:log.data,strict:true})
    ok(event.eventName==='Registered'&&names.every(k=>event.args[k]===f[k])&&
      event.args.firstDiscoverer===f.discoverer)
    const [[block],entry]=await Promise.all([
      read(['eth_getBlockByNumber',[tx.blockNumber,false]]),familyEntry(f)])
    ok(block?.hash===tx.blockHash&&block.number===tx.blockNumber&&block.transactions[index]===txHash&&entry.recorded)
    return result('confirmed',{blockNumber,confirmations,first:entry.first,child:f.child})
  }catch(e){return result(e.message==='mobile'?'offline':'invalid')}
}
