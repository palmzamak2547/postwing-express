// Node 24 only. Call from an authenticated server route *after* loading the
// authoritative forged/evolved unit or re-simulating a stored match.
import {
  createPublicClient, createWalletClient, defineChain, encodePacked,
  getContractAddress, hashTypedData, http, keccak256, parseAbi,
  parseEther, recoverAddress,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import {
  CHAIN_ID, DEPLOYER, HASH, RPC, SCAN, SIGNER, TARGET, ZERO,
  commit, isNormalizedAnchor, recipientAddress, typed, voucherDigest,
} from './protocol.js'
import { contractOnline, dayLabel, kubAnchor, kubRecover } from './rpc.js'
export { kubAnchor, commit }

export const chain = defineChain({
  id: CHAIN_ID, name: 'KUB Testnet',
  nativeCurrency: { name: 'Test KUB', symbol: 'tKUB', decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
  blockExplorers: { default: { name: 'KUB Scan', url: SCAN } },
})
const publicTransport = () => http(RPC, { retryCount: 0, timeout: 3000 })
const reader = () => createPublicClient({ chain, transport: publicTransport() })
const method = { mint: 'mint', result: 'record', usage: 'credit' }
const abi = parseAbi([
  'struct Mint { bytes32 player; address recipient; bytes32 spec; uint8 form; uint64 blockNumber; bytes32 blockHash; bytes32 nonce; }',
  'struct Result { bytes32 player; bytes32 season; bytes32 matchId; uint32 score; bool won; uint64 time; bytes32 replay; bytes32[] uses; uint64 blockNumber; bytes32 blockHash; bytes32 nonce; }',
  'struct Usage { bytes32 player; bytes32 matchId; bytes32[] uses; uint64 blockNumber; bytes32 blockHash; bytes32 nonce; }',
  'function mint(Mint m, bytes signature)',
  'function record(Result r, bytes signature)',
  'function credit(Usage u, bytes signature)',
  'function stamped(bytes32) view returns (uint64)',
  'event Stamped(bytes32 indexed nonce, bytes32 indexed digest)',
])

function keyFor(value, address) {
  try {
    if (/^0x[0-9a-fA-F]{64}$/.test(value)) {
      const account = privateKeyToAccount(value)
      if (account.address === address) return account
    }
  } catch { /* Do not propagate errors containing secret key material. */ }
  return null
}

function id(label, value) {
  if (Number.isSafeInteger(value)) value = String(value)
  if (typeof value !== 'string' || !value.trim() || value.length > 256) throw Error('chain-' + label)
  return commit(label, value)
}

function commitment(scope, data) {
  if (typeof data === 'string' && HASH.test(data) && data !== ZERO) return data
  if (!data || (typeof data !== 'object' && typeof data !== 'string')) throw Error('chain-' + scope)
  return commit(scope, data)
}

function credits(values) {
  if (!Array.isArray(values) || values.length > 16 || !values.every(x => typeof x === 'string' && HASH.test(x) && x !== ZERO)) {
    throw Error('chain-uses')
  }
  return [...new Set(values)].sort()
}

export function messageFor(kind, data, anchor) {
  const player = id('player', data.player)
  const stamp = { blockNumber: anchor?.number ?? 0, blockHash: anchor?.hash ?? ZERO }
  if (kind === 'mint') {
    const recipient = recipientAddress(data.recipient)
    const spec = commitment('spec', data.spec)
    const form = data.form ?? 0
    if (form !== 0 && form !== 1) throw Error('chain-form')
    const nonce = keccak256(encodePacked(['bytes32', 'bytes32', 'uint8'], [player, spec, form]))
    return { player, recipient, spec, form, ...stamp, nonce }
  }
  if (!['result', 'usage'].includes(kind)) throw Error('chain-kind')
  const matchId = id('match', data.match)
  const uses = credits(data.uses ?? [])
  const nonce = keccak256(encodePacked(['string', 'bytes32'], [kind, matchId]))
  if (kind === 'usage') {
    if (!uses.length) throw Error('chain-uses')
    return { player, matchId, uses, ...stamp, nonce }
  }
  const { score, won, time = Date.now() } = data
  if (!Number.isSafeInteger(score) || score < 0 || score > 4294967295 || typeof won !== 'boolean' ||
      !Number.isSafeInteger(time) || time < 1) throw Error('chain-result')
  const season = id('season', data.season)
  const replay = commitment('replay', data.replay)
  return { player, season, matchId, score, won, time, replay, uses, ...stamp, nonce }
}

function header(a) {
  if (!a) return null
  if (!isNormalizedAnchor(a) || !Number.isSafeInteger(a.timestamp) || a.timestamp <= 0) throw Error('chain-block')
  return {
    day: dayLabel(a.timestamp), number: a.number, hash: a.hash, timestamp: a.timestamp,
    seed: parseInt(a.hash.slice(2, 10), 16), url: SCAN + '/block/' + a.number,
  }
}

async function issue(env, kind, data) {
  const account = keyFor(env.POSTWING_PROOF_KEY, SIGNER)
  if (!account) throw Error('chain-signer-offline')
  const anchor = header(data.anchor === undefined ? await kubAnchor() : data.anchor)
  const typedData = typed(kind, messageFor(kind, data, anchor))
  const signature = await account.signTypedData(typedData)
  const digest = hashTypedData(typedData)
  const checkedByKUB = await kubRecover(digest, signature, anchor)
  return {
    status: 'signed', kind, signer: SIGNER, typedData, digest, signature, anchor, checkedByKUB,
    ...(kind === 'mint' ? { tokenId: typedData.message.nonce } : {}),
  }
}

export const sealMint = (env, data) => issue(env, 'mint', data)
export const sealResult = (env, data) => issue(env, 'result', data)
export const sealUsage = (env, data) => issue(env, 'usage', data)

export async function verifyVoucher(v) {
  try {
    const hash = voucherDigest(v)
    return (await recoverAddress({ hash, signature: v.signature })) === SIGNER
  } catch { return false }
}

export async function kubStatus(env = process.env) {
  const [ready, anchor] = await Promise.all([contractOnline(), kubAnchor()])
  return {
    chainId: CHAIN_ID, signer: SIGNER, target: TARGET, contract: ready ? TARGET : null,
    ready, anchor, canSign: !!keyFor(env.POSTWING_PROOF_KEY, SIGNER),
    canRelay: ready && !!keyFor(env.POSTWING_KUB_KEY, DEPLOYER),
  }
}

const reserve = parseEther('0.15')
const maxCharge = parseEther('0.018')
const pending = reason => ({ status: 'signed', reason })

// An event and a canonical success receipt are required before saying "minted".
// Pending is an explicit state, so a slow node never creates a fake success.
async function confirmed(client, v) {
  const nonce = v.typedData.message.nonce
  const height = await client.readContract({ address: TARGET, abi, functionName: 'stamped', args: [nonce] })
  if (!height) return null
  const [event] = await client.getLogs({
    address: TARGET, event: abi.find(e => e.name === 'Stamped'),
    args: { nonce, digest: v.digest }, fromBlock: height, toBlock: height, strict: true,
  })
  if (!event || event.removed) return pending('nonce-used')
  const tx = event.transactionHash, url = SCAN + '/tx/' + tx
  const [r, b, head] = await Promise.all([
    client.getTransactionReceipt({ hash: tx }), client.getBlock({ blockNumber: height }),
    client.getBlockNumber({ cacheTime: 0 }),
  ])
  if (r.status !== 'success' || r.blockHash !== b.hash || event.blockHash !== b.hash) return pending('recheck')
  return { status: head > height ? 'confirmed' : 'submitted', tx, url, block: Number(height) }
}

let active = false
export async function relay(env, v) {
  if (!await verifyVoucher(v)) throw Error('chain-invalid-voucher')
  if (!await contractOnline()) return pending('no-contract')
  if (active) return pending('busy')
  active = true
  let tx
  try {
    const client = reader()
    const previous = await confirmed(client, v)
    if (previous) return previous
    const account = keyFor(env.POSTWING_KUB_KEY, DEPLOYER)
    if (!account || getContractAddress({ from: account.address, nonce: 0n }) !== TARGET) return pending('no-relay')
    const [id, balance, gasPrice] = await Promise.all([
      client.getChainId(), client.getBalance({ address: account.address, blockTag: 'pending' }), client.getGasPrice(),
    ])
    if (id !== CHAIN_ID) return pending('wrong-network')
    const request = {
      account, address: TARGET, abi, functionName: method[v.kind],
      args: [v.typedData.message, v.signature], gasPrice, type: 'legacy',
    }
    const gas = (await client.estimateContractGas(request)) * 112n / 100n + 5000n
    if (gasPrice * gas > maxCharge || balance - gasPrice * gas < reserve) return pending('low-gas')
    const wallet = createWalletClient({ account, chain, transport: publicTransport() })
    tx = await wallet.writeContract({ ...request, gas })
    // One bounded receipt check after the normal one-second KUB block interval.
    await new Promise(resolve => setTimeout(resolve, 2250))
    return await confirmed(client, v) ?? { status: 'submitted', tx, url: SCAN + '/tx/' + tx }
  } catch {
    return tx ? { status: 'submitted', tx, url: SCAN + '/tx/' + tx } : pending('rpc')
  } finally { active = false }
}
