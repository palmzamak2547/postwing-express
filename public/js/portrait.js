import {INK as N,PAPER as W,GOLD as G,RED as R,BLUE as B,pen,path,tint,lru,makeCanvas} from './ink.js'
import {pinFor,enamelFor} from './postmark.js'
import {PALETTE} from './forge.js'
import {instrument} from './instruments.js'
const faces=lru(110),viewColors=['#44d3a7','#4798fa','#bc85fd','#ffb633']
export const rainbow=['#ff5252','#ff9b26','#ffdf43','#4ad58f','#28b9f0','#9e73ff']
export function swatch(r){return viewColors[r.rarity-1]||'#6bebe1'}
const goggles=(p,gold)=>{
 const {shape:s,line:l,oval:o,group:g}=p
 l('M-39 -6Q-2 -17 39 -8','#58372e',10)
 l('M-38 -8Q-2 -19 39 -11',N,2.4)
 l('M-8 -14Q3 -22 15 -14',N,8);l('M-8 -14Q3 -22 15 -14',gold,3.7)
 for(const side of [-1,1])g(side<0?-12:20,-17,side*.19,()=>{
   o(0,0,16.1,14.7,gold,N,3.2)
   o(0,0,11.9,10.3,'#138ad5',N,2)
   s('M-10 -2Q1 -10 11 -3 Q11 7 1 9 Q-10 10 -10 -2','#49d5f7',null)
   s('M-10 0 Q-9 -8 -1 -9L4 -8L-7 3Z M5 -6 L8 -5 L0 4 L-3 4Z','#fffef1',null)
   l('M-11 -9Q-8 -13 -1 -13',W,1.6)
 },side<0?1:.92)
}
// A sealed cloth pin stays on the courier in portraits and in battle.
export function clothPin(p,style,x,y,r,enamel){
 if(!style)return
 const {shape:s,line:l,oval:o,group:g,rect,star,bolt}=p
 g(x,y,-.10,()=>{
   const field=enamel||(style==='lotus'?'#197379':style==='silk'?'#312a74':'#115089')
   o(0,0,11.8,11.8,N,null)
   o(0,0,10,10,field,G,1.8)
   if(style==='batik'){
     // Ink-blue ground, wax-white outlines and alternating sea-flower petals.
     for(let j=0;j<5;j++)g(0,0,j*Math.PI*2/5,()=>{
       s('M0 0C-4 -3 -2 -8 0 -8C3 -8 3 -3 0 0Z',j%2?'#2cd7cf':'#fc8274',W,1.05)
       o(3.8,-5.8,.82,.82,W,null)
     })
     o(0,0,2.1,2.1,G,W,1)
   }else if(style==='tea'){
     s('M-2 3Q-6 -4 6 -7Q9 3 -2 3Z','#64d962',W,1.5)
     s('M-1 4Q-8 6 -8 -2Q-1 -3 -1 4Z','#dbf477',W,1.2)
     l('M-2 7Q-2 1 4 -4',G,1.7)
   }else if(style==='silk'){
     s('M-8 0L-5 -3V-5H-3L0 -8L3 -5H5V-3L8 0L5 3V5H3L0 8L-3 5H-5V3Z','#ff8182',W,1.2)
     s('M0 -4L4 0L0 4L-4 0Z',G,N,1.1)
   }else if(style==='check'){
     l('M-4 -6V6M4 -6V6','#21dee4',3);l('M-7 -3H7M-7 3H7','#ff8a81',3);rect(-2,-2,4,4,0,G,null)
   }else if(style==='wave'){
     l('M-7 -2Q-4 -6 0 -2T7 -2M-6 3Q-3 0 0 3T6 3','#91ffff',2.5)
   }else if(style==='sun'||style==='sunwave'){
     const above=style==='sunwave'
     g(0,above?-2:0,0,()=>{
       for(let i=0;i<(above?5:8);i++)g(0,0,(i-2)*Math.PI/4,()=>l('M0 -5L0 -6.6',W,1.5))
       o(0,0,above?3.7:4.1,above?3.7:4.1,G,'#ff9e42',1)
     })
     if(above)l('M-7 2Q-5 0 -1 2T7 2M-4 5Q-2 4 0 5T4 5','#8efff1',2)
   }else if(style==='shell'){
     s('M-3 6Q-1 4 -5 1Q-10 -5 -5 -5Q-3 -9 0 -7Q4 -9 5 -5Q10 -5 5 1Q1 4 3 6Z','#ff8d91',W,1.6)
     l('M-4 -4L-1 2M0 -6V1M4 -4L1 2','#ffd5bb',1.35)
     o(0,3,2.6,2.4,W,'#e47263',1)
   }else if(style==='boat'){
     s('M-7 -2Q0 1 5 -3L6 -7L8 -6L5 3H-4Z',G,W,1.1)
     l('M-5 5Q-3 3 0 5T5 5','#70ebe8',1.8)
     l('M3 -4L1 -6M5 -4L6 -2','#ff7660',2)
   }else if(style==='parasol'){
     l('M-1 -6L1 5Q2 8 4 5',G,2)
     s('M-8 1Q-1 -11 8 -2Q5 -3 3 0Q0 -1 -2 1Q-5 0 -8 1Z','#ff7174',W,1.4)
     l('M-2 0L-1 -5L3 -1',G,1.4)
   }else if(style==='dugong'){
     s('M-7 1Q-7 -6 -1 -5Q3 -5 4 0L7 -3V3Q2 6 -2 3Q-7 5 -7 1Z','#69d8e0',W,1.25)
     o(-3,-1.3,1.45,1.45,N,null)
     l('M-1 1L1 5',W,2.2)
   }else if(style==='gate'){
     s('M-7 -1L-5 -2L-6 -5L-3 -4L0 -8L3 -4L6 -5L5 -2L7 -1Z',G,W,1)
     l('M-4 0V5M4 0V5M-5 5H5',G,2)
   }else if(style==='peak'){
     o(3,-3,3.5,3.5,G,null)
     s('M-7 3L-2 -5L2 1L4 -1L7 4L1 6Z','#3dc490',W,1.5)
   }else if(style==='elephant'){
     o(-5,-1,3.2,4.5,'#ffa4a1',W,1)
     o(5,-1,3.2,4.5,'#ffa4a1',W,1)
     o(0,-2,4.9,5,W,null)
     l('M0 1Q0 8 4 5',W,2.7)
     o(-2,-2,1,1,N,null);o(2,-2,1,1,N,null)
   }else if(style==='star')star(0,0,8,G,W,1.4)
   else if(style==='bolt')bolt(0,0,7,G,W)
   else if(style==='lotus'){
     s('M0 6Q-7 4 -8 -3Q-3 -2 0 2Q3 -2 8 -3Q7 4 0 6Z','#ffa4c5',W,1.2)
     s('M0 4Q-5 0 0 -8Q5 -1 0 4Z','#f76b9b',W,1.1)
   }else if(style==='bloom'){
     for(let i=0;i<5;i++)g(0,0,Math.PI*i*.4,()=>o(0,-4.6,2.5,3,W,null))
     o(0,0,3,G,N,1)
   }else if(style==='flame'){
     s('M0 -8Q8 -2 6 3Q4 9 -3 6Q-8 4 -5 -3L-2 0Z',R,G,1.7)
     o(0,3,2.7,3.1,G,null)
   }else if(style==='paw'){
     for(const [px,py] of [[-5,-2],[0,-5],[5,-2]])o(px,py,2,2.4,W,null)
     o(0,4,4,3,G,null)
   }
 },r/10)
}
function headdress(p,u){
 const {shape:s,line:l,oval:o,group:g,rect,star,bolt,envelope}=p
 const col=u.accent,low=tint(col,-.38),gold=u.evolved?'#ffdb66':G,hat=u.hat
 if(hat==='straw'){
   // Woven crown, folded brim and a tiny wax-sealed note on the band.
   s('M-29 -12L-23 -32Q-22 -39 -10 -41Q8 -45 19 -38Q24 -35 27 -15Z','#ef9a33',N,3.2)
   s('M-24 -20L-20 -32Q-18 -39 1 -39Q13 -39 17 -35L22 -22Z','#ffda74',null)
   l('M-16 -34L-12 -32M-5 -36L0 -34M7 -35L12 -33M-19 -28L-15 -26M-9 -30L-5 -28M3 -29L7 -27','#da8331',1.9)
   s('M-26 -22Q-4 -20 25 -27L27 -16L-28 -9Z',col,N,2.5)
   s('M-48 -3Q-44 -14 -26 -15Q5 -12 28 -20Q47 -19 49 -11Q50 -6 36 -6Q14 -8 -16 -3Q-49 3 -48 -3Z','#ffcf60',N,3)
   l('M-37 -8Q-32 -10 -28 -10M-23 -10L-15 -10M20 -13L28 -14M34 -14L40 -13','#f28429',2.2)
   l('M-12 -9Q0 -8 12 -11',W,2)
   envelope(11,-23,14,-.18)
 }else if(hat==='goggles'||hat==='pilot'){
   if(hat==='pilot')s('M-39 9Q-48 -34 0 -37Q36 -36 39 -7Q20 -12 -17 -5L-28 11Z',low)
   goggles(p,gold)
 }else if(hat==='wizard'){
   s('M-37 -6Q-28 -26 -38 -43Q-16 -30 -5 -42L8 -52Q20 -37 23 -15L37 -8Q12 -7 -37 -6Z',col)
   s('M-30 -31Q-21 -22 -19 -16L13 -20L5 -40L-4 -26Z',tint(col,.35),null)
   s('M-46 -5Q-38 -16 -7 -16Q21 -20 46 -10C29 -9 4 -13 -20 -5L-43 2Z',col)
   star(6,-30,9,gold);star(-10,-23,3,W,null)
 }else if(hat==='doctor'){
   s('M-12 -27L7 -35L20 -17L5 -12L-18 -14Z',W,N,2.5)
   s('M2 -17L-5 -24Q-8 -32 2 -28Q10 -32 9 -24Z','#ee5577',null)
 }else if(hat==='nurse'){
   s('M-16 -14L-20 -31Q1 -40 22 -31L18 -14Z',W,N,2.8)
   s('M-16 -17L-17 -22Q0 -25 20 -20L18 -14Z','#f9b7b9',null)
   s('M1 -19L-6 -26Q-8 -35 1 -30Q10 -35 8 -26Z','#e44566',N,1.2)
 }else if(hat==='crown'||hat==='horn'){
   s('M-21 -12L-31 -38L-10 -30L-1 -48L11 -30L31 -38L21 -12Q-1 -17 -21 -12Z',gold,N,3)
   s('M-24 -25L-3 -20L24 -25L21 -12Q-1 -17 -21 -12Z','#f49224',null)
   l('M-21 -16Q0 -20 21 -16',W,2.6);star(0,-27,8,col)
 }else if(hat==='flower'){
   g(-25,-20,-.21,()=>{
     for(let i=0;i<5;i++)g(0,0,i*1.257,()=>o(0,-9,7,8,col,N,1.8))
     o(0,0,6,6,G,N,2)
   })
 }else if(hat==='leaf'){
   s('M0 -22Q-3 -45 -24 -38Q-22 -18 0 -22Q23 -21 23 -43Q4 -44 0 -22Z','#94d651',N,2.6)
   l('M-13 -31Q-3 -26 0 -22Q6 -32 15 -36','#4f8a32',2)
 }else if(hat==='star'||hat==='cape'){star(-24,-19,12,gold,N,2.5);star(-24,-20,6,W,null)}
 else if(hat==='band'){
   s('M-38 -11Q-1 -21 39 -12L40 -3Q-3 -13 -38 0Z',W,N,2.5)
   o(12,-10,5,5,R,null)
   s('M-36 -9Q-54 -24 -51 -9L-41 -5Q-55 -4 -52 3L-35 -2Z',R,N,2)
 }else if(hat!=='scarf'){
   if(hat!=='visor'){
     o(-7,-35,5,3,gold,N,2)
     s('M-40 -3C-40 -48 29 -48 34 -10L-19 -5L-37 2Z',col,N,3)
     s('M-36 -10Q-35 -26 -12 -31Q-21 -22 -20 -12Z',tint(col,.42),null)
     l('M-7 -34Q8 -31 7 -13',low,1.6)
   }
   s('M-40 -2Q-1 -19 36 -11L39 -4Q-3 -9 -39 4Z',low,N,2.7)
   if(hat==='backcap')s('M-37 -7Q-57 -8 -52 -2Q-49 2 -32 1Z',col,N,3)
   else s('M-23 -5Q4 -16 36 -10Q56 -9 50 -3Q46 0 28 -2Q9 -7 -23 0Z',col,N,2.5)
   if(hat==='mechanic')bolt(11,-22,9)
   else if(hat!=='visor')envelope(10,-22,16,-.1)
 }
 if(u.evolved){
   for(const side of [-1,1])g(side===-1?-32:31,-7,side*.25,()=>{
     s('M-1 9L-4 0Q6 -13 17 -20Q18 -12 13 -7L20 -10Q19 -1 11 1L15 2Q10 9 -1 9Z',W,N,2.4)
     l('M1 3L12 -6',gold,3)
     star(0,2,6,gold)
   },side,1)
 }
}
function ears(p,u,col){
 const {shape:s,line:l,oval:o,group:g}=p,k=u.kind,dark=tint(col,-.4)
 for(const dir of [-1,1])g(0,0,0,()=>{
   if(k==='redpanda'){
     s('M12 -14Q17 -34 32 -38Q45 -41 43 -20Q43 -9 33 -4Z',W,N,3.5)
     s('M21 -15Q29 -30 36 -30Q41 -23 34 -10Z','#733238',null)
     s('M27 -15L35 -24L33 -13Z','#ff9887',null)
   }else if(k==='hornbill'){
     if(dir===-1)s('M13 -13Q23 -38 42 -34L35 -23Q45 -26 47 -21Q41 -16 34 -6Z',col,N,3)
   }else if(['cat','tiger','fox','bat','raccoon'].includes(k)){
     const point=k==='fox'||k==='bat'
     s(point?'M10 -17L38 -55Q44 -59 42 -44L40 6Z':'M8 -13L31 -39Q37 -45 39 -32L40 6Z',col,N,3.6)
     s(point?'M20 -17L37 -44L35 -7Z':'M16 -14L33 -32L35 -4Z',k==='bat'?dark:N,null)
     s(point?'M25 -17L34 -35L34 -11Z':'M22 -14L31 -25L32 -8Z','#fa8d79',null)
   }else if(k==='rabbit'){
     g(19,-14,.32,()=>{
       o(0,-18,10,26,col,N,3.4)
       o(0,-17,5,19,'#ffaaa8',null)
     })
   }else if(k==='deer'||k==='dragon'){
     l('M19 -15Q29 -28 27 -43M25 -29L36 -36',N,10)
     l('M19 -15Q29 -28 27 -43M25 -29L36 -36',k==='deer'?'#b47644':G,5)
     s('M26 -11Q46 -27 50 -17Q50 -7 34 -2Z',col)
   }else if(k==='axolotl'){
     l('M29 -7L46 -19 M29 -4L52 -4 M29 1L46 12',N,12)
     l('M29 -7L46 -19 M29 -4L52 -4 M29 1L46 12',u.accent,7)
   }else if(k==='owl')s('M14 -10L37 -29L34 6Z',dark)
   else if(k==='elephant'){o(34,1,21,27,col,N);o(37,2,13,18,tint(col,.45),null)}
   else if(k==='frog'||k==='rhino'||k==='turtle'||k==='penguin'||k==='falcon'){}
   else if(k==='sheep'){o(30,-9,15,15,W);o(31,9,16,16,W)}
   else if(k==='squirrel'){s('M15 -15Q19 -34 34 -37Q31 -31 37 -24L36 -5Z',col);o(28,-18,5,9,'#ffb19a',null)}
   else {const rad=k==='mouse'?17:k==='panda'?13:10
     o(29,-15,rad,rad,k==='panda'?N:col,N,3.3)
     if(k!=='panda')o(29,-15,rad*.63,rad*.62,dark,null)
   }
 },dir,1)
}
const baseFace='M-39 2Q-38 -22 -17 -24Q4 -28 23 -21Q38 -15 40 0L42 9Q44 25 26 31Q1 39 -22 31Q-43 25 -40 6Z'
function hornbillBeak(p,mood){
 const {shape:s,line:l,oval:o}=p,open=mood===2||mood===4
 // The casque rises above the upper bill. The lower bill opens with the call.
 s(open?'M-1 14L42 16Q21 38 9 31Q1 27 -1 14Z':'M-1 14L44 18Q8 37 -1 14Z',open?'#722c34':'#f38c25',N,2.7)
 if(open)s('M7 25Q18 20 24 26Q14 35 7 25Z','#ff9493',null)
 s('M-1 14Q2 8 17 8Q29 7 42 11Q56 15 55 29Q54 33 51 29Q46 22 34 22Q10 24 -1 14Z','#ffba2e',N,3)
 s('M5 14Q20 9 34 12Q48 14 51 23Q42 17 34 17Q16 18 5 14Z','#ffe87b',null)
 s('M42 12Q57 18 54 30Q49 24 44 22Q47 17 42 12Z',N,null)
 s('M15 8Q16 -1 23 -3Q31 -4 39 -6Q45 -6 42 3L40 10Q31 7 15 8Z','#ff8d26',N,2.6)
 s('M20 4Q21 0 27 0L38 -3L36 2Q29 5 20 4Z','#ffdd5b',null)
 l('M40 -4L38 3',N,2.6)
 o(11,13,2.7,1.3,'#bd4a1d',null)
}
// Each silhouette has its own eye line, expression and hat fit. These shapes
// bake into the same two-resolution mood cache as the original couriers.
function friendMask(p,u,d,paint){
 const {c,shape:s,line:l,group:g}=p
 s(d,u.hue,null)
 c.save();c.clip(path(d))
 s('M-28 -27Q-47 9 -22 23Q6 36 39 15L57 39H-52V-23Z',tint(u.hue,-.19),null)
 paint()
 if(u.color==='rainbow'){
   for(let i=0;i<rainbow.length;i++)g(i*3,-i*.8,0,()=>l('M-40 12Q-31 -9 -29 -29',rainbow[i],4.1))
 }
 c.restore();l(d,N,3.4)
}
function friendEyes(p,mood,left,right,y,outline=false,scale=1){
 const {group:g,line:l,oval:o}=p
 for(const side of [-1,1]){
   const x=side<0?left:right
   g(x,y,side*.05,()=>{
     if(mood===1||mood===2||mood===5){
       l(mood===1?'M-5 0Q0 4 5 0':mood===2?'M-6 1Q0 -7 6 1':side<0?'M-5 -3L4 1L-5 5':'M5 -3L-4 1L5 5',outline?W:N,3.4)
     }else{
       if(outline)o(.8,0,6.7,9.3,W,null)
       o(1,0,5.1,8.1,N,null);o(1.6,4,2.6,2.1,'#304a72',null)
       o(2,-3,1.9,2.5,'#fffff6',null)
       if(mood===3)l(side<0?'M-7 -10L5 -6':'M-5 -6L7 -10',N,3)
     }
     o(side<0?-7:6,9.8,5.8,3.2,mood===5?'#bf837a':'#ff8982',null)
   },scale)
 }
}
function grin(p,mood){
 const {shape:s,line:l}=p
 if(mood===2||mood===4){
   s('M-9 0Q-1 3 9 0Q7 11 0 11Q-7 11 -9 0Z','#6b2838',N,2.2)
   s('M-6 6Q-1 3 6 6Q0 14 -6 6Z','#ff908c',null)
 }else l(mood===5||mood===3?'M-5 5Q0 0 6 5':'M-7 0Q0 7 8 0',N,2.6)
}
function puppy(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p
 const fur=u.hue,ear=tint(fur,-.43),cream='#fff0cd'
 // A big blaze and a smaller eye patch, with two weighted drooping ears.
 friendMask(p,u,'M-38 2Q-38 -19 -18 -24Q3 -30 24 -21Q38 -14 39 3Q48 19 29 29Q10 39 -17 32Q-40 29 -38 2Z',()=>{
   s('M-34 -8Q-21 -23 -8 -15Q6 -6 1 7Q-3 16 -12 16Q-28 16 -34 -8Z',tint(fur,-.26),null)
   s('M1 -28Q12 -22 8 -15Q1 3 7 6Q1 9 -7 10Q-21 12 -20 25Q-12 39 11 39Q45 39 40 20Q34 9 24 11Q12 11 15 0Q20 -16 10 -26Z',cream,null)
   o(-9,-5,5.2,2.4,cream,null,0,-.22);o(26,-5,4.7,2.4,cream,null,0,.22)
 })
 const flying=mood===2||mood===4
 for(const side of [-1,1])g(side*26,-16,flying?-.095*side:.06*side,()=>{
   s('M-6 0Q1 -8 11 -2C25 9 31 29 22 36Q14 43 8 34Q2 26 2 14Q3 5 -6 0Z',ear,N,3.4)
   s('M6 4Q21 14 22 29Q15 28 12 19Q11 10 6 4Z',tint(fur,-.14),null)
   l('M11 24Q11 29 15 32',tint(fur,.34),2.4)
 },side,1)
 headdress(p,u)
 friendEyes(p,mood,-9,24,5.5,u.color==='black'||u.color==='brown',.98)
 if(mood!==3&&mood!==5){
   s(flying?'M2 18Q7 16 16 18L15 26Q14 33 8 32Q2 32 2 25Z':'M3 18H15V22Q15 29 9 29Q4 29 3 23Z','#ff8183',N,2.1)
   l('M9 21V25','#c3465c',1.8)
 }
 l(mood===5||mood===3?'M2 21Q8 17 15 21':'M-2 16Q1 23 9 16Q16 23 20 16',N,2.6)
 s('M1 10Q7 6 16 9Q20 12 12 16Q7 19 2 14Q-1 12 1 10Z',N,null)
 o(6,11,2.7,1.3,'#7f91a6',null)
}
function whale(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p,col=u.hue
 const open=mood===2||mood===4,clear=u.hat==='scarf'
 // A forked plume grows from the blowhole, tilting past the brim of a hat.
 g(clear?-8:-25,clear?-23:-16,clear?.06:-.51,()=>{
   s('M-4 4Q-5 -12 -15 -11C-27 -11 -24 -28 -11 -23Q-4 -21 0 -10Q3 -31 15 -28Q28 -24 19 -16Q17 -14 13 -15Q5 -14 4 4Z','#5de7fa',N,2.9)
   l('M-17 -17Q-15 -20 -11 -18M8 -20Q13 -27 17 -22M0 -4V-1','#f7fffa',3)
   o(-6,-33,3.2,4.2,'#74ebff',N,2,-.29)
   o(25,-10,2.6,3.4,'#7be9ff',N,1.9,-.38)
 },clear?(open?1:.91):.76)
 s('M-23 3Q-40 1 -50 -11Q-57 -15 -53 -3Q-50 11 -35 17Z',tint(col,-.26),N,3.1)
 friendMask(p,u,'M-41 1C-41 -31 11 -33 32 -17Q46 -8 46 9Q46 28 21 33Q-23 42 -38 18Q-43 11 -41 1Z',()=>{
   s('M-11 12Q4 20 21 15Q35 14 49 6V36L7 39Q-25 30 -11 12Z','#fff5dc',null)
   l('M-5 15Q-6 27 5 34M6 16Q9 28 17 34M18 15Q23 27 29 30M30 12Q33 19 39 24','#7ab4c9',2.3)
   l('M-29 -9Q-24 -15 -16 -16',tint(col,.64),3.6)
   o(-35,1,3,2.6,tint(col,.51),null);o(-29,5,2,2,tint(col,.51),null)
 })
 s('M-20 12Q-27 21 -40 20Q-47 20 -44 25Q-38 34 -26 31Q-17 29 -14 22',tint(col,-.12),N,3.1)
 l('M-35 25Q-27 26 -23 22',tint(col,.48),2.1)
 if(clear)o(-8,-23,7.2,2.4,tint(col,-.46),N,1.6)
 headdress(p,u)
 friendEyes(p,mood,-9,29,4.3,u.color==='black',.92)
 if(open){
   s('M-3 13Q11 18 24 12Q18 26 10 26Q2 26 -3 13Z','#743355',N,2.4)
   s('M4 21Q12 16 18 20Q11 29 4 21Z','#ff8f95',null)
 }else l(mood===3||mood===5?'M2 18Q10 14 22 18':'M-3 13Q8 22 24 13',N,2.7)
}
function pangolin(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p,col=u.hue
 const d='M-41 1Q-41 -19 -24 -25Q-5 -33 15 -23Q30 -17 34 -4Q35 6 46 10Q53 12 49 18Q42 29 23 32Q-2 40 -25 31Q-45 23 -41 1Z'
 const rim=tint(col,-.46)
 // Successive rows of keratin scales taper into a long cream muzzle.
 s('M-39 5L-49 -3Q-45 -11 -36 -14L-42 -20Q-35 -27 -24 -26L-27 -32Q-9 -33 -2 -26L-4 -34Q14 -34 20 -21L7 4Z',tint(col,-.2),N,3.2)
 friendMask(p,u,d,()=>{
   s('M-19 34Q-20 21 -14 9Q-7 -7 9 -8Q30 -12 38 1L53 11L48 35Z',tint(col,.63),null)
   s('M-15 27Q8 20 13 12Q16 7 25 8L47 12Q47 29 21 35Q-12 37 -15 27Z',W,null)
   s('M-40 -5Q-7 -1 9 -18L19 -32L-23 -35L-48 -24Z',rim,null)
   for(const [x,y,r,sc] of [[-35,19,-1.2,.95],[-34,6,-.85,1.05],[-20,0,-.61,.92],[-4,-10,-.32,.91],[11,-16,-.16,.9],[-40,-9,-.92,1],[-28,-12,-.67,1],[-14,-20,-.52,1],[1,-26,-.22,.92]]){
     g(x,y,r,()=>{
       s('M-10 -5Q-3 -12 10 -6Q11 4 2 10Q-8 6 -10 -5Z',col,rim,2.6)
       s('M-8 -3Q-3 1 5 1L2 7Q-4 6 -8 -3Z',tint(col,-.18),null)
       l('M-5 -4L2 -5',tint(col,.78),1.9)
     },sc)
   }
 })
 s('M-19 10Q-26 1 -17 -1Q-10 -2 -10 8',col,N,2.6)
 o(-16,6,2.8,3.4,'#ed9677',null)
 g(-2,-2,-.08,()=>headdress(p,u),.92)
 friendEyes(p,mood,-1,27,6.2,false,.88)
 g(15,18,0,()=>grin(p,mood),.87)
 s('M39 12Q48 6 52 12Q54 16 47 20Q41 23 39 12Z',N,null)
 o(46,13,2.5,1.5,'#9e9998',null)
}
function monkey(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p,col=u.hue,skin='#ffd9a3'
 for(const side of [-1,1])g(side*40,5,side*.17,()=>{
   o(0,0,15,17,col,N,3.3)
   o(0,1,10,11,skin,null)
   l('M-2 -3Q6 -6 5 1Q4 5 0 3','#e59465',2.6)
 },side,1)
 s('M-21 -15Q-25 -25 -16 -32Q-12 -30 -7 -31Q-1 -33 -3 -39Q17 -36 15 -20Z',col,N,3.2)
 s('M-11 -27Q2 -28 3 -33L7 -25Z',tint(col,.38),null)
 friendMask(p,u,'M-34 4Q-36 -24 -6 -25Q27 -28 35 -6Q39 2 36 10Q44 22 27 30Q1 41 -22 30Q-39 24 -34 4Z',()=>{
   s('M-19 16Q-29 0 -16 -10Q-5 -19 8 -6Q22 -20 31 -8Q38 -1 31 13Q43 21 27 30Q10 38 -10 32Q-29 28 -19 16Z',skin,null)
   o(7,20,23,12,'#ffe7b7',null)
 })
 headdress(p,u)
 friendEyes(p,mood,-7,22,5.5,false,.98)
 o(5,13,1.7,2.1,N,null,0,-.46);o(10,13,1.7,2.1,N,null,0,.46)
 g(8,18,0,()=>grin(p,mood))
}
function buffalo(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p,col=u.hue
 for(const side of [-1,1])g(0,0,0,()=>{
   s('M24 0Q36 -14 54 -5Q55 12 39 14L29 10Z',col,N,3.2)
   s('M34 4Q41 -4 48 0Q44 8 35 8Z','#f19183',null)
   s('M15 -12Q42 -17 47 -36Q50 -45 53 -35C60 -9 41 -2 27 2Z','#ffe6ad',N,3.4)
   s('M23 -9Q45 -12 51 -27Q52 -9 34 -5L26 -4Z','#d99e60',null)
   l('M35 -17L39 -10M41 -20L44 -16','#a5694b',2.2)
 },side,1)
 friendMask(p,u,'M-35 1Q-35 -24 -6 -25Q21 -28 32 -13Q42 4 36 21Q32 35 5 34Q-22 37 -31 24Q-37 17 -35 1Z',()=>{
   s('M-30 -9Q-2 -28 27 -12Q21 -11 11 -6L7 -10L1 -5L-3 -10L-12 -5L-15 -10Z',tint(col,.34),null)
 })
 g(0,-3,0,()=>headdress(p,u),.92)
 friendEyes(p,mood,-10,22,4.5,u.color==='black'||u.color==='brown',.95)
 s('M-14 16Q-10 8 5 10Q22 8 29 16Q39 29 23 34Q7 39 -9 33Q-23 29 -14 16Z','#f1ad91',N,2.9)
 s('M-13 25Q5 33 30 23Q31 34 8 35Q-8 34 -13 25Z','#e18d77',null)
 o(-4,19,3.8,3.2,N,null,0,.48);o(18,19,3.8,3.2,N,null,0,-.48)
 g(7,24,0,()=>grin(p,mood),.72)
 if(mood!==5){
   l('M12 27L33 27',N,2.9)
   s('M25 27Q37 15 45 23Q38 30 25 27Z','#9dde66',N,2.2)
   l('M28 26L39 23','#e1ff83',1.8)
 }
}
function crocodile(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p,col=u.hue,low=tint(col,-.35)
 s('M-34 21L-49 9L-41 2L-50 -6L-38 -11L-44 -21L-29 -20L-28 -31L-12 -21Z',low,N,3.1)
 friendMask(p,u,'M-39 2Q-39 -18 -25 -20Q-19 -29 -5 -23Q16 -30 29 -17Q36 -11 34 1Q50 -5 54 10Q59 31 35 34L-8 35Q-42 35 -39 2Z',()=>{
   s('M-42 -7L-23 0L-42 4M-43 7L-27 11L-41 16M-37 19L-25 19L-32 25',low,null)
   o(-26,-7,3.1,2.7,tint(col,.7),null);o(-31,-2,1.8,1.9,tint(col,.7),null)
   s('M-16 16Q16 19 57 12Q59 37 30 35L-18 38Q-23 29 -16 16Z','#fee2a1',null)
 })
 g(-4,-5,-.045,()=>headdress(p,u),.89)
 friendEyes(p,mood,-12,16,3.2,u.color==='black',.94)
 if(mood===2||mood===4){
   s('M-9 16Q18 22 49 12Q42 31 16 30Q-4 29 -9 16Z','#72314a',N,2.4)
   s('M-1 24Q7 19 24 26Q19 32 -1 24Z','#ff929a',null)
 }else l('M-10 16Q12 26 51 14',N,2.7)
 s('M-3 18L1 25L6 20 M29 18L33 24L37 16 M42 15L46 21L49 13',W,N,1.9)
 s('M25 5Q33 -4 40 1Q55 -5 54 11Q49 17 28 17',col,N,2.7)
 o(36,7,2.2,2.9,N,null,0,.36);o(48,5,2.2,2.9,N,null,0,.36)
 l('M37 12L43 11',tint(col,.67),1.9)
}
function betta(p,u,mood){
 const {shape:s,line:l,oval:o,group:g}=p,col=u.hue
 const fringe=u.color==='blue'?R:u.accent
 // Ruffled dorsal sail, gill plate, round cheek and a striped fan fin.
 s('M-35 1Q-53 -12 -51 -26L-41 -23Q-44 -33 -31 -37L-28 -33Q-19 -42 -9 -37Q-12 -32 6 -26L21 -19Z',fringe,N,3.1)
 s('M-35 -7L-46 -20L-33 -16L-36 -29L-26 -21L-23 -33L-17 -26L-17 -33L-7 -24Z',W,null)
 s('M-26 -8L-33 -20L-17 -18L-11 -24L1 -19Z',tint(col,-.35),null)
 friendMask(p,u,'M-38 1Q-27 -25 -4 -24Q28 -28 40 -4Q46 9 42 17Q34 34 10 34Q-20 37 -34 20Q-43 10 -38 1Z',()=>{
   s('M-21 17Q21 28 43 14L40 32L14 35Q-19 36 -21 17Z',tint(col,.71),null)
   s('M-32 -11Q-15 -8 -20 5Q-19 13 -8 20Q-29 19 -32 -11Z',tint(col,-.27),null)
   l('M-20 -4Q-23 7 -15 12',tint(col,.86),2.4)
   o(-29,-2,2.6,3.2,tint(col,.78),null);o(-27,6,1.6,1.9,tint(col,.65),null)
   o(25,-9,5,2.7,tint(col,.63),null,0,.55)
 })
 s('M-19 11Q-33 1 -48 8Q-42 11 -48 20L-41 21Q-41 29 -46 31Q-24 31 -19 11Z',fringe,N,2.8)
 s('M-21 12L-41 11L-36 16L-43 18L-34 19L-39 26Z',W,null)
 l('M-21 13L-34 16M-22 15L-31 21',tint(col,-.28),2.4)
 g(0,-1,-.05,()=>headdress(p,u),.96)
 friendEyes(p,mood,-6,26,4.9,u.color==='black',1)
 if(mood===4||mood===2)g(11,15,0,()=>grin(p,mood),.86)
 else{
   o(11,18,6,4.3,'#ff8371',N,2)
   l('M9 17L13 17',N,1.6)
 }
}
const friendHeads={dog:puppy,whale,pangolin,monkey,buffalo,crocodile,betta}

