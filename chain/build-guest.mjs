import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'

const here = path => fileURLToPath(new URL(path, import.meta.url))
const notices = [...new Set(['viem', '@noble/hashes', '@noble/curves'].map(name =>
  readFileSync(here('../node_modules/' + name + '/LICENSE'), 'utf8').trim()
))].join('\n\n')
const result = await build({
  entryPoints: [here('./guest.js')],
  outfile: here('../public/js/guest.js'),
  platform: 'browser', format: 'esm', target: 'es2020', bundle: true,
  minify: true, legalComments: 'eof', metafile: true,
  banner: { js: '/* POSTWING guest wallet · source in chain/guest.js */' },
  footer: { js: '/* viem and @noble license notices\n' + notices + '\n*/' },
})
console.log('Guest verifier bytes', Object.values(result.metafile.outputs)[0].bytes)
