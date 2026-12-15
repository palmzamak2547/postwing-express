// Build a hash-to-path map, without copying the game. Never ship private source masters.
import {readdirSync,writeFileSync,readFileSync} from 'node:fs'
import {put} from './archive.mjs'
const files=readdirSync('public',{recursive:true}).map(k=>k.replaceAll('\\','/')).filter(k=>/\.(?:png|webp|mp3|woff2|ico)$/.test(k)).sort()
const rows=[],jobs=[...files]
const worker=async()=>{while(jobs.length){const key=jobs.shift()
 const remote=await put('public/'+key)
 rows.push([key,remote])
}}
await Promise.all(Array.from({length:5},worker))
writeFileSync('media.json',JSON.stringify(Object.fromEntries(rows.sort(([a],[b])=>a.localeCompare(b))),null,2)+'\n')
console.log(files.length+' objects, '+files.reduce((s,k)=>s+readFileSync('public/'+k).length,0)+' bytes')

