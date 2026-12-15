import test from 'node:test'
import assert from 'node:assert/strict'
import { base58 } from '@scure/base'
import { buildSolPost, validSolPost, verifySolMessage } from '../server/sol-post.js'
import saved from '../docs/evidence/sol-post-2026-12-15.json' with { type: 'json' }

const { kub, block, parent, genesisHash } = saved
const digest = '0x9e6f8160257d87e881820febf940bf4385cf751dfa5ecb8b21f554420e776b6b'
const unpinned = { ...kub, hash: '0x' + 'ab'.repeat(32) }
const offline = async () => { throw Error('offline') }
const mock = resolve => async (url, options) => {
  const req = JSON.parse(options.body)
  const result = await resolve(req.method, req.params, url)
  return { ok: true, json: async () => ({ jsonrpc: '2.0', id: req.id, ...result }) }
}

function fixture(method, [slot]) {
  if (method === 'getGenesisHash') return { result: genesisHash }
  if (method === 'getSlot') return { result: block.slot + 12 }
  if (method === 'getBlock' || method === 'getBlockTime') {
    const b = slot === block.slot ? block : slot === parent.slot ? parent : null
    if (b) return { result: method === 'getBlockTime' ? b.blockTime : b }
    return { error: { code: -32007 } }
  }
  if (method === 'getBlocksWithLimit') return { result: [parent.slot] }
  throw Error('unexpected method ' + method)
}

test('read both finalized headers once per anchor and bind the game seed to the pair', async () => {
  const requests = []
  const read = buildSolPost({ fetcher: mock((m, p) => {
    requests.push([m, p])
    return fixture(m, p)
  }) })
  const [post, repeat] = await Promise.all([read(kub), read({ ...kub })])
  assert.equal(post.source, 'rpc')
  assert.equal(post.digest, digest)
  assert.equal(post.seed, 2658107744)
  assert.equal(post.slot, 481484566)
  assert.equal(repeat, post)
  assert.equal(await read(kub), post)
  assert.ok(Object.isFrozen(post))
  assert.deepEqual(requests.map(r => r[0]).sort(), ['getBlock', 'getBlock', 'getGenesisHash'])
  for (const [, [, options]] of requests.filter(([m]) => m === 'getBlock')) {
    assert.equal(options.commitment, 'finalized')
    assert.equal(options.transactionDetails, 'none')
  }
})

test('live search accounts for skipped slots and ties within a second', async () => {
  // Additional synthetic slot with the same blockTime as the first real one.
  const next = { ...block, slot: block.slot + 1, blockHeight: block.blockHeight + 1,
    parentSlot: block.slot, previousBlockhash: block.blockhash, blockhash: parent.previousBlockhash }
  const gaps = []
  const read = buildSolPost({ fetcher: mock((m, p) => {
    if (m === 'getSlot') return { result: next.slot + 12 }
    if (m === 'getBlock' && p[0] === next.slot) return { result: next }
    if (m === 'getBlockTime' && p[0] === next.slot) return { result: next.blockTime }
    if (m === 'getBlocksWithLimit') gaps.push(p)
    return fixture(m, p)
  }) })
  const post = await read(unpinned)
  assert.equal(post.slot, block.slot)
  assert.equal(post.source, 'rpc')
  assert.ok(validSolPost(unpinned, post))
  assert.notEqual(post.digest, digest)
  assert.notEqual(post.seed, 2658107744)
  // Force a skipped slot on the initial estimate, then resolve it by RPC.
  const skipped = await buildSolPost({ fetcher: mock((m, p) => {
    if (m === 'getBlocksWithLimit') gaps.push(p)
    return fixture(m, p)
  }) })(unpinned)
  assert.deepEqual(skipped, post)
  assert.deepEqual(gaps, [[block.slot - 2, 1, { commitment: 'finalized' }]])
})

test('follow parentSlot when a gap borders midnight, and reject a stale finalized tip', async () => {
  const previous = { ...parent, slot: block.slot - 5, parentSlot: block.slot - 6 }
  const first = { ...block, parentSlot: previous.slot }
  const read = buildSolPost({ fetcher: mock((m, p) => {
    if (m === 'getBlocksWithLimit') return { result: [first.slot] }
    if (m === 'getBlock') return { result: p[0] === first.slot ? first : previous }
    return fixture(m, p)
  }) })
  const result = await read(unpinned)
  assert.equal(result.parentSlot, previous.slot)
  assert.equal(result.previousBlockhash, previous.blockhash)
  assert.equal(validSolPost(unpinned, { ...result, source: 'archive' }), false)
  await assert.rejects(read({ ...unpinned, timestamp: block.blockTime + 1 }), /sol-unavailable/)
})

