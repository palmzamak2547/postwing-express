// Imported without touching a provider or creating an account. Only a player's
// explicit claim, export or verification action should call these functions.
const scan = 'https://testnet.kubscan.com'
const id = 25925
const address = /^0x[0-9a-fA-F]{40}$/
export const hasWallet = () => typeof globalThis.ethereum?.request === 'function'
export const isRecipient = value => typeof value === 'string' && address.test(value) && !/^0x0{40}$/i.test(value)
export const blockURL = n => Number.isSafeInteger(n) && n > 0 ? scan + '/block/' + n : null
export const transactionURL = hash => /^0x[0-9a-fA-F]{64}$/.test(hash) ? scan + '/tx/' + hash : null

export async function connectWallet() {
  if (!hasWallet()) throw Error('wallet-missing')
  const wallet = globalThis.ethereum
  const request = (method, params) => wallet.request(params ? { method, params } : { method })
  const requested = await request('eth_requestAccounts')
  if (!isRecipient(requested?.[0])) throw Error('wallet-address')
  const chainId = '0x' + id.toString(16)
  if (Number(await request('eth_chainId')) !== id) {
    try {
      await request('wallet_switchEthereumChain', [{ chainId }])
    } catch (err) {
      if (Number(err?.code) !== 4902) throw err
      await request('wallet_addEthereumChain', [{
        chainId, chainName: 'KUB Testnet',
        nativeCurrency: { name: 'Test KUB', symbol: 'tKUB', decimals: 18 },
        rpcUrls: ['https://rpc-testnet.bitkubchain.io'], blockExplorerUrls: [scan],
      }])
    }
  }
  const [current, accounts] = await Promise.all([request('eth_chainId'), request('eth_accounts')])
  if (Number(current) !== id) throw Error('wallet-network')
  if (!isRecipient(accounts?.[0]) || accounts[0].toLowerCase() !== requested[0].toLowerCase()) throw Error('wallet-changed')
  return accounts[0]
}

const load = () => import('./guest.js')
export const createGuest = async passphrase => (await load()).createGuest(passphrase)
export const recoverGuest = async (json, passphrase) => (await load()).recoverGuest(json, passphrase)
export const recipientAddress = async address => (await load()).recipientAddress(address)
export const verifyVoucher = async voucher => (await load()).verifyVoucher(voucher)
export const verifyOnKUB = async voucher => (await load()).verifyOnKUB(voucher)
export const readRecord = async voucher => (await load()).readRecord(voucher)
export const verifyPayload = async (voucher, payload) => (await load()).verifyPayload(voucher, payload)
export const verifyReceipt = async (voucher, meta) => (await load()).verifyReceipt(voucher, meta)
export const readPortableReceipt = async json => (await load()).readPortableReceipt(json)

function download(json, filename) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function downloadGuest({ json, filename }) {
  if (!/^POSTWING-testnet-[a-f0-9]{40}\.json$/.test(filename) || typeof json !== 'string') throw Error('wallet-file')
  download(json, filename)
}
export function downloadVoucher(v, { payload, proofID, owner, season } = {}) {
  if (!/^0x[0-9a-f]{64}$/.test(v?.digest)) throw Error('wallet-proof')
  const {kind,signer,typedData,digest,signature,anchor,tokenId} = v
  const record = {kind,signer,typedData,digest,signature,anchor,tokenId}
  if (payload && kind === 'mint') record.evidence = {version:1,spec:payload}
  if (payload && kind === 'result') record.evidence = {version:1,match:payload,pid:proofID,owner,season}
  if (kind === 'usage' && proofID) record.evidence = {version:1,pid:proofID,...(payload?{match:payload}:{})}
  const json = JSON.stringify(record)
  if (new TextEncoder().encode(json).byteLength > 262144) throw Error('wallet-proof')
  download(json, 'POSTWING-receipt-' + v.digest.slice(2, 14) + '.json')
}
