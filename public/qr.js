// QR byte mode with one Reed–Solomon block. Default 4-L uses a 328 px canvas.
// 5-L fits a full NFT ID in its public link on a 360 px canvas.
export function drawQR(canvas,url,extended=false){
 const bytes=new TextEncoder().encode(url)
 const ctx=canvas.getContext('2d')
 const size=extended?37:33,count=extended?108:80,parity=extended?26:20
 if(bytes.length>count-2||!ctx)return false
 const data=new Uint8Array(count)
 data[0]=0x40|(bytes.length>>4)
 data[1]=bytes.length<<4
 for(let i=0;i<bytes.length;i++){
  data[i+1]|=bytes[i]>>4
  data[i+2]=bytes[i]<<4
 }
 for(let i=bytes.length+2;i<count;i++)data[i]=(i-bytes.length)%2?0x11:0xec

 // Reed–Solomon generator over GF(256), primitive polynomial x^8 + x^4 + x^3 + x^2 + 1.
 function mul(a,b){
  let v=0
  while(b){if(b&1)v^=a;a=(a<<1)^(a&128?0x11d:0);b>>=1}
  return v
 }
 const poly=[1],words=new Uint8Array(count+parity)
 for(let i=1,r=1;i<=parity;i++,r=mul(r,2)){
  poly.push(0)
  for(let j=i;j>0;j--)poly[j]^=mul(poly[j-1],r)
 }
 words.set(data)
 for(let i=0;i<count;i++)for(let j=1;j<=parity;j++)words[i+j]^=mul(words[i],poly[j])
 words.set(data)

 const m=Array.from({length:size},()=>new Uint8Array(size).fill(2))
 for(const [cx,cy] of [[3,3],[size-4,3],[3,size-4],[size-7,size-7]]){
  const radius=cx===size-7?2:4
  for(let y=Math.max(0,cy-radius);y<=Math.min(size-1,cy+radius);y++)
   for(let x=Math.max(0,cx-radius);x<=Math.min(size-1,cx+radius);x++){
    const d=Math.max(Math.abs(y-cy),Math.abs(x-cx))
    m[y][x]=Number(radius===2?d!==1:d!==2&&d!==4)
   }
 }
 for(let i=8;i<size-8;i++)m[6][i]=m[i][6]=1-i%2
 // Both copies of the format word for error level L and mask 0.
 for(let i=0;i<15;i++){
  const bit=(0x77c4>>i)&1
  if(i<8){m[i<6?i:i+1][8]=bit;m[8][size-1-i]=bit}
  else{m[8][i===8?7:14-i]=bit;m[size-15+i][8]=bit}
 }
 m[size-8][8]=1
 let bit=0,up=true
 for(let right=size-1;right>0;right-=2,up=!up){
  if(right===6)right--
  for(let i=0;i<size;i++){
   const y=up?size-1-i:i
   for(let x=right;x>=right-1;x--)if(m[y][x]===2){
    m[y][x]=((words[bit>>3]>>(7-bit%8))&1)^Number((x+y)%2===0)
    bit++
   }
  }
 }
 ctx.fillStyle='#fff';ctx.fillRect(0,0,(size+8)*8,(size+8)*8)
 ctx.fillStyle='#102345'
 for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(m[y][x])ctx.fillRect((x+4)*8,(y+4)*8,8,8)
 return true
}
