import { createHash } from 'node:crypto'
import { ed25519 } from '@noble/curves/ed25519'
import { base58 } from '@scure/base'
import archive from '../docs/evidence/sol-post-2026-12-15.json' with { type: 'json' }

const GENESIS = '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d'
const RPCS = ['https://api.mainnet.solana.com', 'https://solana-rpc.publicnode.com']
const finalized = { commitment: 'finalized' }
const header = { ...finalized, transactionDetails: 'none', rewards: false, maxSupportedTransactionVersion: 0 }
const positive = n => Number.isSafeInteger(n) && n > 0
const validKub = k => positive(k?.number) && positive(k.timestamp) &&
  (k.chainId === undefined || k.chainId === 96) &&
  typeof k.hash === 'string' && /^0x(?!0{64})[0-9a-f]{64}$/i.test(k.hash)
const keyOf = k => [k.number, k.timestamp, k.hash.toLowerCase()].join('|')
const explorer = slot => 'https://explorer.solana.com/block/' + slot

function decode(value, size) {
  if (typeof value !== 'string' || value.length < size || value.length > Math.ceil(size * 1.37)) throw Error('sol-base58')
  const bytes = base58.decode(value)
  if (bytes.length !== size) throw Error('sol-size')
  return bytes
}

// Verify only the exact server-issued UTF-8 challenge. Expiry, player, nonce
// consumption and the corresponding KUB/Solana digest belong to the caller.
export function verifySolMessage(address, message, signature) {
  try {
    if (typeof message !== 'string' || !message || message.length > 4096 || !message.isWellFormed()) return false
    const key = decode(address, 32)
    const sig = signature instanceof Uint8Array ? signature :
      typeof signature === 'string' && /^0x[0-9a-fA-F]{128}$/.test(signature)
        ? Buffer.from(signature.slice(2), 'hex') : decode(signature, 64)
    return sig.length === 64 && ed25519.verify(sig, Buffer.from(message, 'utf8'), key, { zip215: false })
  } catch { return false }
}

function digestOf(kub, sol) {
  const text = ['POSTWING/SOL-POST/1', 96, keyOf(kub), GENESIS, sol.slot, sol.blockhash,
    sol.blockTime, sol.parentSlot, sol.previousBlockhash, sol.parentTime].join('|')
  return '0x' + createHash('sha256').update(text, 'utf8').digest('hex')
}

// Structural consistency for server-read evidence. This does not authenticate
// a client-supplied header. Bind the digest to the ticket or reread the RPC.
export function validSolPost(kub, sol) {
  try {
    if (!validKub(kub) || sol?.network !== 'mainnet-beta' || sol.genesisHash !== GENESIS ||
        !['archive', 'rpc'].includes(sol.source) || sol.url !== explorer(sol.slot) ||
        (sol.source === 'archive' && keyOf(kub) !== keyOf(archive.kub)) ||
        ![sol.slot, sol.parentSlot, sol.blockTime, sol.parentTime].every(positive) ||
        sol.parentSlot >= sol.slot || sol.parentTime >= kub.timestamp || sol.blockTime < kub.timestamp ||
        sol.blockhash === sol.previousBlockhash) return false
    for (const hash of [sol.blockhash, sol.previousBlockhash]) {
      if (!decode(hash, 32).some(Boolean)) return false
    }
    const digest = digestOf(kub, sol)
    return sol.digest === digest && sol.seed === parseInt(digest.slice(2, 10), 16)
  } catch { return false }
}

function evidence(kub, genesisHash, parent, block, source) {
  if (block.parentSlot !== parent.slot || block.previousBlockhash !== parent.blockhash ||
      !positive(parent.blockHeight) || block.blockHeight !== parent.blockHeight + 1) throw Error('sol-parent')
  const { slot, blockhash, blockTime, parentSlot, previousBlockhash } = block
  const post = { network: 'mainnet-beta', genesisHash, slot, blockhash, blockTime, parentSlot,
    previousBlockhash, parentTime: parent.blockTime, url: explorer(slot), source }
  post.digest = digestOf(kub, post)
  post.seed = parseInt(post.digest.slice(2, 10), 16)
  if (!validSolPost(kub, post)) throw Error('sol-evidence')
  return Object.freeze(post)
}

