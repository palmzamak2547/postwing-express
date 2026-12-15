// Offline by default. No API, server credentials, wallet or URLs from a ticket.
import { createReadStream } from 'node:fs'
import { createPublicClient, decodeEventLog, erc20Abi, formatUnits, hashTypedData, http,
  isAddress, zeroAddress } from 'viem'
import { canonical, commit, HASH, SIGNER } from '../chain/protocol.js'
import { passId } from '../public/js/express-core.js'
import { replayMatches, verifyRelayMark } from '../server/express.js'
import { checkMainSeal, verifyMainSeal, verifyMainStamp } from '../server/main-seal.js'
import { solPost } from '../server/sol-post.js'
import { USDT } from '../server/kub-usdt.js'

const object = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const positive = n => Number.isSafeInteger(n) && n > 0
const hash = v => typeof v === 'string' && HASH.test(v)

// A witness signed the preceding ticket. Remove the last mark and restore
// its parent's id. Only runId and manifest change in this EIP-712 message.
// Try both orders because JSON property order is not signed.
function linked(record, typed, seen = new Set()) {
  if (!record.marks) return true
  seen.add(record.id)
  for (const [kind, mark] of Object.entries(record.marks)) {
    if (seen.has(mark.parent)) continue
    const parent = { ...record, id: mark.parent, marks: { ...record.marks } }
    delete parent.marks[kind]
    if (!Object.keys(parent.marks).length) delete parent.marks
    const message = { ...typed.message, runId: parent.id, manifest: commit('main/manifest', parent) }
    if (hashTypedData({ ...typed, message }) === mark.digest &&
        linked(parent, typed, new Set(seen))) return true
  }
  return false
}

async function witnesses(record, seal) {
  if (!Object.hasOwn(record, 'marks')) return true
  if (!object(record.marks) || !Object.keys(record.marks).length) return false
  for (const [kind, mark] of Object.entries(record.marks)) {
    if (!['sol', 'usdt'].includes(kind) || !passId(mark?.parent) || !hash(mark.digest) ||
        typeof mark.address !== 'string' || mark.address.length > 50 ||
        typeof mark.signature !== 'string' || mark.signature.length > 132) return false
    if (kind === 'usdt' && (mark.token !== USDT.address || !positive(mark.block) ||
        !hash(mark.blockHash) || !isAddress(mark.address) || mark.address === zeroAddress)) return false
    if (!await verifyRelayMark(kind, mark.address, mark.signature, mark.digest)) return false
  }
  return linked(record, seal.typedData)
}

function transferFields({ kub, usdt }) {
  if (!object(usdt) || usdt.day !== kub.day || canonical(usdt.token) !== canonical(USDT)) return false
  const t = usdt.transfer
  return t === null || (object(t) && hash(t.tx) && hash(t.blockHash) && positive(t.block) &&
    Number.isSafeInteger(t.logIndex) && t.logIndex >= 0 && positive(t.timestamp) &&
    t.block >= kub.number && t.timestamp >= kub.timestamp &&
    new Date((t.timestamp + 25200) * 1000).toISOString().slice(0, 10) === kub.day &&
    typeof t.amountRaw === 'string' && /^[1-9][0-9]{0,77}$/.test(t.amountRaw) &&
    t.amount === formatUnits(BigInt(t.amountRaw), USDT.decimals))
}

// Only use the pinned mainnet RPC. Read the actual log at the signed index,
// including historical receipts even when today's first transfer has changed.
async function transferReceipt(client, t) {
  const [block, receipt] = await Promise.all([
    client.getBlock({ blockNumber: BigInt(t.block) }),
    client.getTransactionReceipt({ hash: t.tx }),
  ])
  const log = receipt.logs.find(l => l.logIndex === t.logIndex)
  if (block.hash !== t.blockHash || block.number !== BigInt(t.block) || block.timestamp !== BigInt(t.timestamp) ||
      receipt.status !== 'success' || receipt.transactionHash !== t.tx || receipt.blockHash !== block.hash ||
      receipt.blockNumber !== block.number || !log || log.removed || log.transactionHash !== t.tx ||
      log.blockHash !== block.hash || log.blockNumber !== block.number || log.topics.length !== 3 ||
      log.address.toLowerCase() !== USDT.address.toLowerCase() || !hash(log.data)) return false
  try {
    const { eventName, args } = decodeEventLog({ abi: erc20Abi, data: log.data, topics: log.topics, strict: true })
    return eventName === 'Transfer' && args.from !== zeroAddress && args.to !== zeroAddress &&
      args.from !== args.to && args.value === BigInt(t.amountRaw)
  } catch { return false }
}

