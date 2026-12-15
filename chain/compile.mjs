import { readFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { posix } from 'node:path'
import { keccak256, toHex } from 'viem'
import solc from 'solc'

const entry = 'chain/Postwing.sol'
const base = new URL('../', import.meta.url)
const read = name => readFileSync(fileURLToPath(new URL(name, base)), 'utf8')

// Include only transitive imports, exactly as compiled, for KUB Scan.
export function standardInput() {
  if (!solc.version().startsWith('0.8.28+commit.7893614a.')) throw Error('Unexpected solc version')
  if (JSON.parse(read('node_modules/@openzeppelin/contracts/package.json')).version !== '5.4.0') throw Error('Unexpected OpenZeppelin version')
  const sources = {}
  function resolve(name) {
    if (Object.hasOwn(sources, name)) return
    if (name !== entry && (!name.startsWith('@openzeppelin/contracts/') || name.includes('..') || !name.endsWith('.sol'))) {
      throw Error('Unexpected source path')
    }
    const content = read(name === entry ? name : 'node_modules/' + name).replaceAll('\r\n', '\n')
    sources[name] = { content }
    for (const match of content.matchAll(/^\s*import\s+(?:[^;]*?\sfrom\s+)?["']([^"']+)["']\s*;/gm)) {
      const file = match[1]
      resolve(file.startsWith('.') ? posix.join(posix.dirname(name), file) : file)
    }
  }
  resolve(entry)
  return {
    language: 'Solidity', sources,
    settings: {
      optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: 'paris',
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'evm.deployedBytecode.immutableReferences'] } },
    },
  }
}

export function compile() {
  const input = standardInput()
  const sourceCode = JSON.stringify(input)
  const output = JSON.parse(solc.compile(sourceCode))
  const issues = output.errors ?? []
  if (issues.length) throw Error(issues.map(x => x.formattedMessage).join('\n'))
  const { abi, evm } = output.contracts[entry].Postwing
  const init = evm.bytecode.object, deployed = evm.deployedBytecode
  if (!init || deployed.object.length / 2 > 24576) throw Error('Unexpected runtime size')
  return {
    abi, bytecode: '0x' + init, runtime: '0x' + deployed.object,
    immutableReferences: deployed.immutableReferences, sourceCode,
    sourceHash: keccak256(toHex(sourceCode)), initHash: keccak256('0x' + init),
    contractName: entry + ':Postwing', compilerVersion: 'v' + solc.version().split('.Emscripten')[0],
  }
}

export function runtimeMatches(artifact, code) {
  if (!code || code.length !== artifact.runtime.length) return false
  const bytes = Buffer.from(code.slice(2), 'hex')
  for (const { start, length } of Object.values(artifact.immutableReferences).flat()) bytes.fill(0, start, start + length)
  return '0x' + bytes.toString('hex') === artifact.runtime
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const c = compile()
  console.log(JSON.stringify({
    compiler: c.compilerVersion, sources: Object.keys(JSON.parse(c.sourceCode).sources).length,
    runtimeBytes: (c.runtime.length - 2) / 2, sourceHash: c.sourceHash, initHash: c.initHash,
  }, null, 2))
}
