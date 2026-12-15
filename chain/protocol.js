// Constants and wire format shared by the server signer and offline verifier.
// TARGET is the CREATE address at nonce zero. It is not a deployment receipt.
import { getAddress, hashTypedData, isAddress, keccak256, toHex, zeroAddress } from 'viem'

export const CHAIN_ID = 25925
export const GENESIS = '0x4b96d514cdc1c5575aa1d08d53e93696cbed58ce28c7126acb5ea29e7c898409'
export const RPC = 'https://rpc-testnet.bitkubchain.io'
export const SCAN = 'https://testnet.kubscan.com'
export const DEPLOYER = '0x765E951B4A62edD673D2cF34F24Cdc442CB9B450'
export const SIGNER = '0x20234853898b0d33489d2F1b9a8B40985D4E897c'
export const TARGET = '0xC2aa32209DDa64803BB82BeA5e81Fb12A99323ad'
export const ZERO = '0x' + '00'.repeat(32)
export const HASH = /^0x[0-9a-f]{64}$/
export const DOMAIN = Object.freeze({
  name: 'POSTWING', version: '1', chainId: CHAIN_ID, verifyingContract: TARGET,
})

const fields = spec => Object.freeze(spec.split(' ').map(pair => {
  const [name, type] = pair.split(':')
  return Object.freeze({ name, type })
}))
const stamp = 'blockNumber:uint64 blockHash:bytes32 nonce:bytes32'
export const SCHEMAS = Object.freeze({
  Mint: fields('player:bytes32 recipient:address spec:bytes32 form:uint8 ' + stamp),
  Result: fields('player:bytes32 season:bytes32 matchId:bytes32 score:uint32 won:bool time:uint64 replay:bytes32 uses:bytes32[] ' + stamp),
  Usage: fields('player:bytes32 matchId:bytes32 uses:bytes32[] ' + stamp),
})
const kinds = Object.freeze({ mint: 'Mint', result: 'Result', usage: 'Usage' })

// Use the same recipient checks in the phone review and the issuing service.
export function recipientAddress(input) {
  if (typeof input !== 'string' || !isAddress(input, { strict: true })) throw Error('chain-recipient')
  const address = getAddress(input)
  if ([zeroAddress, TARGET, DEPLOYER, SIGNER].includes(address)) throw Error('chain-recipient')
  return address
}

// The input must already be validated JSON game data. Reject lossy conversions.
export function canonical(value, depth = 0) {
  if (depth > 24) throw Error('chain-depth')
  if (typeof value === 'number' && !Number.isFinite(value)) throw Error('chain-number')
  if (value === null || ['boolean', 'number', 'string'].includes(typeof value)) return JSON.stringify(value)
  if (Array.isArray(value)) {
    if (value.length > 50000 || Object.keys(value).length !== value.length) throw Error('chain-array')
    return '[' + value.map(x => canonical(x, depth + 1)).join(',') + ']'
  }
  if (typeof value !== 'object' || ![null, Object.prototype].includes(Object.getPrototypeOf(value))) throw Error('chain-object')
  return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical(value[k], depth + 1)).join(',') + '}'
}

export function commit(scope, value) {
  return keccak256(toHex('POSTWING/1/' + scope + '/' + canonical(value)))
}

// The usage contract already signs matchId. Bind an entire loan replay
// (including its random receipt ID) inside that value, without a schema fork.
export const loanMatch = replay => 'loan/' + commit('loan',replay)
export function typed(kind, message, target = TARGET) {
  if (!Object.hasOwn(kinds, kind)) throw Error('chain-kind')
  const primaryType = kinds[kind]
  return {
    domain: { ...DOMAIN, verifyingContract: target },
    types: { [primaryType]: SCHEMAS[primaryType] }, primaryType, message,
  }
}

export function isNormalizedAnchor(a) {
  return a && Number.isSafeInteger(a.number) && a.number > 0 && HASH.test(a.hash) && a.hash !== ZERO
}

// Always reconstruct the schema and pin the signer and chain. A presenter cannot
// choose which fields are covered, even if they edit a downloaded receipt.
export function voucherDigest(v, target = TARGET, signer = SIGNER) {
  if (!v || v.signer !== signer || !/^0x[0-9a-f]{128}1[bc]$/.test(v.signature)) throw Error('chain-signature')
  // Match OpenZeppelin ECDSA.recover's low-s rule, including offline checks.
  const s = BigInt('0x' + v.signature.slice(66, 130))
  if (s === 0n || s > 0x7fffffffffffffffffffffffffffffff5d576e7357a4501ddfe92f46681b20a0n) throw Error('chain-s')
  const data = v.typedData
  const msg = data.message
  const clean = typed(v.kind, msg, target)
  const fields = clean.types[clean.primaryType]
  if (canonical(data) !== canonical(clean) || Object.keys(msg).length !== fields.length ||
      !fields.every(f => Object.hasOwn(msg, f.name))) throw Error('chain-schema')
  for (const { name, type } of fields) {
    const value = msg[name]
    // Require the issuer's exact wire types. Some EIP-712 encoders coerce
    // strings to numbers or booleans, which can mislead a receipt viewer.
    if (type === 'bytes32' && (typeof value !== 'string' || !HASH.test(value))) throw Error('chain-hash')
    if (type === 'address' && recipientAddress(value) !== value) throw Error('chain-recipient')
    if (type === 'bool' && typeof value !== 'boolean') throw Error('chain-bool')
    if (type.startsWith('uint') && (!Number.isSafeInteger(value) || value < 0)) throw Error('chain-integer')
    if (type === 'bytes32[]' && (!Array.isArray(value) || value.length > 16 ||
        value.some(x => typeof x !== 'string' || !HASH.test(x)))) throw Error('chain-uses')
  }
  if (v.anchor !== null) {
    const a = v.anchor
    if (!isNormalizedAnchor(a) || a.hash !== msg.blockHash || a.number !== msg.blockNumber ||
        a.url !== SCAN + '/block/' + a.number || a.seed !== parseInt(a.hash.slice(2, 10), 16) ||
        !Number.isSafeInteger(a.timestamp) || a.timestamp <= 0 ||
        a.day !== new Date((a.timestamp + 25200) * 1000).toISOString().slice(0, 10)) throw Error('chain-block')
  } else if (msg.blockHash !== ZERO || msg.blockNumber !== 0) throw Error('chain-block')
  if (v.kind === 'mint' && v.tokenId !== msg.nonce) throw Error('chain-token')
  const digest = hashTypedData(clean)
  if (digest !== v.digest) throw Error('chain-digest')
  return digest
}
