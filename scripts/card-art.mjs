// Optimized responsive derivatives. Full arena art remains intact.
// Rebuild on changes to the source WebP files using npm's pinned sharp.
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
for(const [source,out,width,height] of [
 ['isle0','postcard',680],['forge','workshop',488,950],['crew1','crew1-small',318]
]){
 const bytes=await sharp('public/art/'+source+'.webp').resize(width,height,{fit:'cover',position:'center'})
  .webp({quality:out==='crew1-small'?82:74,effort:6}).toBuffer()
 await writeFile('public/art/'+out+'.webp',bytes)
 console.log(out,bytes.length)
}
