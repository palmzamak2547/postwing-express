// Build unsigned requests and verify existing receipts. No wallet or write RPC.
import { decodeEventLog, decodeFunctionResult, encodeFunctionData, getAddress, getContractAddress,
  isAddress, keccak256, toHex, zeroAddress } from 'viem'
import { canonical, HASH, ZERO } from '../chain/protocol.js'
import { verifyMainSeal } from './main-seal.js'
import { bookArtifact as book } from './express-book-artifact.js'

const RPC = 'https://rpc.kubchain.io', SCAN = 'https://kubscan.com'
const genesis = '0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'
const unsigned = {chainId:96,value:'0x0'}
const requireProof = ok => { if (!ok) throw Error('proof') }
const hash = x => typeof x === 'string' && HASH.test(x) && x !== ZERO
function addressOf(value) {
  requireProof(typeof value === 'string' && isAddress(value) && value !== zeroAddress)
  return getAddress(value)
}
const explorer = address => SCAN+'/address/'+address
const quantity = value => {
  requireProof(typeof value === 'string' && /^0x(0|[1-9a-f][0-9a-f]*)$/.test(value) && Number.isSafeInteger(+value))
  return Number(value)
}

export function bookDeploy() {
  const {data,initHash,runtimeHash} = book
  return {...unsigned,data,initHash,runtimeHash}
}

export async function bookRegister(record,seal) {
  requireProof(await verifyMainSeal(record,seal))
  const replay = canonical(record.replay), result = record.replay.result
  const score = result?.score, marker = ',"score":'
  requireProof(record.replay.version === 1 && result?.outcome === 'win' && Number.isSafeInteger(score) &&
    score > 0 && score < 2**32 && replay.includes(marker+score+',"seal":') &&
    replay.indexOf(marker) === replay.lastIndexOf(marker))
  const offset = Buffer.byteLength(replay.slice(0,replay.indexOf(marker)+marker.length))
  const {replay:_,...flight} = seal.typedData.message
  const data = encodeFunctionData({abi:book.abi,functionName:'register',
    args:[flight,toHex(replay),offset,seal.signature]})
  return {...unsigned,data,digest:seal.digest,score}
}

class Offline extends Error {}
async function batch(signal,...calls) {
  const requests = [['eth_chainId'],['eth_getBlockByNumber',['0x0',false]],...calls]
    .map(([method,params=[]],i)=>({jsonrpc:'2.0',id:i+1,method,params}))
  let replies
  try {
    const response = await fetch(RPC,{method:'POST',redirect:'error',headers:{'content-type':'application/json'},
      signal,body:JSON.stringify(requests)})
    if (!response.ok) throw Error()
    replies = await response.json()
  } catch { throw new Offline() }
  if (!Array.isArray(replies) || replies.length !== requests.length) throw new Offline()
  const [chain,first,...values] = requests.map(({id})=>{
    const item = replies.find(r=>r?.id === id)
    if (item?.jsonrpc !== '2.0' || item.error || !Object.hasOwn(item,'result')) throw new Offline()
    return item.result
  })
  requireProof(chain === '0x60' && first?.number === '0x0' && first.hash === genesis)
  return values
}

async function inspect(signal,address,digest,block) {
  const reads = [['eth_getCode',[address,'latest']]]
  if (digest) {
    const data = encodeFunctionData({abi:book.abi,functionName:'entries',args:[digest]})
    reads.push(['eth_call',[{to:address,data},'latest']])
  }
  if (block) reads.push(['eth_getBlockByNumber',[block,false]])
  const [code,...rest] = await batch(signal,...reads)
  requireProof(typeof code === 'string' && code !== '0x' && keccak256(code) === book.runtimeHash)
  const header = block ? rest.pop() : null
  if (!digest) return {recorded:false,header}
  const [submitter,score,holder] = decodeFunctionResult({abi:book.abi,functionName:'entries',data:rest[0]})
  return submitter === zeroAddress ? {recorded:false,header} : {recorded:true,header,submitter,score,holder}
}

