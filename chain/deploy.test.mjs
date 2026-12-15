import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { standardInput } from './compile.mjs'
import { verifySource, verificationForm } from './deploy.mjs'
import { SCAN, SIGNER, TARGET } from './protocol.js'

const input = standardInput()
const artifact = {
  sourceCode: JSON.stringify(input), compilerVersion: 'v0.8.28+commit.7893614a',
  contractName: 'chain/Postwing.sol:Postwing',
}
const accepted = {
  name: 'Postwing', source_code: input.sources['chain/Postwing.sol'].content,
  compiler_version: artifact.compilerVersion.slice(1), is_verified: true, is_partially_verified: false,
}

test('verification sends exact Paris standard input and one constructor argument', () => {
  const form = verificationForm(artifact)
  assert.equal(form.get('contractaddress'), TARGET)
  assert.equal(form.get('constructorArguments'), SIGNER.toLowerCase().slice(2).padStart(64, '0'))
  assert.equal(form.get('contractname'), artifact.contractName)
  assert.equal(form.get('codeformat'), 'solidity-standard-json-input')
  assert.equal(form.get('sourceCode'), artifact.sourceCode)
  assert.equal(input.settings.evmVersion, 'paris')
  assert.equal(accepted.source_code, readFileSync(new URL('./Postwing.sol', import.meta.url), 'utf8').replaceAll('\r\n', '\n'))
  assert(Object.keys(input.sources).every(path => path.endsWith('.sol')))
  assert(!artifact.sourceCode.includes('POSTWING_PROOF_KEY'))
})
test('an acknowledged upload alone cannot pass verification', async () => {
  const calls = [], delays = []
  const request = async (url, options) => {
    assert(url.startsWith(SCAN + '/api'))
    calls.push(options.method || 'GET')
    if (options.body) return Response.json({ status: '1' })
    if (calls.length < 3) return Response.json({}, { status: 404 })
    if (calls.length === 3) return Response.json({ ...accepted, is_partially_verified: true })
    if (calls.length === 4) return Response.json({ ...accepted, source_code: 'different' })
    if (calls.length === 5) return Response.json({ ...accepted, compiler_version: '0.8.22' })
    return Response.json(accepted)
  }
  assert(await verifySource(artifact, request, async ms => delays.push(ms)))
  assert.deepEqual(calls, ['GET', 'POST', 'GET', 'GET', 'GET', 'GET'])
  assert(delays.length === calls.length - 1 && delays.every(n => n >= 5000))
})
test('an already verified contract needs no upload and a rate limit stops the attempt', async () => {
  let calls = 0
  assert(await verifySource(artifact, async () => { calls++; return Response.json(accepted) }))
  assert.equal(calls, 1)
  assert.equal(await verifySource(artifact, async () => { calls++; return Response.json({}, { status: 429 }) }), false)
  assert.equal(calls, 2)
})