function reader(fetcher, url, signal) {
  return async (method, params = []) => {
    const res = await fetcher(url, {
      method: 'POST', signal, redirect: 'error', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    })
    if (!res.ok) throw Error('sol-http')
    const json = await res.json()
    if (json?.jsonrpc !== '2.0' || json.id !== 1) throw Error('sol-response')
    // A skipped slot has no header. Do not treat generic errors as skipped.
    if (method === 'getBlockTime' && json.error?.code === -32007) return null
    if (json.error || json.result === undefined) throw Error('sol-rpc')
    return json.result
  }
}

async function blockAt(rpc, slot) {
  if (!positive(slot)) throw Error('sol-slot')
  const b = await rpc('getBlock', [slot, header])
  if (!positive(b?.blockTime) || !positive(b.parentSlot) || b.parentSlot >= slot) throw Error('sol-header')
  return { ...b, slot }
}

async function timeAt(rpc, slot) {
  if (!positive(slot)) throw Error('sol-slot')
  let blockTime = await rpc('getBlockTime', [slot])
  if (blockTime === null) {
    const slots = await rpc('getBlocksWithLimit', [slot, 1, finalized])
    if (!Array.isArray(slots) || slots.length !== 1 || !positive(slots[0]) || slots[0] <= slot) throw Error('sol-gap')
    slot = slots[0]
    blockTime = await rpc('getBlockTime', [slot])
  }
  if (!positive(blockTime)) throw Error('sol-time')
  return { slot, blockTime }
}

// Interpolate using the observed rate. Only an adjacent pair straddling
// the timestamp counts, even when many slots share one second or skip.
async function locate(rpc, target) {
  const head = await rpc('getSlot', [finalized])
  if (!positive(head)) throw Error('sol-head')
  // Avoid reading at the live edge on load-balanced public nodes.
  let hi = await timeAt(rpc, head - 12), lo = 0, rate = 4.6
  if (hi.blockTime < target) throw Error('sol-stale')
  for (let i = 0; i < 14; i++) {
    const guess = hi.slot - Math.round((hi.blockTime - target + 0.5) * rate)
    const slot = Math.min(hi.slot - 1, Math.max(lo + 1, guess))
    const b = await timeAt(rpc, slot)
    if (b.slot > hi.slot || b.blockTime > hi.blockTime) throw Error('sol-order')
    if (b.slot === hi.slot) {
      // The slot directly before hi has been skipped. Follow its real parent.
      const child = await blockAt(rpc, hi.slot)
      const parent = await blockAt(rpc, child.parentSlot)
      if (parent.blockTime < target) return [parent, child]
      hi = parent
      continue
    }
    if (hi.blockTime - b.blockTime > 2) rate = (hi.slot - b.slot) / (hi.blockTime - b.blockTime)
    if (b.blockTime < target) lo = b.slot
    else hi = b
    if (hi.slot === lo + 1) return Promise.all([blockAt(rpc, lo), blockAt(rpc, hi.slot)])
  }
  throw Error('sol-search')
}

async function readPost(kub, pinned, fetcher) {
  for (const url of RPCS) {
    try {
      const rpc = reader(fetcher, url, AbortSignal.timeout(pinned ? 1300 : 4000))
      const [genesis, [parent, block]] = await Promise.all([
        rpc('getGenesisHash'),
        pinned ? Promise.all([blockAt(rpc, archive.parent.slot), blockAt(rpc, archive.block.slot)]) :
          locate(rpc, kub.timestamp),
      ])
      const result = evidence(kub, genesis, parent, block, 'rpc')
      if (!pinned || result.digest === pinned.digest) return result
    } catch { /* retry on an independent fixed endpoint */ }
  }
  if (pinned) return pinned
  throw Error('sol-unavailable')
}

// Coalesce a day's requests. An outage never changes the route or silently
// reuses yesterday's pair. Retry temporary failure or archive use after 30s.
export function buildSolPost({ fetcher = globalThis.fetch, clock = Date.now } = {}) {
  let last
  return async kub => {
    if (!validKub(kub)) throw Error('sol-unavailable')
    const key = keyOf(kub)
    if (last?.key === key && clock() < last.expires) return last.value
    const pinned = key === keyOf(archive.kub) ?
      evidence(kub, archive.genesisHash, archive.parent, archive.block, 'archive') : null
    const entry = { key, expires: clock() + 30_000 }
    entry.value = readPost({ ...kub }, pinned, fetcher).then(post => {
      if (post.source === 'rpc') entry.expires = Infinity
      return post
    })
    last = entry
    return entry.value
  }
}

export const solPost = buildSolPost()
