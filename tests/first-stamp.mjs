import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {keccak256,toHex} from 'viem'
import {familyPlan,verifyFamilyTx} from '../server/family-contract.js'
import {stampQuery} from '../server/stamp-api.js'
import {stampPreview} from '../server/stamp-preview.js'
import {read} from '../server/mobile-plan.js'

const creation='0x65191936b711a6da38fa3310e6fd798d8cdbd0e224cd3504eacae4307323c4f1'
const txHash='0xbb85ecfa94ae1f70c89fbe6837c8ad3ef64ba61b74cb29d5fdb02d97a9511875'
const id='0x3be53353d1494d59a5b0bb833b8c3969aef38393bd76a55d22052d644ccab243'
const svg=readFileSync(new URL('../public/art/first-stamp.svg',import.meta.url))
const image='data:image/svg+xml;base64,'+svg.toString('base64')
test('the public exhibit uses the exact first token image and has no wallet flow',()=>{
 const page=readFileSync(new URL('../public/stamp.html',import.meta.url),'utf8')
 assert.equal(familyPlan.address,'0x5f3A9D5bbb5EFDd05d0aD44feF719FD679F49676')
 for(const value of [familyPlan.address,txHash,id,'#37893494','/art/first-stamp.svg'])assert.ok(page.includes(value),value)
 assert.doesNotMatch(page,/kub\.js|kub-relay|<form|<input|data-relay|eth_requestAccounts/i)
 assert.equal(createHash('sha256').update(svg).digest('hex'),'feec0ff3a42fe49c621c8cb89c2307016b7bdebc9025437804929ce9bc0db4b9')
})

test('KUB 96 creation and first mint match the compiled contract, lineage and public exhibit',
 {skip:process.env.POSTWING_MAINNET_READ!=='1'},async()=>{
 const {address,data,runtimeHash}=familyPlan
 // Public KUB RPCs prune state. Pin the creation block via its header and
 // canonical transaction, and compare the contract's current runtime hash.
 const [header,code,deploy,receipt]=await read(
  ['eth_getBlockByNumber',[toHex(37893487),false]],['eth_getCode',[address,'latest']],
  ['eth_getTransactionByHash',[creation]],['eth_getTransactionReceipt',[creation]])
 assert.equal(header.hash,receipt.blockHash)
 assert.equal(header.transactions[Number(receipt.transactionIndex)],creation)
 assert.equal(deploy.hash,creation)
 assert.equal(deploy.blockHash,header.hash)
 assert.equal(receipt.transactionHash,creation)
 assert.equal(keccak256(code),runtimeHash)
 assert.equal(receipt.status,'0x1')
 assert.equal(Number(receipt.blockNumber),37893487)
 assert.ok(deploy.input.includes(data.slice(2)))
 const {stamp}=await stampQuery({action:'view',id})
 const {left,right,recipe,variant,share,discoverer,recipient}=stamp
 const fields={left,right,recipe,variant,share,discoverer,recipient,child:id}
 const r=await verifyFamilyTx({fields,txHash})
 assert.equal(r.confirmed,true)
 assert.equal(r.blockNumber,37893494)
 assert.equal(variant,1)
 assert.equal(share,48)
 assert.equal(stampPreview(fields),stamp.image)
 assert.equal(stamp.image,image)
})
