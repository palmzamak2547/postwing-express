// node --test chain/*.test.mjs. Everything here is ephemeral and loopback-only.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { registerHooks } from 'node:module'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import {
  createPublicClient, createWalletClient, getContractAddress, http, parseEther, toHex, zeroAddress,
} from 'viem'
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts'
import { compile, runtimeMatches } from './compile.mjs'

async function localNode(t) {
  const socket = createServer()
  socket.listen(0, '127.0.0.1')
  await once(socket, 'listening')
  const { port } = socket.address()
  socket.close()
  await once(socket, 'close')
  const node = spawn(process.env.ANVIL_BIN || 'anvil', [
    '--host', '127.0.0.1', '--port', String(port), '--chain-id', '25925',
    '--hardfork', 'paris', '--accounts', '0', '--gas-price', '30000000000', '--silent',
  ], { windowsHide: true, stdio: 'ignore' })
  await once(node, 'spawn')
  t.after(async () => {
    if (node.exitCode == null && node.signalCode == null) {
      const stopped = once(node, 'exit')
      node.kill()
      await stopped
      t.diagnostic('Local Anvil PID ' + node.pid + ' stopped')
    }
  })
  const url = 'http://127.0.0.1:' + port
  const client = createPublicClient({ transport: http(url, { retryCount: 0, timeout: 2000 }) })
  for (let i = 0; i < 50; i++) {
    if (node.exitCode != null) throw Error('Anvil stopped before tests')
    const name = await client.request({ method: 'web3_clientVersion' }).catch(() => '')
    if (name.toLowerCase().includes('anvil') && await client.getChainId() === 25925) return { url, client }
    await delay(80)
  }
  throw Error('Anvil did not start')
}

