import {existsSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const os=process.platform
const arch=process.arch==='x64'?'amd64':process.arch
const name='@foundry-rs/anvil-'+os+'-'+arch
const path=fileURLToPath(new URL('../node_modules/'+name+'/bin/anvil'+(os==='win32'?'.exe':''),import.meta.url))
const env={...process.env}
if(!env.ANVIL_BIN&&existsSync(path))env.ANVIL_BIN=path
const out=spawnSync(process.execPath,['--test','chain/*.test.mjs'],{env,stdio:'inherit'})
if(out.error)throw out.error
process.exitCode=out.status??1
