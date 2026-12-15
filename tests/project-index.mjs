import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { eventScore } from '../public/event-score.js'
import { ROSTER } from '../public/js/roster.js'
import { stage, BOSSES, ENEMIES, ISLANDS } from '../public/js/stages.js'
import { familyPlan } from '../server/family-contract.js'
import { serve } from '../scripts/local.mjs'

const file=path=>readFileSync(new URL('../'+path,import.meta.url))
const json=path=>JSON.parse(file(path))
const index=json('public/project.json')
const hash=data=>createHash('sha256').update(data).digest('hex')
const origin='https://postwing.vercel.app'

test('the public project index covers all criteria and refers to actual sources and game content',()=>{
 const schema=json('public/project.schema.json')
 assert.equal(index.$schema,schema.$id)
 assert.deepEqual(Object.keys(index).sort(),schema.required.slice().sort())
 assert.equal(index.schemaVersion,schema.properties.schemaVersion.const)
 assert.deepEqual(index.criteria.map(c=>c.id),['kub','gameplay','ai','demo','solana','usdt'])
 const llms=file('public/llms.txt').toString()
 assert.equal(llms.split(/\r?\n/,1)[0],'# '+index.name)
 for(const c of index.criteria){
  assert.ok(c.claim.length&&c.source.length&&c.evidence.length)
  for(const path of c.source)assert.ok(statSync(new URL('../'+path,import.meta.url)).isFile())
  for(const address of c.evidence)assert.equal(new URL(address).protocol,'https:')
 }
 const html=file('public/index.html').toString()
 const ld=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
 assert.equal(ld['@type'],'VideoGame')
 assert.equal(ld.alternateName,index.name)
 assert.deepEqual(ld.inLanguage,index.game.languages)
 assert.equal(ld.isAccessibleForFree,true)
 for(const url of ['/project.json',origin+'/llms.txt','/evidence.html'])assert.ok(html.includes('href="'+url+'"'))
 const g=index.game
 assert.deepEqual([g.couriers,g.islands,g.enemyTypes,g.bosses],[ROSTER.length,ISLANDS.length,ENEMIES.length,BOSSES.length])
 assert.equal(g.stages,g.islands*15)
 assert.equal(stage(g.stages-1,g.difficulties-1).island,g.islands-1)
 assert.equal(g.walletRequiredToPlay,false)
 assert.equal(index.business.status,'proposal')
})

test('signed fixtures and the mainnet receipts agree with the public claims',()=>{
 const {chain,run,witness,usdt}=index
 const [score,deploy,mint]=chain.transactions
 const {record:r,seal}=json(run.fixture.path)
 const w=json(witness.fixture.path).record
 assert.equal(chain.chainId,96)
 assert.deepEqual([score.address,score.txHash,score.block,run.signedDigest,seal.digest],
  [eventScore.address,eventScore.txHash,eventScore.blockNumber,eventScore.digest,eventScore.digest])
 assert.deepEqual([run.id,run.mode,run.assisted,run.points,run.ticks,run.letters,run.kubBlock,run.solanaSlot],
  [r.id,r.replay.guided?'guided':'free',r.replay.assisted,r.replay.result.score,r.replay.result.ticks,r.replay.result.delivered,r.kub.number,r.sol.slot])
 assert.equal(Number((run.ticks/run.ticksPerSecond).toFixed(2)),run.gameSeconds)
 assert.equal(witness.id,w.id)
 assert.equal(w.marks.sol.parent,run.id)
 assert.equal(witness.solanaTransaction,null)
 assert.equal(usdt.token,r.usdt.token.address)
 assert.equal(usdt.communityTransfer,r.usdt.transfer.tx)
 assert.equal(usdt.gamePayment,null)
 for(const tx of [deploy,mint])assert.equal(tx.address,familyPlan.address)
 for(const tx of chain.transactions){
  assert.equal(tx.explorer,'https://kubscan.com/tx/'+tx.txHash)
  assert.ok(file('public/evidence.html').includes(tx.explorer))
  assert.ok(file('public/llms.txt').includes(tx.explorer))
 }
 assert.equal(hash(file('public/art/first-stamp.svg')),chain.stamp.sha256)
 assert.ok(file('public/stamp.html').includes(chain.stamp.tokenId))
})

test('the evidence download routes match the checked-in files byte for byte',async()=>{
 const app=await serve({port:0})
 try{
  for(const sample of [index.run.fixture,index.witness.fixture]){
   assert.equal(hash(file(sample.path)),sample.sha256)
   const response=await fetch(app.url+new URL(sample.url).pathname)
   assert.equal(response.status,200)
   assert.match(response.headers.get('content-type'),/application\/json/)
   assert.equal(hash(Buffer.from(await response.arrayBuffer())),sample.sha256)
  }
  assert.equal((await fetch(app.url+'/evidence/campaign.json')).status,404)
  for(const path of ['/llms.txt','/project.json','/project.schema.json','/evidence.html']){
   const response=await fetch(app.url+path)
   assert.equal(response.status,200)
   assert.equal(await response.text(),file('public'+path).toString())
  }
 }finally{await app.close()}
})

test('the timestamped verifier report references the same receipts and results',()=>{
 const snapshot=json('public/verification.json')
 assert.match(snapshot.source,/^https:\/\/github\.com\/palmzamak2547\/postwing-express\/tree\/[a-f0-9]{40}$/)
 assert.equal(snapshot.command,index.verification.live)
 assert.ok(Number.isFinite(Date.parse(snapshot.checkedAt)))
 assert.ok(file('public/llms.txt').includes(index.links.verificationReport))
 assert.ok(file('public/evidence.html').includes(snapshot.checkedAt))
 const {report}=snapshot
 assert.equal(report.mode,'live')
 assert.equal(report.rpc,'read-only')
 assert.equal(report.ok,true)
 assert.equal(report.checks.length,8)
 assert.ok(report.checks.every(x=>x.status==='verified'))
 const rpc=report.checks.filter(c=>c.source==='rpc')
 assert.deepEqual(rpc.map(c=>[c.chainId,c.address,c.txHash,c.blockNumber]),
  index.chain.transactions.map(c=>[index.chain.chainId,c.address,c.txHash,c.block]))
 assert.equal(rpc[0].score,index.run.points)
 assert.equal(rpc[2].tokenId,index.chain.stamp.tokenId)
 assert.equal(rpc[2].imageMatches,true)
 assert.deepEqual(report.checks.filter(c=>c.source==='simulation').map(c=>c.ticks),index.experiment.finishTicks)
})

test('verification output represents local checks and unqueried receipts separately',()=>{
 const result=spawnSync(process.execPath,['scripts/verify-evidence.mjs'],{encoding:'utf8'})
 assert.equal(result.status,0,result.stdout)
 const report=JSON.parse(result.stdout)
 assert.equal(report.ok,true)
 assert.equal(report.rpc,'not-read')
 const chain=report.checks.filter(c=>c.source==='rpc')
 assert.equal(chain.length,3)
 assert.ok(chain.every(c=>c.status==='skipped'))
 for(const [i,c] of chain.entries())assert.equal(c.txHash,index.chain.transactions[i].txHash)
 const flights=report.checks.filter(c=>c.source==='simulation')
 assert.deepEqual(flights.map(r=>r.ticks),index.experiment.finishTicks)
 assert.deepEqual(flights.map(r=>r.gustSecond),index.experiment.gustSeconds)
 assert.equal(index.experiment.submitted,false)
 assert.equal(report.checks.filter(c=>c.status==='verified').length,5)
})
