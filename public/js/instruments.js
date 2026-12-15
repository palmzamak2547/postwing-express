// Pocket-size instruments cut from the same wax, paper and brass as the postbag.
// Keep these in hand space. A pose drives the stroke and the small answer note.
import {INK as N,PAPER as W,GOLD as G,RED as R,clamp,lru,makeCanvas,pen} from './ink.js'
const wood='#9b3d2d',bamboo='#f6ac54',teal='#21c3b1'
const stamps=lru(12)
function draw(p,id){
 const {shape:s,line:l,oval:o,rect,group:g}=p
 switch(id){
 case 'lute':
   g(0,1,-.86,()=>{
     rect(0,-4,31,8,2,wood,N,2.6)
     rect(22,-4.6,11,9.2,2,G,N,2.4)
     for(const dx of [25,30])for(const y of [-1,1])o(dx,5.5*y,2.2,1.75,bamboo,N,1.4)
     o(-1,1,13,12,wood,N,2.8)
     o(-.5,-.5,12,10.3,bamboo,N,1.5)
     o(3,-.5,4.25,4.2,wood,W,1)
     l('M-8 -4V4',N,2.5)
     l('M14 -3V3 M17 -3V3 M20 -3V3',G,1.4)
     l('M-8 -1.8L30 -1.8M-8 -.65L30 -.65M-8 .65L30 .65M-8 1.8L30 1.8',W,.59)
     l('M-8 -6Q-4 -9 0 -8',W,1.5)
   })
   break
 case 'flute':
   g(2,-4,-.69,()=>{
     rect(-16,-4,44,8,2,bamboo,N,2.5)
     rect(-16,-4,6,8,1,R,N,1.5)
     rect(24,-4,4,8,1,G,N,1.5)
     l('M-8 -2H21','#ffe1a4',1.4)
     for(let x=-3;x<=21;x+=4)o(x,.1,1.24,1.35,N,null)
     l('M18 5Q23 15 29 8',N,3.8);l('M18 5Q23 15 29 8',teal,1.75)
     s('M27 8L35 4L36 11L28 11Z',R,N,1.6)
   })
   break
 case 'drum':
   g(5,-4,.48,()=>{
     s('M-12 -9L12 -9Q12 0 5 4Q3 14 10 17Q0 22 -10 17Q-3 14 -5 4Q-12 0 -12 -9Z',wood,N,2.8)
     s('M-12 -9H12L10 1L0 7L-11 1Z',R,N,1.9)
     l('M-10 -6L-7 2L-3 -5L0 4L4 -5L8 1L10 -7',G,1.8)
     o(0,-10,13.3,5.6,W,N,2.6);o(0,-10,4.8,2.4,'#925435',null)
     l('M-5 13Q0 16 5 13',G,2.3)
   })
   break
 case 'khaen':
   g(3,-3,.29,()=>{
     for(let i=0;i<7;i++){
       const h=30+[0,3,5,8,6,3,1][i]
       rect(i*3.45-12,10-h,3.85,h,.92,i%2?G:bamboo,N,1.55)
     }
     l('M-12 -16L12 -16 M-12 6L12 6',N,2.5)
     s('M-14 -7Q-7 -10 12 -8L12 -1Q-7 1 -14 -3L-19 -3L-19 -7Z',wood,N,2.2)
     l('M-11 -6L9 -6',G,1.6)
     rect(-3,-8,7,7,2,teal,N,1.5)
   })
   break
 case 'ranat':
   g(5,0,-.04,()=>{
     rect(-7,2,14,8,2,wood,N,2)
     s('M-21 -13Q-1 -2 21 -13Q17 5 0 5Q-17 5 -21 -13Z',R,N,2.7)
     l('M-16 -6Q0 6 16 -6',G,2.5)
     for(let i=-4;i<5;i++)g(i*4.3,-7.5-i*i*.33,-i*.13,()=>rect(-2.1,-4,4.2,7.1,.6,bamboo,N,1.2))
     l('M-8 -3L9 -19 M5 -4L-10 -19',N,2.05)
     for(const x of [-10,9])o(x,-19,3.25,3.3,W,N,1.4)
   })
   break
 case 'chime':
   l('M-8 -11Q7 -30 18 -13Q29 2 17 6',N,4)
   l('M-8 -11Q7 -30 18 -13Q29 2 17 6',R,2.15)
   for(let j=0;j<2;j++)g(j?13:0,j?3:-9,j?2.57:-.48,()=>{
     s('M-10 0Q-7 -11 0 -9Q7 -10 10 0Z',G,N,2.3)
     o(0,0,10.7,3.5,bamboo,N,2)
     l('M-5 -5L-2 -7',W,2.2)
     o(0,-9,2.7,2.3,R,N,1.4)
   })
   break
 }
}
// Cache static detail once per scale. The moving wrist and notes remain live.
export function instrument(p,id,stroke=0,still=false,quality=2){
 const scale=quality>2?4:2,weight=clamp(stroke)
 const sheet=stamps.get(id+'/'+scale,()=>{
   const el=makeCanvas(64*scale,56*scale),c=el.getContext('2d')
   c.scale(scale,scale);c.translate(22,36);draw(pen(c),id)
   return el
 })
 p.group(0,0,still?0:-.2*weight,()=>p.c.drawImage(sheet,-22,-36,64,56))
 if(!still&&weight>.02){
   p.group(21+weight*5,-11-weight*16,.28-weight*.55,()=>{
     p.line('M-2 -2V-11L5 -9',N,4.5);p.line('M-2 -2V-11L5 -9',G,1.9)
     p.oval(-5,-1,4.2,3,G,N,1.9,-.26)
   },Math.min(1,weight*2))
 }
}
