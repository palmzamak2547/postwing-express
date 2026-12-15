// Node 24, run from the project root. Never accepts an endpoint or key.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { keccak256, toHex } from 'viem'
import { compile } from './compile.mjs'
import { buildSimulation, inspectSimulation, runKUBSimulation } from './simulate-kub.mjs'
import { canonical } from './protocol.js'
import { verifyReceipt } from './guest.js'

const path = name => new URL('../docs/evidence/'+name+'.json',import.meta.url)
const load = name => JSON.parse(readFileSync(path(name),'utf8'))
const output = 'kub-dry-run'
const artifactName = output + '.artifact'
const hash = value => keccak256(toHex(canonical(value)))
function publicArtifact() {
  const c = compile()
  return {
    compilerVersion:c.compilerVersion,sourceHash:c.sourceHash,initHash:c.initHash,
    bytecode:c.bytecode,abi:c.abi,maskedRuntimeHash:keccak256(c.runtime),
    runtimeBytes:(c.runtime.length-2)/2,immutableReferences:Object.values(c.immutableReferences).flat(),
  }
}
const publicFiles = () => Object.fromEntries(['Goldwing','PvP','Moss','Borrow'].map(k=>[k,load(k)]))
async function checkLocal(files) {
  const digest = {}
  for (const [name,file] of Object.entries(files)) {
    const v = file.voucher || file, meta = file.evidence || file
    const {pid,owner,season,spec,match} = meta
    assert(await verifyReceipt(v,{pid,owner,season,payload:spec || match}),name+' signature or payload mismatch')
    digest[name] = v.digest
  }
  const game = await import('../public/js/battle.js')
  const match = files.PvP.evidence.match
  const result = JSON.parse(JSON.stringify(game.result(game.replay(match.config,match.inputs))))
  assert.deepEqual(result,match.result,'Local replay changed')
  const loan=files.Borrow.match
  assert.equal(loan.source,files.Moss.pid)
  assert.equal(loan.token,files.Moss.voucher.tokenId)
  assert.equal(loan.creator,files.Moss.spec.creator)
  assert.equal(loan.config.helper.id,files.Moss.spec.unit.id)
  const assisted=JSON.parse(JSON.stringify(game.result(game.replay(loan.config,loan.inputs))))
  assert.deepEqual(assisted,loan.result,'Loan replay changed')
  return {digest,replayed:result.digest,assisted:assisted.digest}
}
function saveSimulation(artifact,files,local,summary,response) {
  const computed = inspectSimulation(buildSimulation(artifact,files),response)
  for (const [k,v] of Object.entries(computed)) assert.deepEqual(summary[k],v,k)
  assert.equal(summary.contractInstalled,false)
  assert.deepEqual(summary.before,{deployerNonce:0,targetCode:'0x'})
  assert.deepEqual(summary.after,summary.before)
  const report = {
    method:'eth_simulateV1',
    note:'Read-only simulation on KUB Testnet. The returned state and logs were temporary. No deployment, transaction, ownership or ranking persisted.',
    artifactHash:hash(artifact),local,summary,responseHash:hash(response),response,
  }
  writeFileSync(path(artifactName),JSON.stringify(artifact)+'\n')
  writeFileSync(path(output),JSON.stringify(report,null,2)+'\n')
}
async function main() {
  const args = process.argv.slice(2)
  assert(args.length < 2 && args.every(x=>['--write','--offline','--artifact'].includes(x)),'Unknown argument')
  const files = publicFiles()
  const local = await checkLocal(files)
  const artifact = publicArtifact()
  const plan = buildSimulation(artifact,files)
  const artifactHash = hash(artifact)
  if (args.includes('--artifact')) {
    writeFileSync(path(artifactName),JSON.stringify(artifact)+'\n')
    return console.log(JSON.stringify({artifactHash,local,steps:plan.steps.length}))
  }
  if (args.includes('--offline')) {
    const saved = load(output)
    assert.equal(hash(load(artifactName)),artifactHash,'Artifact mismatch')
    assert.equal(saved.artifactHash,artifactHash,'Recorded compiler input mismatch')
    assert.deepEqual(saved.local,local,'Exhibits differ')
    const computed = inspectSimulation(plan,saved.response)
    for (const [k,v] of Object.entries(computed)) assert.deepEqual(saved.summary[k],v,k)
    assert.equal(hash(saved.response),saved.responseHash)
    return console.log(JSON.stringify({mode:'offline-recheck',replayed:local.replayed,calls:computed.calls,
      reverted:computed.reverted,parentBlock:computed.parentBlock,networkRequests:0}))
  }
  let response
  const summary = await runKUBSimulation(artifact,files,{capture:raw=>{response=raw}})
  if (args.includes('--write')) saveSimulation(artifact,files,local,summary,response)
  const {checks,runtimeHashes,...brief} = summary
  console.log(JSON.stringify(brief,null,2))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error=>{
    console.error('Simulation failed',String(error.message).split('\n')[0].slice(0,125))
    process.exitCode = 1
  })
}

export {publicArtifact,publicFiles,checkLocal,saveSimulation}
