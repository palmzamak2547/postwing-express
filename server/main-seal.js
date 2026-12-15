// Mainnet venue receipts. This module can only READ KUB. No wallet, relay or
// Testnet contract is involved. Only call signMainSeal with server-owned data.
import { getAddress, hashTypedData, isAddress, recoverAddress, zeroAddress } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { canonical, commit, HASH, SIGNER, ZERO } from '../chain/protocol.js'
import { dayLabel } from '../chain/rpc.js'
import { validSolPost } from './sol-post.js'

const CHAIN = 96
const GENESIS = '0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'
const RPC = 'https://rpc.kubchain.io', SCAN = 'https://kubscan.com'
const DEPTH = 3 // Including the containing block.
const VENUE = {
  day: '2026-12-15',
  block: {
    number: 37876272, timestamp: 1797267601,
    hash: '0x0b99af5a157f3168778080aed9f5e738a3a75a3479ddacac47ce7608bf11f8ad',
    parentHash: '0xfdf91a9faf72aa3c31c7770556c039cf89229bea8731e0c8cdfacc8a40bec85d',
  },
  previous: {
    number: 37876271, timestamp: 1797267598,
    hash: '0xfdf91a9faf72aa3c31c7770556c039cf89229bea8731e0c8cdfacc8a40bec85d',
  },
}

const hash = v => typeof v === 'string' && HASH.test(v) && v !== ZERO
const positive = v => Number.isSafeInteger(v) && v > 0
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const hex = n => '0x' + n.toString(16)
const block = n => ['eth_getBlockByNumber', [n === 'latest' ? n : hex(n), false]]
const quantity = v => typeof v === 'string' && /^0x(?:0|[1-9a-f][a-f0-9]*)$/i.test(v) &&
  Number.isSafeInteger(Number(v)) ? Number(v) : NaN
function requireMatch(condition) {
  if (!condition) throw Error('main-mismatch')
}

// One bounded request per group of independent reads. RPC batch replies can
// arrive out of order. Never use a method, URL or block tag from a browser.
class Unavailable extends Error {}
async function batch(signal, calls) {
  const requests = calls.map(([method, params = []], i) => ({jsonrpc:'2.0', method, params, id:i+1}))
  let replies
  try {
    const res = await fetch(RPC, {
      method:'POST', redirect:'error', headers:{'content-type':'application/json'},
      signal, body:JSON.stringify(requests),
    })
    if (!res.ok) throw Error()
    replies = await res.json()
  } catch { throw new Unavailable() }
  if (!Array.isArray(replies) || replies.length !== requests.length) throw new Unavailable()
  return requests.map(({id}) => {
    const reply = replies.find(r => r?.id === id)
    if (reply?.jsonrpc !== '2.0' || reply.error || !Object.hasOwn(reply,'result')) throw new Unavailable()
    return reply.result
  })
}

async function mainRead(signal, ...calls) {
  const [chain, genesis, ...rest] = await batch(signal, [['eth_chainId'], block(0), ...calls])
  requireMatch(quantity(chain) === CHAIN && genesis?.hash === GENESIS && quantity(genesis.number) === 0)
  return rest
}

function header(raw, n) {
  const number = quantity(raw?.number), timestamp = quantity(raw?.timestamp)
  requireMatch(positive(number) && positive(timestamp) && (n === 'latest' || number === n) &&
    hash(raw.hash) && hash(raw.parentHash))
  return { number, timestamp, hash:raw.hash, parentHash:raw.parentHash }
}

function start(day) {
  const midnight = Date.parse(day + 'T00:00:00+07:00') / 1000
  requireMatch(typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day) && positive(midnight) &&
    dayLabel(midnight) === day)
  return midnight
}

function makeAnchor(day, b, prev, source) {
  const midnight = start(day)
  requireMatch(prev.number === b.number - 1 && prev.hash === b.parentHash &&
    prev.timestamp < midnight && b.timestamp >= midnight && dayLabel(b.timestamp) === day)
  return Object.freeze({
    ...b, day, chainId:CHAIN, genesisHash:GENESIS, source,
    seed:parseInt(b.hash.slice(2,10),16), url:SCAN + '/block/' + b.number,
  })
}

// Re-read both headers even at an exact midnight. Require the same archived
// pair on the event date. An inconsistent live response must never fall back.
async function readAnchor(signal, day, n, ...extra) {
  const [head, raw, parent, ...rest] = await mainRead(signal,
    ['eth_blockNumber'], block(n), block(n-1), ...extra)
  const b = header(raw,n), prev = header(parent,n-1)
  requireMatch(quantity(head) - n + 1 >= DEPTH)
  if (day === VENUE.day) requireMatch(canonical(b) === canonical(VENUE.block) &&
    prev.timestamp === VENUE.previous.timestamp && prev.hash === VENUE.previous.hash)
  return [makeAnchor(day,b,prev,'rpc'), ...rest]
}