export async function bookStatus(value,digest) {
  try {
    const address = addressOf(value)
    requireProof(digest == null || hash(digest))
    const {header:_,...entry} = await inspect(AbortSignal.timeout(4000),address,digest)
    return {valid:true,status:'ready',address,url:explorer(address),...entry}
  } catch (e) {
    return {valid:false,status:e instanceof Offline?'offline':'invalid',address:null,url:null,recorded:false}
  }
}

function mainnet(tx) {
  if (tx.chainId != null && quantity(tx.chainId) !== 96) return false
  return (tx.type == null || tx.type === '0x0') && ['0xe3','0xe4'].includes(tx.v)
}

function checkEvent(receipt,address,seal,entry) {
  const msg = seal.typedData.message
  requireProof(receipt.logs?.length === 1)
  const log = receipt.logs[0]
  requireProof(!log.removed && addressOf(log.address) === address && log.transactionHash === receipt.transactionHash &&
    log.blockHash === receipt.blockHash && log.blockNumber === receipt.blockNumber)
  const event = decodeEventLog({abi:book.abi,data:log.data,topics:log.topics,strict:true})
  const a = event.args
  requireProof(event.eventName === 'Registered' && a.digest === seal.digest &&
    a.submitter === entry.submitter && a.score === entry.score && a.holder === entry.holder &&
    a.runHash === keccak256(toHex(msg.runId)) && a.replay === msg.replay && a.usdtEvent === msg.usdtEvent &&
    a.blockNumber === BigInt(msg.blockNumber) && a.solSlot === BigInt(msg.solSlot))
}

export async function verifyBookTx(input) {
  const {kind,record,seal} = input ?? {}
  const txHash = typeof input?.txHash === 'string' && hash(input.txHash.toLowerCase()) ? input.txHash.toLowerCase() : null
  const result = (status,extra={})=>({kind,status,confirmed:status==='confirmed',txHash,
    url:txHash && SCAN+'/tx/'+txHash,...extra})
  try {
    requireProof(txHash && ['deploy','register'].includes(kind))
    const deploy = kind === 'deploy'
    const expected = deploy ? bookDeploy() : await bookRegister(record,seal)
    const signal = AbortSignal.timeout(5000)
    const [tx,receipt,head] = await batch(signal,['eth_getTransactionByHash',[txHash]],
      ['eth_getTransactionReceipt',[txHash]],['eth_blockNumber'])
    if (tx === null && receipt === null) return result('pending')
    const from = addressOf(tx.from)
    requireProof(input.from == null || from === addressOf(input.from))
    const address = deploy ? getContractAddress({from,nonce:BigInt(quantity(tx.nonce))}) : addressOf(input.address)
    requireProof(tx.hash === txHash && tx.value === '0x0' && tx.input === expected.data && mainnet(tx) &&
      (deploy ? tx.to === null : addressOf(tx.to) === address))
    if (!receipt) return result('pending')
    requireProof(receipt.transactionHash === txHash && receipt.status === '0x1' && addressOf(receipt.from) === from &&
      receipt.blockNumber === tx.blockNumber && hash(tx.blockHash) && receipt.blockHash === tx.blockHash &&
      receipt.transactionIndex === tx.transactionIndex &&
      (deploy ? receipt.to === null && addressOf(receipt.contractAddress) === address :
        addressOf(receipt.to) === address && receipt.contractAddress == null))
    const blockNumber = quantity(receipt.blockNumber)
    const confirmations = quantity(head)-blockNumber+1
    requireProof(blockNumber > 0 && confirmations >= 1)
    if (confirmations < 3) return result('pending',{blockNumber,confirmations})
    const entry = await inspect(signal,address,expected.digest,receipt.blockNumber)
    const {header} = entry
    requireProof(header?.hash === receipt.blockHash && header.number === receipt.blockNumber &&
      header.transactions[quantity(receipt.transactionIndex)] === txHash)
    const fields = {address,addressUrl:explorer(address),from,blockNumber,confirmations}
    if (!deploy) {
      requireProof(entry.recorded && entry.submitter === from && entry.score === expected.score)
      checkEvent(receipt,address,seal,entry)
      Object.assign(fields,{digest:seal.digest,score:entry.score,holder:entry.holder})
    }
    return result('confirmed',fields)
  } catch (e) { return result(e instanceof Offline?'offline':'invalid') }
}
