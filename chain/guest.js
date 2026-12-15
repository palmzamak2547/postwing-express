// This module is lazy-loaded. It never retains a private key in local storage
// or serializes one in plaintext. Web3 Secret Storage v3, PBKDF2 + AES-CTR.
import { secp256k1 } from '@noble/curves/secp256k1'
import { keccak_256 } from '@noble/hashes/sha3'
import { bytesToHex, hexToBytes } from '@noble/hashes/utils'
import { getAddress, recoverAddress } from 'viem'
import { SIGNER, voucherDigest, commit, loanMatch } from './protocol.js'
import { kubRecover, kubRecord } from './rpc.js'
export { recipientAddress } from './protocol.js'

const iterations = 600000
const random = n => crypto.getRandomValues(new Uint8Array(n))
function addressOf(key) {
  const pub = secp256k1.getPublicKey(key, false)
  return getAddress('0x' + bytesToHex(keccak_256(pub.subarray(1)).subarray(12)))
}
async function derive(passphrase, salt) {
  if (typeof passphrase !== 'string' || passphrase.trim().length < 10 || passphrase.length > 1024) throw Error('wallet-passphrase')
  const raw = new TextEncoder().encode(passphrase)
  try {
    const base = await crypto.subtle.importKey('raw', raw, 'PBKDF2', false, ['deriveBits'])
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, 256))
  } finally { raw.fill(0) }
}
async function crypt(method, key, iv, data) {
  const aes = await crypto.subtle.importKey('raw', key.subarray(0, 16), 'AES-CTR', false, [method])
  return new Uint8Array(await crypto.subtle[method]({ name: 'AES-CTR', counter: iv, length: 128 }, aes, data))
}
const mac = (derived, ciphertext) => keccak_256.create().update(derived.subarray(16)).update(ciphertext).digest()
function exactHex(value, bytes) {
  if (typeof value !== 'string' || value.length !== bytes * 2 || !/^[0-9a-f]+$/i.test(value)) throw Error('wallet-file')
  return hexToBytes(value)
}
export async function createGuest(passphrase) {
  const salt = random(32), iv = random(16)
  const derived = await derive(passphrase, salt)
  let key
  try {
    key = secp256k1.utils.randomPrivateKey()
    const address = addressOf(key)
    const ciphertext = await crypt('encrypt', derived, iv, key)
    const file = {
      version: 3, id: crypto.randomUUID(), address: address.slice(2).toLowerCase(),
      crypto: {
        cipher: 'aes-128-ctr', cipherparams: { iv: bytesToHex(iv) }, ciphertext: bytesToHex(ciphertext),
        kdf: 'pbkdf2', kdfparams: { c: iterations, dklen: 32, prf: 'hmac-sha256', salt: bytesToHex(salt) },
        mac: bytesToHex(mac(derived, ciphertext)),
      },
    }
    return { address, json: JSON.stringify(file), filename: 'POSTWING-testnet-' + file.address + '.json' }
  } finally { key?.fill(0); derived.fill(0) }
}

// Accept only POSTWING's own bounded profile. Do not trust a file's KDF work
// factor, address label or IV. The label must match the decrypted key.
export async function recoverGuest(json, passphrase) {
  if (typeof json !== 'string' || json.length > 4096) throw Error('wallet-file')
  const file = JSON.parse(json)
  const box = file?.crypto, kdf = box?.kdfparams
  if (file?.version !== 3 || box?.cipher !== 'aes-128-ctr' || box?.kdf !== 'pbkdf2' ||
      kdf?.dklen !== 32 || kdf?.prf !== 'hmac-sha256' || kdf?.c !== iterations ||
      !/^[0-9a-f]{40}$/.test(file.address)) throw Error('wallet-file')
  const iv = exactHex(box.cipherparams?.iv, 16), ciphertext = exactHex(box.ciphertext, 32)
  const expected = exactHex(box.mac, 32), salt = exactHex(kdf.salt, 32)
  const derived = await derive(passphrase, salt)
  let key
  try {
    const actual = mac(derived, ciphertext)
    let mismatch = 0
    for (let i = 0; i < 32; i++) mismatch |= expected[i] ^ actual[i]
    if (mismatch !== 0) throw Error('wallet-unlock')
    key = await crypt('decrypt', derived, iv, ciphertext)
    const address = addressOf(key)
    if (address.slice(2).toLowerCase() !== file.address) throw Error('wallet-unlock')
    return address
  } finally { key?.fill(0); derived.fill(0) }
}