// The Testnet locator assumes a different cadence. Approximate Mainnet at
// three seconds per block, then bisect if skipped blocks defeat the estimate.
// The estimate is never evidence: readAnchor verifies both sides of midnight.
async function locateNumber(signal, midnight) {
  const [raw] = await mainRead(signal,block('latest'))
  const latest = header(raw,'latest')
  requireMatch(latest.timestamp >= midnight)
  let hi = latest.number, lo = 2
  let n = hi - Math.floor((latest.timestamp-midnight)/3)
  for (let i = 0; i < 32 && lo <= hi; i++) {
    if (i >= 4 || n < lo || n > hi) n = lo + Math.floor((hi-lo)/2)
    const [raw, parent] = await batch(signal,[block(n),block(n-1)])
    const b = header(raw,n), prev = header(parent,n-1)
    requireMatch(b.parentHash === prev.hash && b.timestamp > prev.timestamp)
    if (b.timestamp >= midnight && prev.timestamp < midnight) return n
    if (b.timestamp < midnight) {
      lo = n+1
      n += Math.ceil((midnight-b.timestamp)/3)
    } else {
      hi = n-1
      n -= Math.floor((prev.timestamp-midnight)/3)+1
    }
  }
  throw Error('main-day')
}

async function resolveAnchor(day) {
  try {
    const midnight = start(day), signal = AbortSignal.timeout(5000)
    if (midnight > Date.now()/1000) return null
    const n = day === VENUE.day ? VENUE.block.number : await locateNumber(signal,midnight)
    const [anchor] = await readAnchor(signal,day,n)
    return anchor
  } catch (e) {
    if (day === VENUE.day && e instanceof Unavailable) {
      return makeAnchor(day, VENUE.block, VENUE.previous, 'archive')
    }
    return null
  }
}

// Coalesce concurrent calendar requests without caching failures for a day.
let daily
export function mainAnchor(day) {
  if (daily && daily.day === day && Date.now() < daily.expires) return daily.value
  const entry = {day, expires:Date.now()+10000}
  entry.value = resolveAnchor(day).then(a => {
    if (a?.source === 'rpc') entry.expires = Date.now()+300000
    return a
  })
  daily = entry
  return entry.value
}

function matches(kub, anchor) {
  // An archived pair can subsequently be confirmed by a live read.
  return anchor && canonical(kub) === canonical({...anchor,source:kub.source})
}

function mainData(input) {
  const {id, kub, sol, usdt, replay} = input
  const event = record(usdt) && Object.hasOwn(usdt,'transfer') ? usdt.transfer : usdt
  requireMatch(typeof id === 'string' && id.trim() && id.length <= 128 &&
    positive(kub.number) && positive(kub.timestamp) && hash(kub.hash) && hash(kub.parentHash) &&
    kub.chainId === CHAIN && kub.genesisHash === GENESIS && kub.url === SCAN+'/block/'+kub.number &&
    dayLabel(kub.timestamp) === kub.day && kub.seed === parseInt(kub.hash.slice(2,10),16) &&
    (kub.source === 'rpc' || kub.source === 'archive' && kub.day === VENUE.day) &&
    validSolPost(kub,sol) &&
    (event === null || record(event) && hash(event.tx) &&
      Number.isSafeInteger(event.logIndex) && event.logIndex >= 0) && record(replay))
  if (kub.day === VENUE.day) requireMatch(matches(kub,makeAnchor(VENUE.day,VENUE.block,VENUE.previous,'archive')))
  return {
    domain:{ name:'POSTWING Mainnet', version:'1', chainId:CHAIN, salt:GENESIS },
    primaryType:'MainSeal',
    types:{MainSeal:[
      {name:'runId',type:'string'}, {name:'blockNumber',type:'uint64'}, {name:'blockHash',type:'bytes32'},
      {name:'solSlot',type:'uint64'}, {name:'solBlockhash',type:'string'}, {name:'usdtEvent',type:'bytes32'},
      {name:'replay',type:'bytes32'}, {name:'manifest',type:'bytes32'},
    ]},
    message:{
      runId:id, blockNumber:kub.number, blockHash:kub.hash, solSlot:sol.slot, solBlockhash:sol.blockhash,
      usdtEvent:event === null ? ZERO : commit('main/usdt',usdt),
      replay:commit('main/replay',replay), manifest:commit('main/manifest',input),
    },
  }
}

export async function verifyMainSeal(input, seal) {
  try {
    if (seal?.version !== 1 || seal.chainId !== CHAIN || seal.signer !== SIGNER ||
      typeof seal.signature !== 'string' || !/^0x[0-9a-f]{128}1[bc]$/.test(seal.signature)) return false
    const s = BigInt('0x'+seal.signature.slice(66,130))
    if (!s || s > 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0n) return false
    const data = mainData(input), digest = hashTypedData(data)
    return canonical(data) === canonical(seal.typedData) && digest === seal.digest &&
      await recoverAddress({hash:digest, signature:seal.signature}) === SIGNER
  } catch { return false }
}