async function holder(client, mark) {
  const blockNumber = BigInt(mark.block)
  const block = await client.getBlock({ blockNumber })
  if (block.number !== blockNumber || block.hash !== mark.blockHash) return false
  const amount = await client.readContract({ address: USDT.address, abi: erc20Abi, functionName: 'balanceOf',
    args: [mark.address], blockNumber })
  return amount > 0n
}

async function liveChecks({ record, seal, stamp }) {
  const { kub, sol, usdt, marks } = record
  const client = createPublicClient({ cacheTime: 0, transport: http('https://rpc.kubchain.io', {
    fetchOptions: { signal: AbortSignal.timeout(6000), redirect: 'error' }, batch: true, retryCount: 0,
  }) })
  const jobs = {
    kub: async () => {
      const r = await checkMainSeal(record, seal)
      if (!r.valid) return false
      return r.source === 'rpc' && r.checkedByKUB ? true : 'unavailable'
    },
    solana: async () => {
      const fresh = await solPost(kub)
      if (fresh.source !== 'rpc') return 'unavailable'
      return canonical(fresh) === canonical({ ...sol, source: 'rpc' })
    },
  }
  if (usdt.transfer) jobs.usdtReceipt = () => transferReceipt(client, usdt.transfer)
  if (marks?.usdt) jobs.usdtHolder = () => holder(client, marks.usdt)
  if (stamp != null) jobs.kubStamp = async () => {
    const s = await verifyMainStamp({ address: stamp.address, txHash: stamp.txHash, digest: seal.digest })
    if (s.status === 'pending') return 'pending'
    if (s.status === 'offline') return 'unavailable'
    return s.confirmed && (stamp.blockNumber == null || stamp.blockNumber === s.blockNumber)
  }
  return Object.fromEntries(await Promise.all(Object.entries(jobs).map(async ([key, run]) => {
    try {
      const result = await run()
      return [key, result === true ? 'verified' : result === false ? 'invalid' : result]
    } catch { return [key, 'unavailable'] }
  })))
}

export async function checkExpress(ticket, live = false) {
  const invalid = reason => ({ exit: 1, status: 'invalid', reason })
  const { record, seal, stamp } = ticket ?? {}
  if (!passId(record?.id) || !await verifyMainSeal(record, seal)) return invalid('main-seal')
  try {
    if (!transferFields(record)) return invalid('usdt')
    if (record.replay.result?.outcome !== 'win' || !replayMatches(record)) return invalid('replay')
    if (!await witnesses(record, seal)) return invalid('witness')
  } catch { return invalid('record') }
  if (stamp != null && (!object(stamp) || !hash(stamp.txHash) ||
      typeof stamp.address !== 'string' || !isAddress(stamp.address))) return invalid('stamp-format')
  const summary = {
    id: record.id, signer: SIGNER, digest: seal.digest, mode: live ? 'live' : 'offline',
    kubBlock: record.kub.number, solanaSlot: record.sol.slot, replay: 'win',
    guided: record.replay.guided, witnesses: Object.keys(record.marks ?? {}),
    usdtTransfer: !!record.usdt.transfer, stampIncluded: stamp != null,
  }
  if (!live) return { exit: 0, status: 'verified-offline', ...summary }
  const checks = await liveChecks(ticket)
  const values = Object.values(checks)
  const exit = values.includes('invalid') ? 1 : values.every(v => v === 'verified') ? 0 : 3
  return { exit, status: exit === 0 ? 'verified-live' : exit === 1 ? 'invalid' : 'incomplete', ...summary, checks }
}

async function input(file) {
  const chunks = []
  let size = 0
  for await (const chunk of file === '-' ? process.stdin : createReadStream(file)) {
    size += chunk.length
    if (size > 2 * 1024 * 1024) throw Error('oversize')
    chunks.push(chunk)
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const live = args.includes('--live')
  const files = args.filter(arg => arg !== '--live')
  const usage = 'node scripts/check-express.mjs [--live] <ticket.json|->'
  if (args.length === 1 && args[0] === '--help') console.log(usage)
  else if (files.length !== 1 || files[0].startsWith('--') || args.length !== 1 + Number(live)) {
    console.error(usage)
    process.exitCode = 2
  } else {
    try {
      const result = await checkExpress(await input(files[0]), live)
      console.log(JSON.stringify(result, null, 2))
      process.exitCode = result.exit
    } catch {
      console.error('อ่านไฟล์ไม่ได้ กรุณาใช้ JSON แบบ UTF-8 ขนาดไม่เกิน 2 MiB')
      process.exitCode = 2
    }
  }
}
