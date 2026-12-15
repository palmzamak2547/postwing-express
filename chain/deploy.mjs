// Read-only by default. A rerun reuses the existing deployment and transaction.
import {
  createPublicClient, createWalletClient, encodeDeployData, formatEther,
  getContractAddress, http, parseEther,
} from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { CHAIN_ID, GENESIS, RPC, DEPLOYER, SIGNER, TARGET, SCAN } from './protocol.js'
import { compile, runtimeMatches } from './compile.mjs'
import { chain } from './server.js'
import { contractOnline } from './rpc.js'

const file = new URL('./deployment.json', import.meta.url)
const save = info => writeFileSync(file, JSON.stringify(info, null, 2) + '\n')
const reserve = parseEther('0.15')
const ceiling = parseEther('0.20')

export function verificationForm(artifact) {
  const form = new FormData()
  form.set('contractaddress', TARGET)
  form.set('contractname', artifact.contractName)
  form.set('compilerversion', artifact.compilerVersion)
  form.set('sourceCode', artifact.sourceCode)
  form.set('codeformat', 'solidity-standard-json-input')
  form.set('constructorArguments', SIGNER.toLowerCase().slice(2).padStart(64, '0'))
  form.set('licenseType', '3')
  return form
}
export async function verifySource(artifact, request = fetch, wait = delay) {
  const detail = SCAN + '/api/v2/smart-contracts/' + TARGET
  const verify = SCAN + '/api?module=contract&action=verifysourcecode'
  const options = () => ({ signal: AbortSignal.timeout(10000), redirect: 'error' })
  let submitted = false
  for (let i = 0; i < 8; i++) {
    if (i) await wait(5400)
    const reply = await request(detail, options())
    if (reply.status === 429) return false
    if (reply.ok) {
      const row = await reply.json()
      if (row.is_verified && !row.is_partially_verified && row.name === 'Postwing' &&
          row.compiler_version?.replace(/^v/, '') === artifact.compilerVersion.slice(1) &&
          row.source_code?.replaceAll('\r\n', '\n') === JSON.parse(artifact.sourceCode).sources['chain/Postwing.sol'].content) {
        return true
      }
    }
    if (!submitted && (reply.ok || reply.status === 404)) {
      await wait(5400)
      const post = await request(verify, { ...options(), method: 'POST', body: verificationForm(artifact) })
      if (post.status === 429) return false
      submitted = post.ok || post.status === 409
    }
  }
  return false
}

export async function preflight() {
  if (getContractAddress({ from: DEPLOYER, nonce: 0n }) !== TARGET) throw Error('kub-target')
  const client = createPublicClient({ chain, transport: http(RPC, { retryCount: 0, timeout: 6500 }) })
  // Other experimental KUB networks have historically advertised the same ID.
  if (await client.getChainId() !== CHAIN_ID || (await client.getBlock({blockNumber:0n})).hash !== GENESIS) throw Error('kub-network')
  const [balance, gasPrice, nonce, code] = await Promise.all([
    client.getBalance({ address: DEPLOYER }), client.getGasPrice(),
    client.getTransactionCount({ address: DEPLOYER, blockTag: 'pending' }),
    client.getCode({ address: TARGET }),
  ])
  return { client, balance, gasPrice, nonce, code }
}
async function main() {
  const send = process.argv.includes('--broadcast'), verify = send || process.argv.includes('--verify')
  const { client, balance, gasPrice, nonce, code } = await preflight()
  const exists = !!code && code !== '0x'
  console.log(JSON.stringify({
    chainId: CHAIN_ID, network: chain.name, deployer: DEPLOYER, balanceTKUB: formatEther(balance),
    gasPriceWei: String(gasPrice), nonce, deployed: exists, contract: exists ? TARGET : null,
    explorer: SCAN + '/address/' + DEPLOYER,
  }))
  if (!send && !verify) return
  if (!exists && !send) throw Error('kub-no-contract')
  if (!exists && nonce !== 0) throw Error('kub-occupied-nonce')
  if (!exists && balance <= reserve) throw Error('kub-unfunded')
  const artifact = compile()
  let detail = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  if (!exists) {
    if (detail.transaction) throw Error('kub-existing-pending-transaction')
    let account
    try { account = privateKeyToAccount(process.env.POSTWING_KUB_KEY) } catch { throw Error('kub-env-key') }
    if (account.address !== DEPLOYER) throw Error('kub-wrong-wallet')
    const data = encodeDeployData({ abi: artifact.abi, bytecode: artifact.bytecode, args: [SIGNER] })
    const estimate = await client.estimateGas({ account: DEPLOYER, data, type: 'legacy', gasPrice })
    const gas = estimate * 115n / 100n + 5000n
    if (gas * gasPrice > ceiling || balance - gas * gasPrice < reserve) throw Error('kub-gas-cap')
    if (await client.getChainId() !== CHAIN_ID) throw Error('kub-network')
    const wallet = createWalletClient({ account, chain, transport: http(RPC, { retryCount: 0, timeout: 12000 }) })
    const tx = await wallet.sendTransaction({ data, gas, gasPrice, nonce: 0, type: 'legacy', value: 0n })
    detail = { chainId: CHAIN_ID, transaction: tx, transactionURL: SCAN + '/tx/' + tx, status: 'submitted' }
    save(detail)
    const receipt = await client.waitForTransactionReceipt({ hash: tx, confirmations: 2, timeout: 90000, pollingInterval: 1500 })
    if (receipt.status !== 'success' || receipt.contractAddress?.toLowerCase() !== TARGET.toLowerCase()) throw Error('kub-deploy-reverted')
    detail.block = Number(receipt.blockNumber)
    detail.feeTKUB = formatEther(receipt.gasUsed * gasPrice)
  }
  if (!runtimeMatches(artifact, await client.getCode({ address: TARGET })) || !await contractOnline()) throw Error('kub-code-mismatch')
  Object.assign(detail, {
    status: 'deployed', chainId: CHAIN_ID, contract: TARGET, signer: SIGNER,
    url: SCAN + '/address/' + TARGET, compiler: artifact.compilerVersion, sourceHash: artifact.sourceHash,
    initHash: artifact.initHash, verified: false,
  })
  save(detail)
  detail.verified = await verifySource(artifact)
  save(detail)
  console.log(JSON.stringify(detail))
  if (!detail.verified) throw Error('kub-verification-pending')
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(e => {
    console.error(/^kub-[a-z-]+$/.test(e.message) ? e.message : 'kub-network-or-compiler-failure')
    process.exitCode = 1
  })
}
