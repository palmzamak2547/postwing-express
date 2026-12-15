// POSTWING cel rig. Local origin between the planted feet, width 92, height 124.
export const INK='#132343',PAPER='#fff4db',GOLD='#ffc138',RED='#f04438',BLUE='#1764ad'
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b))
export const lerp=(a,b,x)=>a+(b-a)*x
export const ease=v=>{const x=clamp(v);return x*x*(3-2*x)}
export const TAU=2*Math.PI
const paths=new Map(),tints=new Map()
export function tint(hex,k){
 const id=hex+'|'+k
 if(tints.has(id))return tints.get(id)
 const c=parseInt(hex.slice(1),16),v=[c>>16,c>>8&255,c&255]
 const color='#'+v.map((n,i)=>Math.round(lerp(n,k>=0?[255,245,219][i]:[20,30,67][i],Math.abs(k))).toString(16).padStart(2,'0')).join('')
 tints.set(id,color)
 return color
}
export function path(d){
 if(typeof d!=='string')return d
 let p=paths.get(d)
 if(!p){p=new Path2D(d);if(paths.size<500)paths.set(d,p)}
 return p
}
const pens=new WeakMap()
export function pen(c){
 c.lineCap='round';c.lineJoin='round'
 const cached=pens.get(c)
 if(cached)return cached
 const draw=(p,f,s=INK,w=3.3)=>{
   if(f){c.fillStyle=f;c.fill(p)}
   if(s&&w>0){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}
 }
 const shape=(d,...style)=>draw(path(d),...style)
 const oval=(x,y,w,h,f,s=INK,b=3.3,a=0)=>{
   c.beginPath();c.ellipse(x,y,Math.max(.01,w),Math.max(.01,h),a,0,TAU)
   if(f){c.fillStyle=f;c.fill()}
   if(s&&b>0){c.lineWidth=b;c.strokeStyle=s;c.stroke()}
 }
 const line=(d,f=INK,w=3)=>shape(d,null,f,w)
 const group=(x,y,r,fn,sx=1,sy=sx)=>{c.save();c.translate(x,y);if(r)c.rotate(r);if(sx!==1||sy!==1)c.scale(sx,sy);fn();c.restore()}
 const rect=(x,y,w,h,r,f,s=INK,l=3)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(f){c.fillStyle=f;c.fill()}if(s&&l){c.strokeStyle=s;c.lineWidth=l;c.stroke()}}
 const star=(x,y,w,col=GOLD,b=INK,l=1.6)=>group(x,y,0,()=>shape('M0 -10 Q2 -3 9 0 Q2 2 0 10 Q-2 3 -9 0 Q-3 -2 0 -10Z',col,b,l),w/10)
 const bolt=(x,y,w,col=GOLD,b=INK)=>group(x,y,0,()=>shape('M0 -10 L7 -10 3 -1 9 -1 -3 12 -1 3 -7 3Z',col,b,1.7),w/10)
 const envelope=(x,y,w,r=0,col=PAPER)=>group(x,y,r,()=>{
   rect(-14,-9,28,18,2,col,INK,2.3)
   shape('M-13 7L-3 -1L2 -1L13 7Z','#ffdd9d',null)
   line('M-13 -7L0 2L13 -7',INK,1.9)
   oval(0,1,3.5,3.5,RED,null);oval(-1.2,-.2,1,.8,'#ffac67',null)
 },w/28)
 const p={c,shape,oval,line,group,rect,star,bolt,envelope}
 pens.set(c,p)
 return p
}
export const makeCanvas=(w,h=w)=>{
  const el=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas')
  el.width=w;el.height=h;return el
}
export function lru(limit){
 const cache=new Map()
 return {get(key,create){
   let p=cache.get(key)
   if(p){cache.delete(key);cache.set(key,p);return p}
   p=create()
   if(cache.size>=limit){const id=cache.keys().next().value;cache.delete(id)}
   cache.set(key,p);return p
 },clear:()=>cache.clear()}
}

