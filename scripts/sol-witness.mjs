// Local-only Solana message witness. No RPC, submission, transfer or key file.
import { generateKeyPairSync, sign } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { base58 } from '@scure/base'
import { canonical } from '../chain/protocol.js'
import { relayMessage } from '../public/js/express-core.js'
import { verifySolMessage } from '../server/sol-post.js'
import { checkExpress } from './check-express.mjs'

const help = `node scripts/sol-witness.mjs create ticket.json > witness.json
node scripts/sol-witness.mjs verify ticket.json witness.json <expectedAddress>
node scripts/sol-witness.mjs inspect endorsed-ticket.json <expectedAddress>

create ตรวจใบส่งและสร้างพยาน Ed25519 ใช้ครั้งเดียว จด address จาก stderr แยกจากไฟล์
verify ตรวจไฟล์พยานกับใบเดิมและ address ที่จดไว้ แล้วพิมพ์คำขอให้ทีมตรวจเอง
inspect ตรวจใบที่มีตราพยานแล้วกับ address ที่จดไว้

ใช้ - เพื่ออ่านไฟล์หนึ่งจาก stdin ทั้งสามคำสั่งทำงานออฟไลน์และไม่ส่งคำขอ
ลงนามข้อความนอกเชนเท่านั้น ไม่มีธุรกรรมหรือการสร้างบัญชีบน Solana
ไม่เก็บกุญแจสำหรับใช้ซ้ำ ห้ามโอนเงินเข้าที่อยู่นี้`

class Invalid extends Error {}
function requireValid(condition, reason) {
  if (!condition) throw new Invalid(reason)
}
async function input(file, limit) {
  if (/^(?:[\\/]{2}|[a-z]+:\/\/)/i.test(file)) throw Error('file')
  const chunks = []
  let size = 0
  for await (const part of file === '-' ? process.stdin : createReadStream(file)) {
    size += part.length
    if (size > limit) throw Error('oversize')
    chunks.push(part)
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)))
}

function publicWitness(parent, digest, address, signature) {
  const message = relayMessage(digest, 'sol', address)
  requireValid(verifySolMessage(address, message, signature), 'bad-signature')
  return { type: 'postwing-sol-message-v1', parent, digest, address, message, signature }
}

function createWitness(id, digest) {
  // Only the public coordinate is exported. The signing KeyObject remains
  // local to this call and the process exits immediately after printing.
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  const address = base58.encode(Buffer.from(publicKey.export({ format: 'jwk' }).x, 'base64url'))
  const message = relayMessage(digest, 'sol', address)
  const signature = '0x' + sign(null, Buffer.from(message, 'utf8'), privateKey).toString('hex')
  return publicWitness(id, digest, address, signature)
}

async function run([command, file, ...rest]) {
  if (command === '--help' && !file) return console.log(help)
  const lengths = { create: 0, verify: 2, inspect: 1 }
  if (!file || !Object.hasOwn(lengths, command) || rest.length !== lengths[command] ||
      (command === 'verify' && file === '-' && rest[0] === '-')) throw Error('usage')
  const ticket = await input(file, 2 * 1024 * 1024)
  const checked = await checkExpress(ticket, false)
  requireValid(checked.exit === 0, 'invalid-ticket')
  const { id, digest } = checked
  const embedded = ticket.record.marks?.sol
  if (command === 'inspect') {
    requireValid(embedded, 'missing-sol-witness')
    requireValid(embedded.address === rest[0], 'address-mismatch')
    const witness = publicWitness(embedded.parent, embedded.digest, embedded.address, embedded.signature)
    return console.log(JSON.stringify({ status: 'verified-offline', ticket: id, witness }, null, 2))
  }
  requireValid(!embedded, 'already-witnessed')
  if (command === 'create') {
    const witness = createWitness(id, digest)
    console.error('จดที่อยู่สาธารณะไว้แยกจากไฟล์ ใช้เซ็นครั้งเดียว ห้ามโอนเงินเข้า', witness.address)
    return console.log(JSON.stringify(witness, null, 2))
  }
  const [witnessFile, expectedAddress] = rest
  const witness = await input(witnessFile, 8192)
  requireValid(witness?.address === expectedAddress, 'address-mismatch')
  const { address, signature } = witness
  const expected = publicWitness(id, digest, address, signature)
  requireValid(canonical(witness) === canonical(expected), 'witness-mismatch')
  console.error('ตรวจในเครื่องผ่านแล้ว โปรดตรวจคำขอที่แสดงก่อนเลือกส่งเอง ยังไม่ได้ส่งข้อมูล')
  console.log(JSON.stringify({ op: 'express-witness', id, kind: 'sol', address, signature }, null, 2))
}

try {
  await run(process.argv.slice(2))
} catch (error) {
  if (error instanceof Invalid) {
    console.error(error.message)
    process.exitCode = 1
  } else {
    console.error('ตรวจรูปแบบคำสั่งและไฟล์ JSON แบบ UTF-8\n' + help)
    process.exitCode = 2
  }
}
