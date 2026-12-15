// Independent, read-only CLI for receipts downloaded from the phone.
import { statSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { verifyVoucher } from './server.js'
import { kubRecover, kubRecord } from './rpc.js'
import { readPortableReceipt, verifyPayload } from './guest.js'
import { SCAN } from './protocol.js'

export async function verifyFile(file, offline = false) {
  if (!file || statSync(file).size > 262144) throw Error('bad-file')
  const {voucher,spec,match} = await readPortableReceipt(readFileSync(file, 'utf8'))
  if (!await verifyVoucher(voucher)) throw Error('bad-signature')
  const result = {
    kind: voucher.kind, signer: voucher.signer, digest: voucher.digest,
    domain: voucher.typedData.domain, message: voucher.typedData.message,
    localSignature: true, ledger: 'unchecked',
  }
  if (spec) result.courierDesign = 'verified'
  if (match) {
    result.replayHash = 'verified'
    try {
      const game = await import('../public/js/battle.js')
      const res = game.result(game.replay(match.config,match.inputs))
      result.recalculated = await verifyPayload(voucher,{ ...match, result:JSON.parse(JSON.stringify(res)) })
    } catch { result.recalculated = false }
  }
  if (!offline) {
    const [checked, entry] = await Promise.all([
      kubRecover(voucher.digest, voucher.signature, voucher.anchor),
      kubRecord(voucher).catch(() => ({status:'unavailable'})),
    ])
    result.kubEVMRead = checked
    result.ledger = entry.status === 'confirmed' ? 'recorded' : 'unconfirmed'
    result.record = entry
    if (entry.tx) result.explorer = SCAN + '/tx/' + entry.tx
  }
  return result
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  verifyFile(process.argv[2],process.argv.includes('--offline')).then(result => {
    console.log(JSON.stringify(result,null,2))
  }).catch(() => {
    console.error('Could not validate POSTWING receipt')
    process.exitCode = 1
  })
}