// These predicates concern the signed fields only. Ledger ownership still
// requires an independently checked successful transaction on the testnet.
export async function verifyVoucher(v) {
  try {
    const hash = voucherDigest(v)
    return (await recoverAddress({ hash, signature: v.signature })) === SIGNER
  } catch { return false }
}
export async function verifyOnKUB(v) {
  return await verifyVoucher(v) && kubRecover(v.digest, v.signature, v.anchor)
}

export async function readRecord(v) {
  if (!await verifyVoucher(v)) throw Error('chain-invalid-voucher')
  return kubRecord(v)
}

// The signed receipt commits to the public design or the complete match.
// Never show an unrelated portrait or enable replay for a mismatched file.
export async function verifyPayload(v, payload) {
  if (!await verifyVoucher(v) || !payload) return false
  const msg = v.typedData.message
  try {
    if (v.kind === 'mint') {
      return !!payload.unit && typeof payload.creator === 'string' &&
        commit('player', payload.creator) === msg.player && commit('spec', payload) === msg.spec
    }
    if (v.kind === 'usage') {
      return typeof payload.pid==='string' && /^[0-9a-f]{32}$/.test(payload.pid) &&
        typeof payload.source==='string' && /^[0-9a-f]{32}$/.test(payload.source) &&
        [payload.creator,payload.borrower].every(id=>typeof id==='string' && /^[A-Z0-9]{10}$/.test(id)) &&
        payload.creator!==payload.borrower && commit('player',payload.borrower)===msg.player &&
        msg.uses.length===1 && msg.uses[0]===payload.token &&
        !!payload.config?.helper && payload.config?.stage?.mode==='campaign' &&
        Array.isArray(payload.inputs) && !!payload.result &&
        commit('match',loanMatch(payload)) === msg.matchId
    }
    if (v.kind === 'result') {
      return !!payload.config && !!payload.result && Array.isArray(payload.inputs) &&
        (payload.result.outcome === 'win') === msg.won && commit('replay', payload) === msg.replay
    }
  } catch { /* Unserializable or malformed data. */ }
  return false
}

// Public record identifiers are useful only when the typed message binds
// them. In particular, never apply an unsigned season label to a result.
export async function verifyReceipt(v, { pid, owner, season, payload } = {}) {
  if (!(payload ? await verifyPayload(v, payload) : await verifyVoucher(v))) return false
  const msg = v.typedData.message
  if (pid != null && v.kind !== 'mint') {
    if (typeof pid!=='string') return false
    if (v.kind==='usage' && payload ? payload.pid!==pid : commit('match',pid)!==msg.matchId) return false
  }
  if (owner != null && (typeof owner !== 'string' || commit('player', owner) !== msg.player)) return false
  if (season != null && (typeof season !== 'string' || commit('season', season) !== msg.season)) return false
  return true
}

// A portable receipt can include the matching design or replay. Do not accept
// a relay/transaction claim from disk or load any URL embedded in the file.
export async function readPortableReceipt(json) {
  if (typeof json !== 'string' || json.length > 262144) throw Error('wallet-file')
  const {kind,signer,typedData,digest,signature,anchor,tokenId,evidence} = JSON.parse(json)
  const voucher = {kind,signer,typedData,digest,signature,anchor,tokenId}
  const data = {voucher}
  let payload
  if (evidence != null) {
    if (evidence.version !== 1) throw Error('wallet-file')
    if (kind === 'mint') payload = data.spec = evidence.spec
    else if (kind === 'result') {
      payload = data.match = evidence.match
      data.owner = evidence.owner
      data.season = evidence.season
    }
    if (kind === 'usage' && evidence.match!=null) payload = data.match = evidence.match
    if (kind !== 'mint') data.pid = evidence.pid
    if (kind !== 'usage' && !payload) throw Error('wallet-file')
  }
  if (!await verifyReceipt(voucher,{pid:data.pid, owner:data.owner, season:data.season, payload})) {
    throw Error('wallet-proof')
  }
  return data
}