export async function checkMainSeal(input, seal) {
  const invalid = {valid:false, checkedByKUB:false, source:'invalid'}
  if (!await verifyMainSeal(input,seal)) return invalid
  try {
    const {kub} = input, {digest,signature} = seal
    // ECRECOVER input consists of four consecutive 32-byte words (hash,v,r,s).
    const data = digest + signature.slice(130).padStart(64,'0') + signature.slice(2,130)
    const call = ['eth_call', [{to:'0x'+'0'.repeat(39)+'1', data}, 'latest']]
    const [anchor, signer] = await readAnchor(AbortSignal.timeout(3500),kub.day,kub.number,call)
    if (!matches(kub,anchor) || signer !== '0x'+SIGNER.slice(2).toLowerCase().padStart(64,'0')) return invalid
    return {valid:true, checkedByKUB:true, source:'rpc'}
  } catch (e) {
    return e instanceof Unavailable ? {valid:true, checkedByKUB:false, source:'offline'} : invalid
  }
}

export async function signMainSeal(input) {
  try {
    const key = process.env.POSTWING_PROOF_KEY
    if (!/^0x[0-9a-fA-F]{64}$/.test(key)) return null
    const account = privateKeyToAccount(key)
    if (account.address !== SIGNER) return null
    const typedData = mainData(input)
    if (!matches(input.kub,await mainAnchor(input.kub.day))) return null
    const signature = await account.signTypedData(typedData)
    const seal = {version:1, chainId:CHAIN, signer:SIGNER, digest:hashTypedData(typedData), signature, typedData}
    const result = await checkMainSeal(input,seal)
    return result.valid ? {...seal, checkedByKUB:result.checkedByKUB} : null
  } catch { return null } // Never include private key material in diagnostics.
}

export function mainStampData(digest) {
  requireMatch(hash(digest))
  return '0x50575331' + digest.slice(2) // ASCII PWS1, then the 32 raw digest bytes.
}

function mainTransaction(tx) {
  // KUB RPC can omit chainId on legacy transactions. EIP-155 includes it in v.
  if (tx.chainId != null && quantity(tx.chainId) !== CHAIN) return false
  if (tx.type === '0x0' || tx.type == null) return [CHAIN*2+35, CHAIN*2+36].includes(quantity(tx.v))
  return ['0x1','0x2'].includes(tx.type) && quantity(tx.chainId) === CHAIN
}

// Checks an already submitted player transaction. No funds, ownership or
// identity are inferred. The caller must use a verified seal's exact digest.
export async function verifyMainStamp(input) {
  const {address, digest} = input ?? {}
  const txHash = typeof input?.txHash === 'string' ? input.txHash.toLowerCase() : null
  const txId = hash(txHash) ? txHash : null
  const result = (status, fields = {}) => ({
    status, confirmed:status === 'confirmed', txHash:txId, url:txId && SCAN+'/tx/'+txId, ...fields,
  })
  try {
    if (!txId || !hash(digest) || typeof address !== 'string' || !isAddress(address)) return result('invalid')
    const owner = getAddress(address)
    if (owner === zeroAddress) return result('invalid')
    const signal = AbortSignal.timeout(4500)
    const [tx, receipt, head] = await mainRead(signal,
      ['eth_getTransactionByHash',[txId]], ['eth_getTransactionReceipt',[txId]], ['eth_blockNumber'])
    if (tx === null && receipt === null) return result('pending')
    const self = row => getAddress(row.from) === owner && getAddress(row.to) === owner
    requireMatch(tx.hash === txId && mainTransaction(tx) && self(tx) &&
      tx.value === '0x0' && tx.input === mainStampData(digest))
    if (receipt === null) return result('pending')
    const blockNumber = quantity(receipt.blockNumber), index = quantity(receipt.transactionIndex)
    requireMatch(positive(blockNumber) && receipt.status === '0x1' && self(receipt) &&
      receipt.transactionHash === txId && receipt.blockNumber === tx.blockNumber &&
      receipt.transactionIndex === tx.transactionIndex && receipt.blockHash === tx.blockHash)
    const [raw] = await batch(signal,[block(blockNumber)])
    requireMatch(header(raw,blockNumber).hash === receipt.blockHash && raw.transactions?.[index] === txId)
    const confirmations = quantity(head) - blockNumber + 1
    requireMatch(positive(confirmations))
    return result(confirmations >= DEPTH ? 'confirmed' : 'pending', {blockNumber,confirmations})
  } catch (e) { return result(e instanceof Unavailable ? 'offline' : 'invalid') }
}
