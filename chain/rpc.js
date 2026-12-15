import { getAddress, keccak256, toHex } from 'viem'
import { CHAIN_ID, GENESIS, HASH, RPC, SCAN, SIGNER, TARGET } from './protocol.js'

export const DAY = 86400
const offset = 7 * 3600
const hex = n => '0x' + n.toString(16)
const zeroPad = x => x.toLowerCase().replace(/^0x/, '').padStart(64, '0')
export const dayStart = (now = Date.now()) => Math.floor((Math.floor(now / 1000) + offset) / DAY) * DAY - offset
export const dayLabel = t => new Date((t + offset) * 1000).toISOString().slice(0, 10)

// Fixed read-only endpoint. No URLs, paths or method names from the browser.
async function rpc(method, params, signal) {
  const res = await fetch(RPC, {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal,
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  if (!res.ok) throw Error('kub-http')
  const json = await res.json()
  if (json.error || json.id !== 1 || json.result == null) throw Error('kub-rpc')
  return json.result
}

async function chainGuard(signal) {
  if (Number(await rpc('eth_chainId', [], signal)) !== CHAIN_ID) throw Error('kub-network')
}
async function blockAt(n, signal) {
  const b = await rpc('eth_getBlockByNumber', [n === 'latest' ? n : hex(n), false], signal)
  const number = Number(b.number), timestamp = Number(b.timestamp)
  if (!Number.isSafeInteger(number) || number < 1 || !Number.isSafeInteger(timestamp) || timestamp < 1 ||
      !HASH.test(b.hash) || (n !== 'latest' && number !== n)) throw Error('kub-bad-block')
  return { number, timestamp, hash: b.hash, parentHash: b.parentHash }
}

// The first KUB block at or after 00:00 Asia/Bangkok is the same for every
// player and can be reconstructed with a block explorer, without a cron job.
// A strict EVM timestamp increase means a one-second projection is a lower
// bound. Correct for occasional skipped seconds; binary search during stalls.
export async function locateAnchor(midnight, read) {
  const head = await read('latest')
  if (head.timestamp < midnight || head.number < 3) throw Error('kub-stale')
  let hi = head, lo = Math.max(1, head.number - (head.timestamp - midnight))
  for (let i = 0; i < 24 && lo < hi.number; i++) {
    const n = i < 3 ? lo : lo + Math.floor((hi.number - lo) / 2)
    const b = await read(n)
    if (b.timestamp < midnight) lo = Math.min(hi.number, b.number + Math.max(1, midnight - b.timestamp))
    else if (b.timestamp === midnight) { hi = b; break }
    else hi = b
  }
  if (hi.timestamp !== midnight) {
    const prev = await read(hi.number - 1)
    if (prev.timestamp >= midnight || hi.parentHash !== prev.hash) throw Error('kub-ambiguous')
  }
  if (head.number - hi.number < 2) throw Error('kub-too-fresh')
  return Object.freeze({
    day: dayLabel(midnight), number: hi.number, hash: hi.hash,
    timestamp: hi.timestamp, seed: parseInt(hi.hash.slice(2, 10), 16),
    url: SCAN + '/block/' + hi.number,
  })
}

let daily
export async function kubAnchor() {
  const midnight = dayStart()
  if (daily?.midnight === midnight && Date.now() < daily.expires) return daily.value
  const signal = AbortSignal.timeout(3500)
  const entry = { midnight, expires: Date.now() + 12000 }
  entry.value = Promise.all([chainGuard(signal), locateAnchor(midnight, n => blockAt(n, signal))])
    .then(([, anchor]) => { entry.expires = (midnight + DAY) * 1000; return anchor })
    .catch(() => null)
  daily = entry
  return entry.value
}

// KUB's public RPC prunes historical EVM state (-32014). Verify the historical
// header separately and recover the signature with the live EVM precompile.
// It is a genuine read, never a transaction or proof of persistent ownership.
export async function kubRecover(digest, signature, anchor) {
  try {
    if (!HASH.test(digest) || !/^0x[0-9a-f]{128}1[b-c]$/.test(signature)) return false
    const signal = AbortSignal.timeout(2200)
    const data = digest + zeroPad(signature.slice(130)) + signature.slice(2, 130)
    const [, addr, b] = await Promise.all([
      chainGuard(signal),
      rpc('eth_call', [{ to: '0x' + '0'.repeat(39) + '1', data }, 'latest'], signal),
      anchor ? blockAt(anchor.number, signal) : null,
    ])
    return (!anchor || (b.hash === anchor.hash && b.timestamp === anchor.timestamp)) &&
      addr.toLowerCase() === '0x' + zeroPad(SIGNER)
  } catch { return false }
}

export async function contractOnline() {
  try {
    const signal = AbortSignal.timeout(2000)
    const [, code, genesis] = await Promise.all([
      chainGuard(signal), rpc('eth_getCode', [TARGET, 'latest'], signal),
      rpc('eth_getBlockByNumber', ['0x0', false], signal),
    ])
    if (genesis.hash !== GENESIS || typeof code !== 'string' || code.length < 128) return false
    // signer() returns the address authorized for this exact deployment.
    const signer = await rpc('eth_call', [{ to: TARGET, data: '0x238ac933' }, 'latest'], signal)
    return signer.toLowerCase() === '0x' + zeroPad(SIGNER)
  } catch { return false }
}

// Read-only ABI calls with fixed signatures. All reads for a ranking share
// one block number. Never display a partial page sum as someone's rank.
const signatureID = name => keccak256(toHex(name))
const integer = word => {
  const n = Number(word)
  if (!Number.isSafeInteger(n) || n < 0) throw Error('kub-number')
  return n
}
const addr = word => getAddress('0x' + word.slice(-40))
function atBlock(block, signal) {
  return async (name, ...values) => {
    const data = signatureID(name).slice(0,10) + values.map(zeroPad).join('')
    const value = await rpc('eth_call', [{ to: TARGET, data }, block], signal)
    if (!/^0x(?:[0-9a-fA-F]{64})+$/.test(value)) throw Error('kub-decode')
    return value.toLowerCase().slice(2).match(/.{64}/g).map(w => '0x' + w)
  }
}

async function courierAt(m, call) {
  const [record, [owner], [credits]] = await Promise.all([
    call('couriers(bytes32)', m.nonce),
    call('ownerOf(uint256)', m.nonce),
    call('creatorCredits(bytes32)', m.player),
  ])
  const [creator, spec, first, uses, form] = record
  if (creator !== m.player || spec !== m.spec || addr(first) !== m.recipient || integer(form) !== m.form) {
    throw Error('kub-token')
  }
  return { owner: addr(owner), uses: integer(uses), creatorCredits: integer(credits) }
}

async function standingAt(m, call) {
  const [time, score, wins, losses] = await call('standings(bytes32,bytes32)', m.season, m.player)
  const standing = { time: integer(time), score: integer(score), wins: integer(wins), losses: integer(losses) }
  let offset = 0, size, ahead = 0
  try {
    do {
      const words = await call('rankPage(bytes32,bytes32,uint256)', m.season, m.player, hex(offset))
      const [count, next, total] = words.map(integer)
      if (!total || (size != null && size !== total) || next !== Math.min(offset + 256, total) ||
          count > next - offset || ahead + count >= total) throw Error('kub-rank')
      ahead += count
      offset = next
      size = total
    } while (offset < size)
    standing.rank = 1 + ahead
    standing.total = size
  } catch { /* Return the standing, with no estimate of the missing rank. */ }
  return standing
}

// Verify the exact Stamped event, the receipt and the canonical block. The
// caller must verify the voucher first. Metadata (e.g. owner) is a snapshot.
export async function kubRecord(v) {
  if (!await contractOnline()) return { status:'unavailable' }
  const m = v.typedData.message
  const signal = AbortSignal.timeout(6000)
  const [height] = await atBlock('latest',signal)('stamped(bytes32)',m.nonce)
  const block = integer(height)
  if (!block) return { status:'missing' }
  const topics = [signatureID('Stamped(bytes32,bytes32)'),m.nonce,v.digest]
  const same = log => !log.removed && log.address?.toLowerCase() === TARGET.toLowerCase() &&
    log.topics?.length === 3 && topics.every((part,i) => log.topics[i] === part)
  const [logs, header, latest] = await Promise.all([
    rpc('eth_getLogs', [{address:TARGET,fromBlock:hex(block),toBlock:hex(block),topics}],signal),
    blockAt(block,signal), rpc('eth_blockNumber',[],signal),
  ])
  const log = logs.find(same)
  if (!log) return { status:'mismatch' }
  const tx = log.transactionHash
  const head = integer(latest)
  if (!HASH.test(tx) || log.blockHash !== header.hash || head < block) throw Error('kub-record')
  const receipt = await rpc('eth_getTransactionReceipt',[tx],signal)
  if (receipt.transactionHash !== tx || integer(receipt.status) !== 1 || integer(receipt.blockNumber) !== block ||
      header.hash !== receipt.blockHash || !receipt.logs?.some(same)) throw Error('kub-receipt')
  if (head === block) return { status:'submitted', block,tx }
  const record = {status:'confirmed', block,tx}
  try {
    const call = atBlock(hex(head),signal)
    if (v.kind === 'mint') record.courier = await courierAt(m,call)
    if (v.kind === 'result') record.standing = await standingAt(m,call)
    record.snapshot = head
  } catch { /* Pruned historical state must not invalidate a verified event. */ }
  return record
}
