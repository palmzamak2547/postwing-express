import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDecipheriv, pbkdf2Sync, randomUUID } from 'node:crypto'
import { getContractAddress, keccak256, toHex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { DEPLOYER, DOMAIN, TARGET, ZERO, canonical, commit } from './protocol.js'
import { dayStart, dayLabel, locateAnchor } from './rpc.js'
import { messageFor, sealMint } from './server.js'
import {
  hasWallet, connectWallet, createGuest, recoverGuest, isRecipient,
  transactionURL, blockURL, verifyVoucher, recipientAddress,
} from '../public/js/wallet.js'

test('published domain and checksummed target derive from the new testnet deployer', () => {
  assert.equal(DOMAIN.chainId, 25925)
  assert.equal(getContractAddress({ from: DEPLOYER, nonce: 0n }), TARGET)
  assert.equal(DOMAIN.verifyingContract, TARGET)
})

test('canonical records ignore field order, retain array order and reject lossy values', () => {
  const a = { unit: 'ไปรษณีย์', map: { z: false, a: 2 }, slots: ['x', 'y'] }
  const b = { map: { a: 2, z: false }, slots: ['x', 'y'], unit: 'ไปรษณีย์' }
  assert.equal(commit('spec', a), commit('spec', b))
  assert.notEqual(commit('spec', a), commit('replay', a))
  assert.notEqual(commit('spec', a), commit('spec', { ...a, slots: ['y', 'x'] }))
  for (const bad of [NaN, undefined, BigInt(9), {}, new Date(), [1, , 3]]) {
    if (bad && typeof bad === 'object' && !(bad instanceof Date) && !Array.isArray(bad)) bad.self = bad
    assert.throws(() => canonical(bad))
  }
})

test('nonces scope mint to creator, immutable DNA and form, never the retry address', async () => {
  const d = { player: 'p', spec: { courier: 'Pip' }, recipient: '0x' + '34'.repeat(20) }
  const sign = patch => messageFor('mint', { ...d, ...patch }, null)
  const first = sign({})
  assert.equal(first.nonce, sign({ recipient: '0x' + '56'.repeat(20) }).nonce)
  assert.notEqual(first.nonce, sign({ player: 'q' }).nonce)
  assert.notEqual(first.nonce, sign({ form: 1 }).nonce)
  for (const bad of [{ form: 2 }, { player: '' }, { recipient: DEPLOYER }, { recipient: TARGET },
    { recipient: '0x' + '0'.repeat(40) }, { spec: undefined }, { recipient: '☁' }]) assert.throws(() => sign(bad))
  await assert.rejects(sealMint({}, d), /chain-signer-offline/)
  assert.equal(await verifyVoucher({}), false)
})

test('competitive facts reject impossible score, malformed outcome and oversized usage list', () => {
  const d = { player: 'a', season: 12, match: 'x', score: 1100, won: false, replay: { taps: [5] }, time: 1200 }
  const result = patch => messageFor('result', { ...d, ...patch }, null)
  const a = result({})
  assert.equal(a.nonce, result({ score: 1130 }).nonce)
  assert.notEqual(a.nonce, result({ match: 'y' }).nonce)
  assert.equal(a.blockHash, ZERO)
  for (const bad of [{ score: -1 }, { score: 0x100000000 }, { score: '1' }, { time: 0 },
    { won: 1 }, { match: '' }, { uses: [ZERO] }, { uses: Array(17).fill(a.nonce) }]) assert.throws(() => result(bad))
})

test('Bangkok calendar rolls over at 17:00 UTC, independent of host locale', () => {
  const now = Date.parse('2026-12-14T17:00:00Z')
  assert.equal(dayStart(now), 1797267600)
  assert.equal(dayLabel(dayStart(now - 1)), '2026-12-14')
  assert.equal(dayLabel(dayStart(now)), '2026-12-15')
  assert.equal(dayStart(now + 86399999), dayStart(now))
  assert.equal(dayStart(now + 86400000), dayStart(now) + 86400)
})

test('daily anchor finds the first eligible block through skipped seconds and longer pauses', async () => {
  const start = 1797267600, hash = n => keccak256(toHex(n))
  for (const skip of [0, 1, 2, 3, 99, 3600, 7200]) {
    let reads = 0
    const read = async n => {
      reads++
      if (n === 'latest') n = 49820
      const timestamp = start + n - 41100 + (n < 41100 ? 0 : skip)
      return { number: n, timestamp, hash: hash(n), parentHash: hash(n - 1) }
    }
    const anchor = await locateAnchor(start, read)
    assert.equal(anchor.number, 41100)
    assert.equal(anchor.hash, hash(41100))
    assert.equal(anchor.seed, parseInt(anchor.hash.slice(2, 10), 16))
    assert.equal(anchor.url, blockURL(anchor.number))
    assert(reads <= 26)
  }
  await assert.rejects(locateAnchor(start, async () => ({ number: 3300, timestamp: start - 60 })), /kub-stale/)
  await assert.rejects(locateAnchor(start, async () => ({ number: 3300, timestamp: start })), /kub-too-fresh/)
})

test('wallet stays opt-in and refuses silent account or network changes', async t => {
  const initial = globalThis.ethereum
  t.after(() => { if (initial === undefined) delete globalThis.ethereum; else globalThis.ethereum = initial })
  assert.equal(hasWallet(), false)
  await assert.rejects(connectWallet(), /wallet-missing/)
  const addr = '0x' + '22'.repeat(20)
  assert(isRecipient(addr))
  assert(!isRecipient('0x' + '00'.repeat(20)))
  assert(!isRecipient('javascript:alert(1)'))
  assert.equal(await recipientAddress(addr), addr)
  await assert.rejects(recipientAddress(TARGET.toLowerCase()), /chain-recipient/)
  await assert.rejects(recipientAddress(DEPLOYER), /chain-recipient/)
  await assert.rejects(recipientAddress('0x' + '00'.repeat(20)), /chain-recipient/)
  assert.equal(transactionURL('bad'), null)
  assert.equal(blockURL(-1), null)
  const sent = []
  let id = 1, after = addr, mode = 'add'
  globalThis.ethereum = { request: async ({ method, params }) => {
    sent.push(method)
    if (method === 'eth_requestAccounts') return [addr]
    if (method === 'eth_accounts') return [after]
    if (method === 'eth_chainId') return '0x' + id.toString(16)
    if (method === 'wallet_switchEthereumChain') throw Object.assign(Error('switch-failed'), { code: mode === 'reject' ? 4001 : 4902 })
    if (method === 'wallet_addEthereumChain') {
      assert.equal(params[0].nativeCurrency.symbol, 'tKUB')
      if (mode === 'add') id = Number(params[0].chainId)
      return null
    }
    throw Error('unexpected request')
  } }
  assert.equal(hasWallet(), true)
  assert.equal(sent.length, 0)
  assert.equal(await connectWallet(), addr)
  assert.equal(id, 25925)
  after = '0x' + '11'.repeat(20)
  await assert.rejects(connectWallet(), /wallet-changed/)
  id = 1
  mode = 'reject'
  await assert.rejects(connectWallet(), /switch-failed/)
  mode = 'wrong'
  await assert.rejects(connectWallet(), /wallet-network/)
  assert(!sent.some(method => /sign|transaction/i.test(method)))
})

test('portable encrypted backup restores via browser and independent Node AES-CTR implementation', async () => {
  const password = 'ตราไปรษณีย์-' + randomUUID()
  const item = await createGuest(password)
  assert.match(item.filename, /^POSTWING-testnet-[0-9a-f]{40}\.json$/)
  assert(!item.json.includes(password))
  assert.equal(await recoverGuest(item.json, password), item.address)
  const file = JSON.parse(item.json), box = file.crypto, kdf = box.kdfparams
  assert.equal(file.version, 3)
  assert.equal(kdf.c, 600000)
  const key = pbkdf2Sync(password, Buffer.from(kdf.salt, 'hex'), kdf.c, 32, 'sha256')
  const ciphertext = Buffer.from(box.ciphertext, 'hex')
  const aes = createDecipheriv(box.cipher, key.subarray(0, 16), Buffer.from(box.cipherparams.iv, 'hex'))
  const plain = Buffer.concat([aes.update(ciphertext), aes.final()])
  try {
    assert.equal(keccak256(Buffer.concat([key.subarray(16), ciphertext])), '0x' + box.mac)
    assert.equal(privateKeyToAccount(toHex(plain)).address, item.address)
    assert(!item.json.includes(plain.toString('hex')))
  } finally { key.fill(0); plain.fill(0) }
})

test('wrong passwords, relabeled addresses, changed IV/MAC and unbounded KDF work are rejected', async () => {
  const password = randomUUID()
  await assert.rejects(createGuest('weak'), /wallet-passphrase/)
  const { json } = await createGuest(password)
  const mutate = fn => { const body = JSON.parse(json); fn(body); return JSON.stringify(body) }
  await assert.rejects(recoverGuest(json, password + '!'), /wallet-unlock/)
  await assert.rejects(recoverGuest(mutate(f => { f.crypto.kdfparams.c = 999999999 }), password), /wallet-file/)
  await assert.rejects(recoverGuest(mutate(f => { f.address = '00'.repeat(20) }), password), /wallet-unlock/)
  await assert.rejects(recoverGuest(mutate(f => { f.crypto.cipherparams.iv = '00'.repeat(16) }), password), /wallet-unlock/)
  await assert.rejects(recoverGuest(mutate(f => { f.crypto.mac = '00'.repeat(32) }), password), /wallet-unlock/)
  await assert.rejects(recoverGuest(' '.repeat(4097), password), /wallet-file/)
})
