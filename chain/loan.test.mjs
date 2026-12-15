// Signed public exhibits. No RPC calls or wallet keys needed.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readPortableReceipt, verifyPayload, verifyReceipt} from './guest.js'
import {replay, result} from '../public/js/battle.js'

const load = path => JSON.parse(readFileSync(new URL(path, import.meta.url),'utf8'))
const current = load('../docs/evidence/Borrow.json')
const historical = load('borrow-v1.json')
const portable = ({pid, voucher, match}) => ({...voucher, evidence:{version:1, pid, match}})
const open = value => readPortableReceipt(JSON.stringify(value))

test('signed loan binds the helper, the trainer, the borrower and a reproducible campaign replay', async()=>{
  const {match, pid, voucher} = await open(portable(current))
  assert.equal(voucher.kind,'usage')
  assert.equal(pid,match.pid)
  assert.equal(match.inputs.length,6)
  const rerun = JSON.parse(JSON.stringify(result(replay(match.config,match.inputs))))
  assert.deepEqual(rerun,match.result)
  assert(await verifyPayload(voucher,{...match,result:rerun}))
  assert.equal(match.source,load('../docs/evidence/Moss.json').pid)
})

test('a changed or missing attachment cannot identify itself as the signed loan',async()=>{
  for(const change of [
    x=>{x.pid='e'.repeat(32)},
    x=>{x.match.config.helper.id=999},
    x=>{x.match.config.stage.id++},
    x=>{x.match.creator=x.match.borrower},
    x=>{x.match.borrower='AAAAAAAAAA'},
    x=>{x.match.pid='f'.repeat(32)},
    x=>{x.match.source='0'.repeat(32)},
    x=>{x.match.inputs[1][0]++},
    x=>{x.match.result.stars=1},
    x=>{x.match.token='0x'+'a'.repeat(64)},
    x=>{delete x.match}
  ]) {
    const copy = structuredClone(portable(current))
    change(copy.evidence)
    await assert.rejects(open(copy),/wallet-proof/,String(change))
  }
  const raw = structuredClone(current.voucher)
  raw.signature='0x'+'0'.repeat(130)
  await assert.rejects(open(raw),/wallet-proof/)
})

test('historical loan slip verifies the receipt only and cannot borrow a different replay',async()=>{
  const legacy = await open(portable(historical))
  assert.equal(legacy.match,undefined)
  assert(await verifyReceipt(legacy.voucher,{pid:legacy.pid}))
  assert.equal(await verifyPayload(legacy.voucher,current.match),false)
  const imported = await open(current.voucher)
  assert.equal(imported.match,undefined)
  assert.equal(imported.pid,undefined)
})