test('KUB-compatible EVM · real deploy, relay and ownership on isolated Anvil', { timeout: 120000 }, async t => {
  const artifact = compile()
  const { client, url } = await localNode(t)
  const env = { POSTWING_PROOF_KEY: generatePrivateKey(), POSTWING_KUB_KEY: generatePrivateKey() }
  const deployer = privateKeyToAccount(env.POSTWING_KUB_KEY), signer = privateKeyToAccount(env.POSTWING_PROOF_KEY)
  const owner = privateKeyToAccount(generatePrivateKey()), other = privateKeyToAccount(generatePrivateKey())
  const target = getContractAddress({ from: deployer.address, nonce: 0n })
  const genesis = (await client.getBlock({blockNumber:0n})).hash
  // Test-only ESM hook swaps *public* constants for this isolated deployment.
  // No test RPC override, sample signing key or alternate contract ships in the app.
  const hook = registerHooks({ load(path, ctx, next) {
    const result = next(path, ctx)
    if (!path.endsWith('/chain/protocol.js')) return result
    const source = String(result.source)
      .replace(/export const RPC = '.*'/, "export const RPC = '" + url + "'")
      .replace(/export const GENESIS = '.*'/, "export const GENESIS = '" + genesis + "'")
      .replace(/export const DEPLOYER = '.*'/, "export const DEPLOYER = '" + deployer.address + "'")
      .replace(/export const SIGNER = '.*'/, "export const SIGNER = '" + signer.address + "'")
      .replace(/export const TARGET = '.*'/, "export const TARGET = '" + target + "'")
    return { ...result, source }
  } })
  t.after(() => hook.deregister())
  const { RPC, TARGET, SIGNER, typed } = await import('./protocol.js')
  assert.equal(RPC, url)
  assert.equal(TARGET, target)
  assert.equal(SIGNER, signer.address)
  const { chain, kubStatus, sealMint, sealResult, sealUsage, relay, verifyVoucher, messageFor } = await import('./server.js')
  const guest = await import('./guest.js')
  assert.equal(chain.rpcUrls.default.http[0], url)
  assert.equal((await kubStatus(env)).ready, false)
  const gasPrice = 30000000000n
  const transport = http(url, { retryCount: 0 })
  const wallet = account => createWalletClient({ account, chain, transport })
  for (const address of [deployer.address, owner.address]) {
    await client.request({ method: 'anvil_setBalance', params: [address, toHex(parseEther('5'))] })
  }
  const { abi, bytecode } = artifact
  const logGas = {}
  const mine = () => client.request({ method: 'evm_mine' })
  const receipt = async (tx, name) => {
    // Anvil's autominer may return a hash just before the block is visible.
    const r = await client.waitForTransactionReceipt({ hash: await tx, timeout: 5000, pollingInterval: 50 })
    assert.equal(r.status, 'success')
    if (name) logGas[name] = Number(r.gasUsed)
    return r
  }
  const deploy = await receipt(wallet(deployer).deployContract({
    abi, bytecode, args: [signer.address], gasPrice, type: 'legacy',
  }), 'deploy')
  assert.equal(deploy.contractAddress.toLowerCase(), target.toLowerCase())
  const info = { abi, address: target }
  const read = (functionName, ...args) => client.readContract({ ...info, functionName, args })
  const write = (functionName, args, name, account = deployer) => receipt(
    wallet(account).writeContract({ ...info, functionName, args, gasPrice, type: 'legacy' }), name)
  const reverts = (functionName, args, reason) => assert.rejects(
    client.simulateContract({ ...info, functionName, args, account: deployer.address }),
    e => e.cause?.data?.errorName === reason || e.message.includes(reason))
  const base = { player: 'author', recipient: owner.address,
    spec: { creator: 'author', unit: { name: 'pip', skill: 'stamp' } }, form: 0, anchor: null }
  const m = await sealMint(env, base), em = await sealMint(env, { ...base, form: 1 })
  const args = v => [v.typedData.message, v.signature]
  const token = BigInt(m.tokenId), creator = m.typedData.message.player
  const battle = { player: 'visitor', season: 'first', match: 'battle-1', time: 2000, score: 1380,
    won: true, replay: { config: { seed: 802 }, inputs: [[10, 1], [58, 4]], result: { outcome: 'win' } },
    uses: [m.tokenId], anchor: null }
  const result = await sealResult(env, battle)
  const r = result.typedData.message

  await t.test('public courier and replay attachments must match signed canonical data on-device', async () => {
    assert(await guest.verifyPayload(m, base.spec))
    assert(await guest.verifyPayload(result, battle.replay))
    assert(!await guest.verifyPayload(m, { ...base.spec, creator: 'someone-else' }))
    assert(!await guest.verifyPayload(m, { ...base.spec, unit: { name: 'another courier' } }))
    assert(!await guest.verifyPayload(result, { ...battle.replay, inputs: [[10, 1], [59, 4]] }))
    assert(!await guest.verifyPayload(result, { ...battle.replay, result: { outcome: 'loss' } }))
    const meta = { pid: battle.match, owner: battle.player, season: battle.season, payload: battle.replay }
    assert(await guest.verifyReceipt(result, meta))
    const local = JSON.stringify({...result,evidence:{version:1,match:battle.replay,owner:battle.player,pid:battle.match}})
    assert.deepEqual((await guest.readPortableReceipt(local)).match,battle.replay)
    await assert.rejects(guest.readPortableReceipt(local.replace('"win"','"loss"')), /wallet-proof/)
    await assert.rejects(guest.readPortableReceipt(local.replace('"visitor"','"visitor2"')), /wallet-proof/)
    for (const key of ['pid','owner','season']) {
      assert(!await guest.verifyReceipt(result, { ...meta, [key]: 'unrelated' }))
    }
    for (const patch of [{ score: String(r.score) }, { won: 'true' }, { blockNumber: '0' }]) {
      const bad = { ...result, typedData: { ...result.typedData, message: { ...r, ...patch } } }
      assert(!await guest.verifyVoucher(bad))
    }
  })

  await t.test('compiled Paris runtime, ERC-721 and signature authority match the deployment', async () => {
    const code = await client.getCode({ address: target })
    assert(runtimeMatches(artifact, code))
    assert(!runtimeMatches(artifact, '0x00' + code.slice(4)))
    assert.equal(await read('supportsInterface', '0x80ac58cd'), true)
    assert.equal(await read('signer'), signer.address)
    const state = await kubStatus(env)
    assert.equal(state.contract, target)
    assert.equal(state.canRelay, true)
    assert.equal(await read('supply'), 0n)
  })

  await t.test('reject wrong signer, chain, contract, changed recipient, empty signature and wrong form', async () => {
    const msg = m.typedData.message
    const wrong = await other.signTypedData(m.typedData)
    await reverts('mint', [msg, wrong], 'InvalidSigner')
    for (const patch of [{ chainId: 1 }, { verifyingContract: other.address }]) {
      const signature = await signer.signTypedData({ ...m.typedData, domain: { ...m.typedData.domain, ...patch } })
      await reverts('mint', [msg, signature], 'InvalidSigner')
    }
    await reverts('mint', [{ ...msg, recipient: other.address }, m.signature], 'InvalidSigner')
    await reverts('mint', [msg, '0x'], 'ECDSAInvalidSignatureLength')
    await reverts('mint', [{ ...msg, form: 2 }, m.signature], 'InvalidClaim')
    await reverts('mint', [{ ...msg, recipient: zeroAddress }, m.signature], 'InvalidClaim')
    const badAnchor = { ...msg, blockNumber: 1, blockHash: msg.spec }
    await reverts('mint', [badAnchor, await signer.signTypedData(typed('mint', badAnchor))], 'StaleAnchor')
    assert.equal(await read('supply'), 0n)
  })

  await t.test('server relay distinguishes unconfirmed, confirmed, idempotent and replayed mints', async () => {
    assert(m.checkedByKUB)
    assert(await verifyVoucher(m))
    assert.equal(await verifyVoucher({ ...m, signature: m.signature.slice(0, 130) + '00' }), false)
    assert.equal(await verifyVoucher({ ...m, signature: m.signature.slice(0, 66) + 'f'.repeat(64) + '1b' }), false)
    assert.equal(await read('tokenFor', creator, m.typedData.message.spec, 0), m.tokenId)
    assert.equal((await guest.readRecord(m)).status, 'missing')
    const first = await relay(env, m)
    assert.equal(first.status, 'submitted', first.reason)
    await receipt(first.tx, 'mint')
    assert.equal((await guest.readRecord(m)).status, 'submitted')
    await mine()
    const second = await relay(env, m)
    assert.equal(second.status, 'confirmed', second.reason)
    assert.equal(first.tx, second.tx)
    await reverts('mint', args(m), 'AlreadyStamped')
    assert.equal(await read('ownerOf', token), owner.address)
    assert.equal(await read('supply'), 1n)
    const reroute = await sealMint(env, { ...base, recipient: other.address })
    assert.equal((await relay(env, reroute)).reason, 'nonce-used')
    assert.equal((await guest.readRecord(reroute)).status, 'mismatch')
  })

  await t.test('evolved badge distinct, transfer preserves creator and live metadata', async () => {
    await write('mint', args(em), 'evolved')
    assert.notEqual(m.tokenId, em.tokenId)
    assert.equal(await read('balanceOf', owner.address), 2n)
    await write('transferFrom', [owner.address, other.address, token], 'transfer', owner)
    assert.equal(await read('ownerOf', token), other.address)
    const [who, spec, firstOwner, uses, form] = await read('couriers', m.tokenId)
    assert.equal(who, creator)
    assert.equal(spec, m.typedData.message.spec)
    assert.equal(firstOwner, owner.address)
    assert.equal(uses, 0)
    assert.equal(form, 0)
    await assert.rejects(read('tokenURI', 1n))
  })

  await t.test('reject tampered score, replay, opponent use list, nonce and wrong result signer', async () => {
    for (const changes of [{ score: 2000 }, { replay: creator }, { uses: [] }, { won: false }]) {
      await reverts('record', [{ ...r, ...changes }, result.signature], 'InvalidSigner')
    }
    await reverts('record', [{ ...r, nonce: creator }, result.signature], 'InvalidClaim')
    await reverts('record', [r, await other.signTypedData(result.typedData)], 'InvalidSigner')
    assert.equal(await read('creatorCredits', creator), 0n)
  })

  await t.test('verified PvP accepts one receipt and credits a borrowed/fought courier once', async () => {
    const submitted = await relay(env, result)
    assert.equal(submitted.status, 'submitted', submitted.reason)
    await receipt(submitted.tx, 'result')
    await mine()
    assert.equal((await relay(env, result)).status, 'confirmed')
    await reverts('record', args(result), 'AlreadyStamped')
    const stats = await read('standings', r.season, r.player)
    assert.deepEqual(stats.slice(0, 4), [2000n, 1380, 1, 0])
    assert.equal(await read('creatorCredits', creator), 1n)
    assert.equal(await read('credited', r.matchId, m.tokenId), true)
  })

  await t.test('friend credits exclude self-play and deduplicate within and across signed operations', async () => {
    const duplicate = await sealUsage(env, battle)
    await write('credit', args(duplicate))
    await reverts('credit', args(duplicate), 'AlreadyStamped')
    const self = await sealUsage(env, { ...battle, player: base.player, match: 'self' })
    await write('credit', args(self))
    assert.equal(await read('creatorCredits', creator), 1n)
    const borrowed = await sealUsage(env, { ...battle, match: 'friend', uses: [m.tokenId, m.tokenId, r.replay] })
    assert.equal(borrowed.typedData.message.uses.length, 2)
    await write('credit', args(borrowed), 'borrow')
    assert.equal(await read('creatorCredits', creator), 2n)
    assert.equal((await read('couriers', m.tokenId))[3], 2)
  })

  await t.test('old packets cannot overwrite newer ratings, seasons isolate results and exact ranks can be read', async () => {
    for (const patch of [
      { time: 1000, match: 'old', score: 1300, won: false },
      { time: 3000, match: 'new', score: 1320, won: false },
      { player: 'rival', match: 'other', score: 1321 },
      { player: 'rival', match: 'other-season', score: 2310, season: 'second' },
    ]) {
      const claim = await sealResult(env, { ...battle, uses: [], ...patch })
      await write('record', args(claim))
      if (patch.match === 'old') assert.equal((await read('standings', r.season, r.player))[1], 1380)
    }
    assert.deepEqual((await read('standings', r.season, r.player)).slice(0, 4), [3000n, 1320, 1, 2])
    assert.deepEqual(await read('rankPage', r.season, r.player, 0n), [1n, 2n, 2n])
    const rival = messageFor('result', { ...battle, player: 'rival' }, null)
    assert.deepEqual(await read('rankPage', r.season, rival.player, 0n), [0n, 2n, 2n])
    await assert.rejects(read('rankPage', r.season, r.player, 2n))
  })

  await t.test('independent RPC checks find only canonical receipts, current owner, usage and exact standing', async () => {
    const mint = await guest.readRecord(m)
    assert.equal(mint.status, 'confirmed')
    assert.equal(mint.tx, (await relay({}, m)).tx)
    assert.deepEqual(mint.courier, { owner: other.address, uses: 2, creatorCredits: 2 })
    const ranked = await guest.readRecord(result)
    assert.equal(ranked.status, 'confirmed')
    assert.deepEqual(ranked.standing, { time:3000, score:1320, wins:1, losses:2, rank:2, total:2 })
    await assert.rejects(guest.readRecord({...result,digest:m.digest}), /chain-invalid-voucher/)
  })

  await t.test('metadata decodes to complete, self-contained dynamic SVGs for both forms', async () => {
    for (const item of [m, em]) {
      const uri = await read('tokenURI', BigInt(item.tokenId))
      assert.match(uri, /^data:application\/json;base64,/)
      const data = JSON.parse(Buffer.from(uri.split(',')[1], 'base64').toString('utf8'))
      assert.equal(data.creator, owner.address.toLowerCase())
      assert.equal(data.spec, m.typedData.message.spec)
      assert.equal(data.attributes[0].value, item === m ? 'First flight' : 'Evolved')
      assert.equal(data.attributes[1].value, item === m ? 2 : 0)
      assert.match(data.image, /^data:image\/svg\+xml;base64,/)
      const svg = Buffer.from(data.image.split(',')[1], 'base64').toString('utf8')
      assert.match(svg, /^<svg .*<\/svg>$/)
      assert(svg.includes((item === m ? 2 : 0) + ' relays'))
    }
  })

  await t.test('missing key, gas reserve and malformed claims fail closed without a spend', async () => {
    const claim = await sealUsage(env, { ...battle, match: 'low-reserve' })
    assert.equal((await relay({}, claim)).reason, 'no-relay')
    const before = await client.getTransactionCount({ address: deployer.address })
    await client.request({ method: 'anvil_setBalance', params: [deployer.address, toHex(parseEther('0.149'))] })
    assert.equal((await relay(env, claim)).reason, 'low-gas')
    await assert.rejects(relay(env, { ...claim, signer: other.address }), /chain-invalid-voucher/)
    assert.equal(await client.getTransactionCount({ address: deployer.address }), before)
  })
  t.diagnostic('Anvil gas at 30 gwei ' + JSON.stringify(logGas))
})