test('an invalid first RPC response cannot override the second provider or the dated snapshot', async () => {
  const providers = new Set()
  const read = buildSolPost({ fetcher: mock((m, p, url) => {
    providers.add(url)
    if (providers.size === 1 && m === 'getGenesisHash') return { result: block.blockhash }
    return fixture(m, p)
  }) })
  assert.equal((await read(kub)).source, 'rpc')
  assert.equal(providers.size, 2)
  const conflict = buildSolPost({ fetcher: mock((m, p) => {
    if (m === 'getBlock' && p[0] === block.slot) return { result: { ...block, blockhash: parent.previousBlockhash } }
    return fixture(m, p)
  }) })
  const result = await conflict(kub)
  assert.equal(result.source, 'archive')
  assert.equal(result.digest, digest)
})

test('archive is labelled, retries after outage and never substitutes for a different anchor', async () => {
  let now = 1, connected = false
  const read = buildSolPost({ fetcher: (...args) => connected ? mock(fixture)(...args) : offline(), clock: () => now })
  const cached = await read(kub)
  assert.equal(cached.source, 'archive')
  assert.equal(cached.digest, digest)
  assert.ok(validSolPost(kub, cached))
  connected = true
  assert.equal(await read(kub), cached)
  now += 30001
  assert.deepEqual(await read(kub), { ...cached, source: 'rpc' })
  connected = false
  for (const input of [null, unpinned, { ...kub, number: kub.number + 1 },
    { ...kub, timestamp: kub.timestamp + 1 }, { ...kub, chainId: 25925 }]) {
    await assert.rejects(read(input), /sol-unavailable/)
  }
})

test('reject corrupt genesis, time, hash, height or parent without an archive', async () => {
  for (const change of [
    { genesisHash: block.blockhash }, { blockTime: null }, { blockTime: kub.timestamp - 1 },
    { blockhash: 'q'.repeat(41) }, { blockhash: '1'.repeat(32) }, { previousBlockhash: parent.previousBlockhash },
    { parentSlot: block.slot }, { blockHeight: block.blockHeight + 1 }, { parentTime: kub.timestamp },
  ]) {
    const read = buildSolPost({ fetcher: mock((m, p) => {
      if (m === 'getGenesisHash') return { result: change.genesisHash ?? genesisHash }
      if (m === 'getBlock' && p[0] === block.slot) return { result: { ...block, ...change } }
      if (m === 'getBlock' && p[0] === parent.slot) return { result: { ...parent, blockTime: change.parentTime ?? parent.blockTime } }
      return fixture(m, p)
    }) })
    await assert.rejects(read(unpinned), /sol-unavailable/, JSON.stringify(change))
  }
})

test('reject alternate network, stale challenge, invalid link or edited digest on a server record', async () => {
  const post = await buildSolPost({ fetcher: offline })(kub)
  assert.equal(validSolPost(unpinned, post), false)
  for (const change of [{ seed: post.seed + 1 }, { digest: 'x' }, { network: 'devnet' },
    { genesisHash: block.blockhash }, { source: 'live' }, { url: 'https://example.org' },
    { parentTime: kub.timestamp }, { slot: parent.slot }, { blockhash: parent.blockhash }]) {
    assert.equal(validSolPost(kub, { ...post, ...change }), false)
  }
})

// RFC 8032 section 7.1 test 2. Public verification vector only.
test('Ed25519 signMessage binds exact UTF-8 bytes and rejects malformed signatures and small-order keys', () => {
  const key = base58.encode(Buffer.from('3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c', 'hex'))
  const sig = Buffer.from('92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da' +
    '085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00', 'hex')
  for (const value of [base58.encode(sig), sig, '0x' + sig.toString('hex')]) {
    assert.ok(verifySolMessage(key, 'r', value))
    assert.equal(verifySolMessage(key, 'r\n', value), false)
    assert.equal(verifySolMessage(block.blockhash, 'r', value), false)
  }
  for (const value of [null, '0x', sig.subarray(1), '0'.repeat(88), '1'.repeat(999)]) {
    assert.equal(verifySolMessage(key, 'r', value), false)
  }
  const identity = Buffer.alloc(32)
  identity[0] = 1
  assert.equal(verifySolMessage(base58.encode(identity), 'r', Buffer.concat([identity, Buffer.alloc(32)])), false)
})

test('Solana Mainnet confirms the dated pair over read-only RPC without archive fallback',
  { skip: process.env.POSTWING_MAINNET_READ !== '1' }, async () => {
    const post = await buildSolPost()(kub)
    assert.equal(post.source, 'rpc')
    assert.equal(post.digest, digest)
    assert.equal(post.slot, block.slot)
    assert.equal(post.blockhash, block.blockhash)
    assert.equal(post.previousBlockhash, parent.blockhash)
  })