// The same folded paper lantern appears beside the face in the collection
// and swings by its handle in motion. Each job keeps its own front emblem.
export function paperLantern(p,u){
 const {shape:s,line:l,oval:o,rect,bolt,star,envelope,group:g}=p
 const shade=PALETTE[u.lantern][0],rich=tint(shade,-.2),light=tint(shade,.46)
 l('M-8 -12Q-6 -23 0 -22Q7 -22 8 -12',N,3)
 l('M0 12V22',N,4)
 s('M-3 24L0 16L3 24L1 23L0 26L-1 23Z',R,N,1.6)
 s('M-8 -15L8 -15L16 -8L15 6L7 13L-7 13L-15 6L-16 -8Z',rich,N,3)
 s('M-9 -12L9 -12L12 -7L11 7L7 11H-7L-11 7L-12 -7Z',shade,null)
 if(u.lantern==='rainbow')for(let i=0;i<rainbow.length;i++)g(0,i*3.6,0,()=>l('M-10 -10H10',rainbow[i],3.65))
 else{
   s('M-6 -12Q-12 0 -6 11H6Q11 -1 6 -12Z',light,null)
   l('M-13 -7H13M-13 -2H13M-13 3H13M-11 8H11',rich,1.15)
 }
 rect(-9,-16,18,5,2,G,N,2)
 rect(-8,10,16,5,2,G,N,2)
 o(0,-1,8.5,8.6,'#fff3b6','#fa9217',1.7)
 if(u.role==='runner')envelope(0,-1,14)
 else if(u.role==='medic')l('M-4 -1H4M0 -5V3',R,3.7)
 else if(u.role==='guard')s('M-5 -5L0 -7L5 -5V0Q4 4 0 5Q-5 2 -5 0Z',B,N,1.5)
 else if(u.role==='ace')s('M-6 -5L6 -1L-6 3L-3 -1Z',B,N,1.5)
 else if(u.role==='trick')bolt(0,-1,5.5,R,N)
 else star(0,-1,6.4,R,N,1.4)
}
export function head(p,u,mood=0){
 const {shape:s,line:l,oval:o,group:g,c,star}=p
 const k=u.kind,col=u.hue,dark=tint(col,-.33),bird=['owl','penguin','falcon'].includes(k),frog=k==='frog',mottle=['cat','tiger','fox'].includes(k),mask=['panda','raccoon'].includes(k)
 const hornbill=k==='hornbill',panda=k==='redpanda',seal=pinFor(u)
 const front=k==='sheep'?'#925433':panda&&u.color==='red'?'#e96837':hornbill&&u.color==='black'?'#253050':col
 if(seal){
   s('M-29 16Q-52 23 -47 32L-28 29L-17 37L-9 22Z',u.accent,N,2.7)
   l('M-32 29L-20 33',G,2.1)
 }
 if(Object.hasOwn(friendHeads,k)){
   friendHeads[k](p,u,mood)
   if(u.evolved){star(-31,8,5,G,N,1);star(-25,13,2,W,null)}
   if(seal)clothPin(p,seal,-38,26,10.4,enamelFor(u))
   return
 }
 ears(p,u,col)
 s(baseFace,front,null)
 c.save();c.clip(path(baseFace))
 s('M-30 -17Q-43 11 -19 25Q6 36 37 18L42 35H-45V-20Z',tint(front,-.2),null)
 if(k==='turtle')s('M-36 -17L-12 -4L3 -24L18 -5L34 -20Z',dark,null)
 if(hornbill){
   s('M-30 18Q-29 36 -4 36L38 35L32 18Q16 20 15 6Q11 -9 -3 -1Q-18 -9 -23 3Q-27 11 -30 18Z',W,null)
   o(-13,5,11.5,12,'#ffcd66',null)
   o(7,4,8,11,'#ffcd66',null)
   s('M-34 -9L-17 -16L-25 -9L-11 -12L-26 -4Z',tint(front,.23),null)
 }else if(panda){
   s('M-42 0Q-31 11 -25 -1L-12 -16Q-22 4 -14 11Q-4 18 4 11Q10 5 16 11Q26 16 32 7L37 -6L43 13L38 32H-42Z',W,null)
   s('M-24 14L-17 0Q-10 -5 -4 1Q-1 8 -9 13L-19 20L-16 13Z M17 4Q23 -3 29 0L37 16L29 12L33 19L23 13Z','#6c3436',null)
   s('M-18 -5Q-11 -18 -3 -9Q-1 -5 -8 -6Z M18 -8Q24 -16 31 -5L22 -6Q18 -5 18 -8Z',W,null)
   o(8,21,16,11,W,null)
 }else if(mottle){
   s('M-29 29Q-21 11 -5 10Q5 9 7 -10Q11 -15 14 -6Q13 8 26 10Q39 12 43 22V37H-25Z',W,null)
   if(k!=='fox'){
     s('M-42 -3Q-30 -4 -22 3Q-21 6 -26 6L-40 4Z M-43 9L-24 11Q-19 13 -24 15L-40 17Z M43 1L34 4Q30 6 35 7L42 7Z M42 12L34 13Q30 16 36 17L43 17Z',N,null)
     s('M-12 -24L-5 -10L1 -26M5 -26L11 -13L15 -24M18 -24L26 -10L30 -24',N,null)
   }
 }else if(mask||bird){
   if(bird)s('M-22 26Q-37 8 -18 -6Q-5 -13 8 1Q22 -15 34 -2Q46 8 36 27L18 34H-12Z',W,null)
   else if(k==='raccoon')s('M-42 -6Q-22 -11 -1 -2Q8 3 19 -4L45 -5L48 17Q17 18 5 14L-37 23Z',N,null)
   else {o(-9,6,11,14,N,null,0,.46);o(23,6,10,14,N,null,0,-.4)}
 }else if(k!=='sheep'&&k!=='bat'&&k!=='axolotl'){
   o(8,24,k==='capy'?19:k==='dragon'?23:29,14,k==='capy'?dark:W,null)
 }
 if(k==='dragon'){
   s('M-43 -5L-29 -1L-42 2M-44 4L-27 9L-42 12M41 -2L32 2L43 5',u.accent,null)
   o(2,15,13,8,tint(col,.38),null)
 }
 if(k==='deer'){for(const [x,y] of [[-27,3],[-20,-2],[-23,9],[32,3]])o(x,y,2.5,2.5,W,null)}
 if(k==='owl'){o(-8,6,13,14,'#ffcf68',null);o(25,6,12,14,'#ffcf68',null)}
 if(u.color==='rainbow'){
   for(let i=0;i<rainbow.length;i++)g(i*3,-i*.8,0,()=>l('M-40 12Q-31 -9 -29 -29',rainbow[i],4.2))
 }
 c.restore()
 if(mottle){
   l('M-39 6Q-44 25 -22 31Q1 39 26 31Q44 25 42 9L40 0',N,3.5)
   if(k==='tiger'||k==='fox'){s('M-32 7L-47 9L-38 16L-45 17Q-34 28 -16 27',W,N,2.6)}
 }else s(baseFace,null,N,3.4)
 if(panda){
   s('M-34 4L-45 9L-38 14L-44 19Q-31 28 -21 25',W,N,2.7)
   l('M-33 13L-29 12M-31 18L-27 16','#f7ad7a',2.1)
 }
 if(k==='sheep'){
   for(let j=0;j<11;j++){let a=(j/11)*Math.PI*2;o(35*Math.cos(a),4+26*Math.sin(a),13,12,W,N,2.4)}
   o(2,7,29,24,front,N,2.7)
 }
 if(k!=='frog')headdress(p,u)
 for(const side of [-1,1]){
   const x=hornbill?(side===-1?-13:7):side===-1?-8:24
   if(frog)o(x,-10,14,15,W,N,3)
   const y=frog?-8:hornbill?3.3:5.8
   g(x,y,side*.05,()=>{
     if(mood===1||mood===2||mood===5){
       l(mood===1?'M-5 0Q0 4 5 0':mood===2?'M-5 1L1 -3L5 2':'M-5 -3L4 1L-5 5',mask||panda?W:N,3.3)
     }else{
       if(mask||panda)o(0,0,6.4,9,W,null)
       o(1,0,4.9,8.1,N,null);o(2,4,2.5,2.1,'#294872',null)
       o(2,-3,1.8,2.6,'#fffff5',null)
       if(mood===3)l(side===-1?'M-8 -10L5 -6':'M-5 -6L8 -10',N,3)
     }
   })
   if(!hornbill||side===-1)o(x+(side===-1?-8:6),15.5,5.7,3.4,mood===5?'#aa7776':'#ff8a86',null)
 }
 if(hornbill)hornbillBeak(p,mood)
 else if(bird){
   s('M2 11L10 6L20 10L11 18Z',G,N,2);l('M4 12L16 12','#dc6a29',1.6)
 }else if(k==='elephant'){
   s('M3 10Q2 21 -4 22Q-9 25 -14 15Q-22 12 -26 18Q-23 35 -8 36Q17 38 17 10',tint(col,.01),N,2.8)
   l('M5 17L14 19M2 24L10 28',dark,1.9)
   o(-20,17,4,2.5,dark,N,1.4,-.17)
 }else{
   if(!frog&&!['axolotl','rhino','turtle'].includes(k))s('M4 11Q9 7 14 11Q12 16 9 15Q6 15 4 11Z',N,null)
   if(mood===2||mood===4){
     s('M2 16Q8 18 16 16Q14 27 9 27Q3 26 2 16Z','#672535',N,2)
     s('M5 22Q8 19 13 21Q10 30 5 22Z','#ff8a87',null)
   }else if(mood===5||mood===3)l('M4 21Q9 17 14 21',N,2.5)
   else if(frog||k==='axolotl'||k==='turtle')l('M-2 13 Q9 22 21 13',N,2.7)
   else l('M1 16Q4 21 9 15Q13 21 18 16',N,2.5)
   if(k==='dragon'){
     l('M-10 16Q-25 11 -32 21T-48 15M23 15Q35 12 40 21Q45 27 49 20',N,3.8)
     l('M-10 16Q-25 11 -32 21T-48 15M23 15Q35 12 40 21Q45 27 49 20',G,1.9)
   }
   if(k==='otter'&&u.pattern){
     l('M-4 18L-17 17M-5 21L-16 24M24 17L35 16M24 21L35 23',N,1.7)
     o(9,12,6,4,N,null);o(7,11,2,1.1,'#886b68',null)
   }else if(k==='otter'||k==='mouse'||k==='squirrel')s('M5 19L7 24L12 24L13 19Z',W,N,1.2)
   if(k==='rhino')s('M15 17Q27 11 34 2Q36 21 22 22Z',W,N,2.6)
   if(k==='dragon'||k==='bat')s('M-1 16L2 22L5 17M14 17L16 22L18 16',W,N,1.6)
 }
 if(frog)g(0,-14,-.12,()=>headdress(p,u),.9)
 if(u.evolved){star(-32,9,5,G,N,1);star(-26,14,2,W,null)}
 if(seal)clothPin(p,seal,k==='elephant'?-43:-38,k==='elephant'?20:26,10.4,enamelFor(u))
}
export function stampFace(c,u,mood=0,quality=1){
 // The lower curls extend past y=42. Keep the face pivot fixed.
 const sc=quality>1?3:1.5,h=u.kind==='sheep'?110:108
 const k=[u.kind,u.hat,u.hue,u.accent,u.color||'',+!!u.evolved,pinFor(u)||'',enamelFor(u)||'',mood,sc].join('|')
 const frame=faces.get(k,()=>{
   const canvas=makeCanvas(116*sc,h*sc),cc=canvas.getContext('2d')
   cc.scale(sc,sc);cc.translate(58,66);head(pen(cc),u,mood)
   return canvas
 })
 c.drawImage(frame,-58,-66,116,h)
}
export function portrait(c,u,x,y,w,h=w,mood=4){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 const p=pen(c),accent=swatch(u)
 const bill=u.kind==='hornbill',newFriend=Object.hasOwn(friendHeads,u.kind),decorated=pinFor(u)||u.hat==='straw'||bill
 // Make room for the left horn and the far end of a long snout after rotation.
 const roomy=newFriend||u.lantern||u.instrument,scale=Math.min(w,h)/(roomy?123:decorated?112:97)
 const tall=u.kind==='whale'||u.kind==='rabbit'||u.kind==='fox'||u.kind==='bat'
 const center=roomy?(tall?.58:u.hat==='scarf'?.49:.535):decorated?.595:.64
 c.translate(x+w*(bill&&!roomy?.465:.5),y+h*center);c.rotate(-.12);c.scale(scale,scale)
 p.oval(0,48,32,23,u.accent,N,3)
 p.shape('M-31 27Q-11 39 22 29L24 42Q0 52 -32 41Z',u.id===0?R:PALETTE[u.trim]?.[0]||tint(u.accent,.38))
 if((u.trim||u.color)==='rainbow'){
   p.c.save()
   p.c.clip(path('M-31 27Q-11 39 22 29L24 42Q0 52 -32 41Z'))
   for(let i=0;i<rainbow.length;i++)p.group(0,i*2,0,()=>p.line('M-31 28Q-11 40 22 30',rainbow[i],2.5))
   p.c.restore()
 }
 stampFace(c,u,mood,2)
 if(u.evolved)p.star(30,27,12,G)
 if(u.lantern)p.group(39,26,.13,()=>paperLantern(p,u),.8)
 if(u.instrument)p.group(u.lantern?6:27,u.lantern?36:33,.08,()=>instrument(p,u.instrument,0,true,4),u.lantern?.71:.84)
 c.restore()
}

