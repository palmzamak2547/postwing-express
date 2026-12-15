// Only pass fields derived from the server's authenticated merge and first-discovery records.
// No wallet or transaction submission. The attestation is scoped to this specific CREATE2 book.
import {concatHex, decodeEventLog, decodeFunctionResult, encodeFunctionData, getAddress,
  getContractAddress, hashTypedData, isAddress, keccak256, padHex, toEventSelector, toHex, zeroAddress} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'
import {HASH,SIGNER,ZERO} from '../chain/protocol.js'
import {familyArtifact as book} from './family-artifact.js'
import {plan,read} from './mobile-plan.js'

const {factory,factoryCode}=plan
const salt=keccak256(toHex('POSTWING/FamilyBook/v2/KUB/96/CosQueue/44'))
const address=getContractAddress({opcode:'CREATE2',from:factory,salt,bytecodeHash:book.initHash})
export const familyPlan=Object.freeze({factory,factoryCode,address,
  data:concatHex([salt,book.data]),runtimeHash:book.runtimeHash})
export const familyTopic=toEventSelector(book.abi.find(x=>x.name==='Registered'))
const transferTopic=toEventSelector(book.abi.find(x=>x.name==='Transfer'))
const domain={name:'POSTWING FamilyBook',version:'2',chainId:96,verifyingContract:address,
  salt:'0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'}
const lineage=['left','right','child','recipe','variant','share','discoverer']
const names=[...lineage,'recipient']
const types={Family:names.map(name=>({name,type:name==='recipient'?'address':
  ['variant','share'].includes(name)?'uint8':'bytes32'}))}
const hash=x=>typeof x==='string'&&HASH.test(x)&&x!==ZERO
const ok=x=>{if(!x)throw Error('family-proof')}
const call=(functionName,args)=>encodeFunctionData({abi:book.abi,functionName,args})
const decode=(functionName,data)=>decodeFunctionResult({abi:book.abi,functionName,data})

function fieldsOf(input,signing=false){
  ok(input&&typeof input==='object'&&!Array.isArray(input))
  const keys=signing||Object.hasOwn(input,'recipient')?names:lineage
  ok(Object.keys(input).length===keys.length&&keys.every(key=>Object.hasOwn(input,key)))
  const f=Object.fromEntries(keys.map(key=>[key,input[key]]))
  if(keys===names){
    ok(typeof f.recipient==='string'&&isAddress(f.recipient)&&f.recipient!==zeroAddress)
    f.recipient=getAddress(f.recipient)
  }
  ok([f.left,f.right,f.child,f.recipe,f.discoverer].every(hash)&&new Set([f.left,f.right,f.child]).size===3)
  ok(Number.isInteger(f.variant)&&f.variant>=1&&f.variant<=5&&
    Number.isInteger(f.share)&&f.share>=30&&f.share<=70)
  return f
}

export async function familyRegister(fields){
  const message=fieldsOf(fields,true),typed={domain,types,primaryType:'Family',message}
  const key=process.env.POSTWING_PROOF_KEY
  ok(/^0x[0-9a-fA-F]{64}$/.test(key))
  const account=privateKeyToAccount(key)
  ok(account.address===SIGNER)
  const signature=await account.signTypedData(typed)
  ok(/^0x[0-9a-f]{128}1[bc]$/.test(signature)&&
    BigInt('0x'+signature.slice(66,130))<=0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0n)
  return {data:call('register',[...names.map(k=>message[k]),signature]),digest:hashTypedData(typed)}
}

// Same lineage bounds as the issuer. A missing stamp is encoded as eight
// zero words. Reject inconsistent owner/recipient states before rendering.
export function decodeFamilyEntry(child,data){
  ok(typeof data==='string'&&/^0x[0-9a-f]{512}$/i.test(data))
  const [record,owner]=decode('entries',data)
  if(owner===zeroAddress){
    ok(/^0x0+$/.test(data))
    return null
  }
  fieldsOf({...record,child},true)
  return {...record,owner}
}

function entryQueries(f){
  const query=(fn,args)=>['eth_call',[{to:address,data:call(fn,args)},'latest']]
  return [['eth_getCode',[address,'latest']],query('entries',[f.child]),query('first',[f.recipe,f.variant])]
}

function verifiedEntry(f,[code,entry,founder]){
  ok(keccak256(code)===book.runtimeHash)
  const first=decode('first',founder)
  ok(first===ZERO||first===f.discoverer)
  const record=decodeFamilyEntry(f.child,entry)
  if(record)ok(lineage.every(k=>k==='child'||record[k]===f[k])&&first===record.discoverer&&
    (!f.recipient||record.recipient===f.recipient))
  return {recorded:!!record,first:first===ZERO?null:first,owner:record?.owner??null,recipient:record?.recipient??null}
}

export async function familyEntry(fields){
  const f=fieldsOf(fields)
  return verifiedEntry(f,await read(...entryQueries(f)))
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
    // A relay can batch unrelated calls. Match this child's single mint and
    // immediately following registration without assuming tx.from is the owner.
    const logs=receipt.logs.filter(l=>l.topics?.[0]===familyTopic&&l.topics[1]===f.child&&getAddress(l.address)===address)
    const mints=receipt.logs.filter(l=>l.topics?.[0]===transferTopic&&l.topics[1]===ZERO&&
      l.topics[3]===f.child&&getAddress(l.address)===address)
    const log=logs[0]
    const mint=mints[0]
    ok(logs.length===1&&mints.length===1&&[log,mint].every(l=>!l.removed&&l.blockNumber===tx.blockNumber&&
      l.blockHash===tx.blockHash&&l.transactionHash===txHash&&l.transactionIndex===tx.transactionIndex&&
      l.topics.length===4)&&quantity(log.logIndex)===quantity(mint.logIndex)+1&&
      receipt.logs[receipt.logs.indexOf(log)-1]===mint&&mint.data==='0x'&&log.data.length===2+6*64)
    const event=decodeEventLog({abi:book.abi,topics:log.topics,data:log.data,strict:true})
    const {recipient}=event.args
    ok(event.eventName==='Registered'&&lineage.every(k=>event.args[k]===f[k])&&
      event.args.firstDiscoverer===f.discoverer&&(!f.recipient||recipient===f.recipient)&&
      mint.topics[2]===padHex(recipient.toLowerCase()))
    const [block,...values]=await read(['eth_getBlockByNumber',[tx.blockNumber,false]],...entryQueries(f))
    const entry=verifiedEntry({...f,recipient},values)
    ok(block?.hash===tx.blockHash&&block.number===tx.blockNumber&&block.transactions[index]===txHash&&entry.recorded)
    return result('confirmed',{blockNumber,confirmations,first:entry.first,child:f.child,recipient,owner:entry.owner})
  }catch(e){return result(e.message==='mobile'?'offline':'invalid')}
}
