// Optional asset authoring tool. Only the first squad needs these icons before
// the large, detailed portraits stream in. See launchIds in public/js/ui.js.
import {createRequire} from 'node:module'
const sharp=createRequire(import.meta.url)('sharp')
const ids=[0,1,2,3,16,17,4,5,6], size=128
const cells=await Promise.all(ids.map(async (id,slot)=>{
 const sheet=sharp('public/art/crew'+Math.floor(id/9)+'.webp')
 const {width,height}=await sheet.metadata(), w=width/3
 if(width!==height||!Number.isInteger(w))throw Error('Expected 3 × 3 portrait grid')
 const input=await sheet.extract({left:id%3*w,top:Math.floor(id/3)%3*w,width:w,height:w})
   .resize(size,size).png().toBuffer()
 return {input,left:slot%3*size,top:Math.floor(slot/3)*size}
}))
console.log(await sharp({create:{width:size*3,height:size*3,channels:4,background:'#00000000'}})
 .composite(cells).webp({quality:86,effort:6}).toFile('public/art/dispatch.webp'))

