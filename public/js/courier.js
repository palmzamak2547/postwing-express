import {INK as N,PAPER as W,GOLD as G,RED as R,BLUE as B,pen,path,tint,makeCanvas,TAU,ease,clamp,lerp} from './ink.js'
import {stampFace,clothPin,rainbow,paperLantern} from './portrait.js'
import {pinFor,enamelFor} from './postmark.js'
import {PALETTE} from './forge.js'
import {instrument} from './instruments.js'
const {sin,cos,abs}=Math
export const STRIDE=72,CONTACT=.38,COURIER_SPREAD=10
// Foot path, parametrized by traveled lane distance. The contact portion moves
// backwards by the exact distance the courier travels before toe-off.
export function foot(phase,stride){
 const t=((phase%1)+1)%1,d=stride*CONTACT
 if(t<CONTACT)return {x:d*.5-stride*t,lift:0,rot:0}
 const f=(t-CONTACT)/(1-CONTACT),flight=sin(Math.PI*f)
 return {x:(ease(f)-.5)*d,lift:flight*9.5,rot:sin(TAU*f)*.47}
}
// Keep the leading sole fixed when pushing off. When returning to rest,
// the shoe takes a short settling step instead of sliding sideways.
export function bootStep(phase,stride,side,spread,run,options){
 const lead=side*(options.stance||1)
 if(run===0&&!options.push)return {x:lead*spread,lift:0,rot:0}
 const f=foot(phase+(side===1?.5:0),stride)
 if(run===1)return f
 const home=lead*spread-(lead>0?(options.push||0)*stride/STRIDE:0)
 const dx=f.x-home
 f.x=home+dx*run;f.rot*=run
 f.lift=f.lift*run+4*run*(1-run)*Math.min(5,.32*abs(dx))
 return f
}
export function pose(state,seconds,phase,time,span=.64,evolved=false){
 const stride=sin(phase*TAU),breath=sin(time*3.9)
 const a={x:0,y:breath*1.15,lean:breath*.016,face:breath*.016,arm:.38,reach:0,back:-.4,run:0,bounce:0,mood:time%4.2<.1?1:0,scale:1,alpha:1,tilt:0,lift:0,tail:breath*.13}
 switch(state){
  case 'spawn':{
    const p=clamp(seconds/.26)
    a.y+=-24*(1-p)**2+sin(p*Math.PI)*5;a.lean=-.22*(1-p);a.arm=1.4-.95*p;a.mood=4;a.alpha=clamp(.35+p*2.7);a.lift=12*abs(a.lean)
    break
  }
  case 'move':
    a.run=1;a.y=-Math.abs(stride)*4.4;a.lean=.113+stride*.028;a.face=-.05+cos(phase*TAU*2)*.036
    a.arm=.58+cos(phase*TAU)*.83;a.back=.21-cos(phase*TAU)*1.02;a.tail=-.23+stride*.18;a.mood=evolved?4:a.mood
    break
  case 'attack':
  case 'talent':{
    const t=clamp(seconds/span),lift=state==='talent'?1:evolved?.5:0
    const wind=ease(t/.28)*(1-ease((t-.28)/.16)),pop=ease((t-.23)/.22)*(1-ease((t-.54)/.46))
    a.x=-6*wind+10*pop;a.y+=5*wind-4*pop;a.lean=-.23*wind+.18*pop;a.face=-.19*wind+.11*pop
    a.arm=.45-1.06*wind+1.28*pop;a.reach=pop;a.back=.25+.98*wind-1.62*pop;a.mood=pop>.5?4:3
    a.tilt=wind*.5-pop*.55;a.lift=(lift*14+1)*pop;a.tail=.3*pop-.45*wind
    if(evolved)a.lean+=.13*sin(TAU*t)
    break
  }
  case 'hit':{
    const t=clamp(seconds/.2),p=1-ease(t)
    a.x=-7*p;a.lean=-.24*p;a.y+=4*p;a.arm+=p*.72;a.mood=5
    break
  }
  case 'ko':{
    const t=clamp(seconds/.46)
    a.lean=-.8*ease(t);a.x=-14*ease(t);a.y+=26*t;a.lift=sin(t*Math.PI)*18;a.mood=5
    a.alpha=1-ease((t-.52)/.48);a.arm=1.3;a.back=-1.04
    break
  }
  case 'victory':{
    const t=abs(sin(seconds*5.4));a.lift=t*18;a.lean=(t-.5)*.28;a.face=-.13;a.arm=2.42+t*.69;a.mood=2;a.back=-2.6+t*.4;a.tail=.7*t
    break
  }
 }
 return a
}
// Blend visual state boundaries independently from validated 30 Hz combat.
export function blendPose(previous,current,k){
 if(!previous||k>=1)return current
 const t=ease(k)
 for(const key in current)if(key!=='mood')current[key]=lerp(previous[key],current[key],t)
 return current
}
function pack(p,u){
 const {shape:s,oval:o,line:l,rect,group:g,star}=p
 if(u.kind==='turtle'){
   o(-21,-8,20,24,'#17815d',N,3.4,-.22)
   o(-21,-8,16,20,'#54b550','#ffd977',3,-.22)
   s('M-37 -12L-26 -19L-17 -13L-14 -2L-24 3L-36 -3Z','#118960','#166859',2.2)
   l('M-25 -18L-24 -27M-24 3L-26 10','#166859',2.1)
 }else{
   g(-20,-5,-.27,()=>{
     const box=u.role==='medic'?'#f2dfc5':'#c97126'
     rect(-15,-15,29,31,6,box,N,3.2)
     rect(-16,-16,32,16,5,u.role==='medic'?W:'#efa92f',N,2.8)
     rect(-5,-4,10,9,2,G,N,1.8)
     if(u.role==='medic')l('M-5 -9L6 -9M0 -14L0 -4',R,4)
     else if(u.evolved)star(0,-10,6,W)
   })
 }
}
// Flexible parts bend around the hip; secondary hinges are local to the
// flukes, brush and fan. Keep all paths static for the shared ink cache.
const friendTails={
 dog({shape:s,line:l,group:g},u,a,t){
   g(-7,-1,-a.tail*.96+.21*sin(t*11),()=>{
     s('M4 6C-11 13 -36 13 -45 -7Q-57 -36 -38 -40Q-24 -42 -30 -29Q-38 -10 -19 -6L2 -8Z',u.hue,N,3.3)
     s('M-45 -14Q-51 -37 -37 -38Q-27 -39 -32 -30L-35 -17L-39 -21Z',W,null)
     l('M-40 -8Q-34 2 -24 3',tint(u.hue,.49),2.9)
   })
 },
 whale({shape:s,line:l,group:g},u,a,t){
   const col=u.hue
   g(0,0,-a.tail*.84+.08*sin(t*5.6),()=>{
     s('M3 -9C-13 -10 -28 2 -39 -15L-47 -13Q-42 13 -14 10L1 6Z',col,N,3.3)
     s('M-42 -8Q-28 7 -1 1L-2 6Q-35 16 -42 -8Z','#fff3d5',null)
     g(-43,-10,-.24+.18*sin(t*5.6-.75),()=>{
       s('M-2 4Q-20 2 -21 -15Q-22 -20 -16 -19Q-8 -18 -4 -9Q-3 -26 12 -28Q18 -28 13 -22Q13 -5 3 3',col,N,3.4)
       s('M-18 -15Q-7 -14 -3 -3Q-15 -7 -18 -15Z M2 -6Q2 -20 11 -23Q9 -14 2 -6Z',tint(col,.43),null)
       l('M-15 -14L-11 -12M6 -16L8 -19',W,2.2)
     })
   })
 },
 pangolin({shape:s,line:l,group:g},u,a,t){
   // The taper folds up around the back when presenting the shield.
   const col=u.hue,edge=tint(col,-.44)
   g(0,0,-a.tail*.89+.07*sin(t*5)+a.reach*.24,()=>{
     s('M-1 -7Q-31 1 -49 -24Q-55 -32 -58 -27Q-59 -6 -48 2Q-24 16 1 7Z',col,N,3.3)
     s('M-55 -20Q-44 4 -4 1L-3 7Q-51 17 -55 -20Z',edge,null)
     l('M-48 -18Q-43 -9 -54 -8M-39 -12Q-34 0 -47 1M-29 -8Q-24 5 -35 7M-18 -7Q-14 6 -22 8',edge,2.7)
     l('M-54 -20L-51 -16M-44 -10L-41 -6M-34 -6L-31 -2M-23 -4L-21 0',tint(col,.73),2.7)
     g(-55,-23,-.1-a.reach*.47+.09*sin(t*5-.6),()=>{
       s('M-2 6Q-11 -9 5 -21Q14 -26 13 -21Q4 -14 5 3Z',col,N,3)
       l('M-3 -6L4 -3M0 -14L7 -11',edge,2.4)
     })
   })
 },
 monkey({line:l,group:g},u,a,t){
   g(0,0,-a.tail*.9+.09*sin(t*7),()=>{
     const curl='M3 -5Q-38 21 -53 -7C-66 -35 -34 -37 -36 -20Q-37 -13 -43 -16'
     l(curl,N,14);l(curl,u.hue,8.2)
     l('M-38 -25Q-32 -12 -43 -16','#ffe3ad',7.8)
     l('M-48 -4Q-44 1 -33 2',tint(u.hue,.49),2.6)
   })
 },
 buffalo({line:l,shape:s,group:g},u,a,t){
   g(0,-3,-a.tail*.72+.16*sin(t*5),()=>{
     const tuft='M3 0Q-26 14 -44 -7'
     l(tuft,N,9);l(tuft,u.hue,4)
     g(-42,-6,.12*sin(t*5-.8),()=>{
       s('M2 0Q-16 4 -22 -17L-15 -13L-16 -21Q3 -16 2 0Z',tint(u.hue,-.51),N,3)
       l('M-5 -5L-10 -10',tint(u.hue,.38),2.3)
     })
   })
 },
 crocodile({shape:s,line:l,group:g},u,a,t){
   const col=u.hue
   g(0,0,-a.tail*.78+.08*sin(t*6.8),()=>{
     s('M2 6Q-46 18 -64 -17L-53 -14L-54 -24L-43 -17L-39 -24L-28 -17L-24 -23L-12 -11L2 -10Z',col,N,3.4)
     s('M-59 -14Q-43 0 -5 0L-3 6Q-43 15 -59 -14Z','#ffde91',null)
     s('M-53 -13L-43 -15L-46 -7M-39 -15L-30 -13L-35 -3M-26 -13L-15 -10L-25 -2',tint(col,-.42),null)
     l('M-42 -3L-44 0M-33 1L-35 4M-21 3L-22 7','#bd853f',1.8)
   })
 },
 betta({shape:s,line:l,group:g},u,a,t){
   const col=u.hue,fringe=u.color==='blue'?R:u.accent
   g(-9,-5,-a.tail*.85+.09*sin(t*5.2),()=>{
     s('M3 4Q-18 15 -37 16L-35 11Q-53 14 -53 3Q-49 -2 -52 -6L-46 -10Q-58 -18 -50 -28L-45 -26Q-43 -39 -30 -33Q-26 -28 -17 -26L4 -8Z',fringe,N,3.3)
     s('M1 3L-33 12L-26 6L-47 7L-38 -1L-48 -4L-36 -10L-49 -21L-35 -19L-39 -30L-17 -22Z',W,null)
     s('M-1 -1L-33 5L-29 0L-42 -3L-25 -7L-40 -15L-28 -14L-33 -24L-16 -18Z',col,null)
     l('M-2 -3L-29 -4M-2 -4L-27 -15',tint(col,-.35),2.8)
   },1,1+.09*sin(t*5.2-.4))
 }
}
function animalTail(p,u,time,a,calm,layer){
 const {shape:s,oval:o,group:g,line:l,c}=p,k=u.kind,fur=u.hue,ac=u.accent
 g(-16,0,a.tail,()=>{
   if(k==='squirrel'){
     s('M0 5Q-46 13 -44 -23Q-42 -47 -20 -47C2 -47 -12 -16 -24 -29Q-19 -7 0 -5Z',fur,N,3.6)
     l('M-37 -21Q-36 -37 -23 -38',tint(fur,.55),5)
   }else if(k==='redpanda'){
     // A bushy, counter-swinging tail with three rings and a pale tip.
     const tail='M2 5C-8 13 -32 13 -44 1C-61 -15 -47 -40 -33 -28Q-27 -23 -31 -15Q-35 -6 -22 -5L-3 -7Z'
     s(tail,u.color==='red'?'#ed7133':fur,N,3.5)
     c.save();c.clip(path(tail))
     l('M-47 -25L-37 -27','#fff0cf',13)
     l('M-52 -13L-31 -17M-40 5L-25 -9M-20 11L-15 -5','#7e3836',6.5)
     c.restore()
     l(tail,N,3.5)
   }else if(k==='hornbill'){
     g(-6,-5,.18*sin(time*11),()=>{
       s('M0 8Q-25 10 -41 1Q-54 -9 -44 -14L-49 -21Q-47 -25 -40 -25Q-49 -34 -43 -36Q-23 -36 -1 -18Z',fur,N,3.1)
       s('M-40 -29L-17 -20L-36 -20L-12 -11L-32 -13L-10 -4Q-28 -4 -39 -11Q-33 -13 -32 -17Z',W,null)
       l('M-17 -6L-8 -5',G,2.7)
     })
   }else if(['fox','raccoon','dragon','otter'].includes(k)){
     s('M-1 7Q-23 12 -38 -21Q-44 -32 -48 -29Q-22 -35 -16 -18Q-10 -7 3 -7Z',fur,N,3.6)
     s('M-30 -19L-44 -29Q-33 -32 -23 -24L-26 -15Z',k==='raccoon'?N:W,null)
     if(k==='raccoon')l('M-21 -10L-14 -17M-15 -3L-7 -11',N,5)
   }else if(['cat','tiger','mouse'].includes(k)){
     const d='M0 2Q-23 10 -31 -13Q-36 -28 -42 -23'
     const w=k==='mouse'?5:12
     l(d,N,w+5.5);l(d,fur,w)
     if(k!=='mouse'){
       l('M-43 -23Q-39 -27 -35 -23',W,11)
       l('M-32 -8L-26 -11M-23 1L-21 -5',N,3.8)
     }
   }else if(['bat','falcon','owl','penguin'].includes(k)){
      g(0,1,.27*sin(time*11),()=>s('M-2 5Q-8 -15 -17 -25Q-26 -34 -45 -31Q-40 -25 -39 -14Q-27 -22 -23 -7Q-13 -12 -10 2Z',tint(ac,-.18),N,3))
   }else if(Object.hasOwn(friendTails,k))friendTails[k](p,u,a,calm?0:time)
   else o(-7,0,9,9,W,N,2.5)
 })
 if(u.evolved){
   g(-15,-15,-.25+.15*sin(time*9),()=>{
     if(layer)blit(c,layer,140,0,56,64,-50,-46)
     else postWing(p,ac)
   })
 }
}
// The shell carries the same job cue as the regular parcel or satchel.
function scallop(p,role,x,y,scale=1){
 const {shape:s,line:l,oval:o,group:g,star,envelope,bolt}=p
 g(x,y,-.08,()=>{
   s('M-6 12L-5 8Q-14 4 -15 -3Q-16 -9 -10 -9Q-9 -15 -4 -12Q0 -17 5 -12Q11 -14 11 -8Q17 -7 15 -1Q14 4 6 8L7 12Z','#ff968d',N,2.7)
   s('M-14 -1Q-3 6 14 -1Q10 6 4 8L6 11H-5L-4 7Z','#ec605a',null)
   l('M-10 -7L-4 2M-4 -10L-1 1M4 -10L2 1M11 -7L6 2','#ffe8ad',2.2)
   if(role==='runner')envelope(2,5,17)
   else if(role==='ace')s('M-6 -1L14 4L-5 10L-1 4Z',W,N,2)
   else{
     o(2,4,7.5,7.5,role==='medic'?W:B,N,1.9)
     if(role==='medic')l('M-2 4H6M2 0V8',R,3.5)
     else if(role==='trick')bolt(2,4,5.4,G,null)
     else star(2,4,5.7,W,null)
   }
 },scale)
}
// Tie the paper to the cached jacket's lifetime. Handles, sway and glints
// still move independently. Fades and collection art retain vector strokes.
const lamps=new WeakMap()
function lampLayer(jacket,u){
 if(!jacket)return null
 let image=lamps.get(jacket)
 if(!image){
   const scale=jacket.width/celWidth
   image=makeCanvas(40*scale,56*scale)
   const c=image.getContext('2d')
   if(!c)return null
   c.setTransform(scale,0,0,scale,20*scale,28*scale)
   paperLantern(pen(c),u)
   lamps.set(jacket,image)
 }
 return image
}
function carryLight(p,u,a,time,calm,jacket){
 const {line:l,oval:o,group:g,star}=p
 const drift=calm?0:.75*sin(time*4.5)+a.run*.25*sin(time*8),swing=calm?0:drift*.1-a.lean*.6-a.reach*.09
 l('M-4 1L6 -16Q11 -23 19 -22',N,6)
 l('M-4 1L6 -16Q11 -23 19 -22',G,2.4)
 o(19,-22,3.2,3.2,G,N,1.9)
 g(19,-22,swing,()=>g(0,18.26,0,()=>{
   o(0,0,22+drift,23+drift,'#ffda4f42',null)
   const frame=lampLayer(jacket,u)
   if(frame)p.c.drawImage(frame,-20,-28,40,56)
   else paperLantern(p,u)
   star(15,-10,3.3+drift,'#ffffc9',null)
 },.83))
}
function item(p,u,strike,time){
 const {shape:s,oval:o,group:g,line:l,rect,star,envelope,bolt}=p
 const accent=u.accent
 if(u.pattern==='shell'&&u.role!=='guard'&&u.role!=='area'){
   scallop(p,u.role,5,-4,1+strike*.09)
   return
 }
 switch(u.role){
  case 'guard':
   s('M-17 -17Q0 -15 2 -23Q10 -16 20 -16L19 -1Q18 11 2 20Q-14 14 -15 -3Z',G,N,3.1)
   s('M-11 -12Q0 -12 2 -16Q8 -11 15 -11L14 0Q13 8 2 14Q-8 9 -10 -3Z',tint(accent,-.12),N,1.5)
   if(pinFor(u))clothPin(p,pinFor(u),2,-1,10.7,enamelFor(u))
   else star(2,-2,8,W,null)
   break
  case 'medic':
   rect(-11,-11,27,22,4,W,N,2.6);l('M-4 0L8 0M2 -6V6',R,4.8)
   break
  case 'area':
   l('M-7 14L8 -21',N,8.5);l('M-7 14L8 -21',G,3.5)
   if(u.pattern==='shell')scallop(p,u.role,9,-22,.86)
   else{
     g(9,-22,time*.6,()=>s('M0 -13L4 -5L13 -4L6 3L8 12L0 8L-9 12L-6 3L-13 -4L-4 -5Z',G,N,2.6))
     o(9,-22,4,4,W,null)
   }
   break
  case 'ace':
   s('M-17 -10L24 0L-17 10L-9 0Z',W,N,3)
   s('M-9 0L21 0L-12 4Z','#6499c7',null)
   star(-3,0,5,accent,null)
   break
  case 'trick':
   o(3,-3,14,14,G,N,3);o(3,-3,10,10,accent,N,1.8)
   bolt(3,-4,7,W,N);l('M-1 10L-2 18',N,5)
   break
  default:envelope(6,-3,30+strike*5,-.17)
 }
}
// A folded paper canopy is behind the courier. Its shaft runs to the satchel,
// leaving the face and the action hand free even when a hat is also requested.
const panels=[
 'M0 -28Q-29 -27 -37 6Q-30 1 -25 5Q-19 -15 0 -28Z',
 'M0 -28Q-19 -15 -25 5Q-20 1 -12 5Q-10 -18 0 -28Z',
 'M0 -28Q-10 -18 -12 5Q-6 0 0 5Z',
 'M0 -28L0 5Q6 0 12 5Q10 -18 0 -28Z',
 'M0 -28Q10 -18 12 5Q20 1 25 5Q19 -15 0 -28Z',
 'M0 -28Q19 -15 25 5Q30 1 37 6Q29 -27 0 -28Z'
]
function umbrella(p,shade){
 const {shape:s,line:l,oval:o,star}=p
 const color=PALETTE[shade]?.[0]||R
 l('M0 -32V72',N,6);l('M0 -32V72','#ffb553',2.5)
 s('M-37 6Q-32 -27 0 -28Q32 -27 37 6Q-3 19 -37 6Z',tint(color,-.4),N,3.2)
 for(let i=0;i<panels.length;i++){
   const ink=shade==='rainbow'?rainbow[i]:tint(color,i%2?.18:-.09)
   s(panels[i],ink,N,1.4)
 }
 l('M-28 -9Q-21 -19 -9 -22',W,1.9)
 o(0,-29,4.5,3.5,G,N,2)
 for(const x of [-37,-25,-12,0,12,25,37])o(x,5,2,2,G,N,1)
 star(-20,-7,4,W,null);star(-14,-12,2,W,null)
}
// Waterline at the same y=0 as the shoes. The long drive shaft and spray trail
// the stern while the garland hangs from the tall, upswept bow.
function longtail(p,a,time,calm){
 const {shape:s,line:l,oval:o,group:g,rect}=p
 const wake=calm?0:sin(time*8.1)
 const chop=calm?0:sin(time*4.2)*(.009+.017*a.run)
 g(0,-1,chop,()=>{
   l('M-39 -20L-73 -2',N,6);l('M-39 -20L-73 -2','#93b4bd',2)
   rect(-57,-32,16,14,3,'#516882',N,2.5)
   rect(-56,-35,14,5,2,R,N,2.2)
   l('M-53 -26H-46M-52 -22H-47','#bad4df',1.8)
   s('M-51 -24Q-11 -14 30 -20Q55 -23 66 -48L73 -46Q65 -23 48 -11Q35 1 0 0L-27 -2Q-43 -4 -51 -24Z','#9c4128',N,3.4)
   s('M-46 -20Q0 -10 36 -18Q54 -20 66 -37Q48 -10 21 -8Q-10 -5 -42 -13Z','#ec8530',null)
   l('M-48 -22Q3 -10 39 -20Q57 -24 68 -43',G,3)
   l('M-38 -10Q-12 -3 23 -8','#ffcf76',1.7)
   s('M58 -36L72 -32L69 -27L56 -31L48 -25L42 -26L50 -33Z','#ec3e3e',N,1.9)
   l('M58 -31Q58 -21 64 -20M63 -30Q61 -25 68 -22','#42d6dd',3)
   o(61,-32,4.8,4.8,G,N,1.8)
   o(61,-32,2,2,W,null)
 })
 g(-2,wake*.75,0,()=>{
   s('M-62 -6Q-44 0 -35 -4Q-22 -1 -4 -3Q14 0 32 -6Q42 -4 54 -9Q47 1 31 2L-39 3Q-56 3 -62 -6Z','#4bc4d6',N,2.2)
   l('M-55 -4Q-46 0 -37 -3M-29 -2Q-20 1 -11 -1M14 -2Q26 -1 33 -5M37 -4L45 -5',W,2.2)
   if(a.run>.1&&!calm){
     o(-69,-6+wake*3,4,2,'#78e6eb',N,1.2,.36)
     o(-77,-11-wake*3,2.5,2.2,W,N,1.3)
     o(55,-10-wake*3,2,1.5,'#78e6eb',N,1.1)
   }
 })
}
function rainbowScarf(p){
 const {shape:s,line:l,group:g}=p
 const d='M-4 -6C-35 2 -45 -23 -65 -15Q-58 -10 -62 -1C-43 -7 -36 15 -4 8Z'
 s(d,N,N,3)
 p.c.save();p.c.clip(path(d))
 for(let i=0;i<rainbow.length;i++)g(0,i*2.6,0,()=>l('M-63 -15C-47 -23 -34 5 -4 -6',rainbow[i],3.2))
 p.c.restore()
 l(d,N,2.5)
}
// The jacket and parcel turn together. Keep the scarf, tail, legs, face and
// both arms on their own pivots, even when several couriers share this layer.
function torso(p,u,coat,neck,prism){
 const {shape:s,line:l,oval:o,star,envelope}=p
 s('M-20 -19Q-23 -13 -20 2Q-7 11 19 4Q25 -9 16 -24L-6 -29Z',coat,N,3)
 s('M-14 -3L13 -7L16 4Q1 8 -15 3Z',tint(coat,-.28),null)
 l('M-17 2Q2 9 17 2',u.evolved?G:tint(coat,.37),2.7)
 l('M5 -20L7 3',tint(coat,.47),1.9)
 l('M-17 2L12 -23',N,7);l('M-17 2L12 -23','#dfa23f',4.2)
 pack(p,u)
 if(u.evolved)star(13,-5,7,G)
 else envelope(11,-6,10,-.07)
 if(u.gear>0&&u.gearType==='bell'){o(-2,-9,5,5,G,N,1.5);l('M-5 -8L1 -8',N,1)}
 s('M-27 -32Q0 -17 24 -31L22 -17Q-8 -8 -27 -21Z',neck,N,3)
 l('M-19 -22Q3 -17 18 -22',tint(neck,.35),2.2)
 if(prism){
   l('M-22 -23Q2 -14 21 -22',G,3.5)
   l('M-21 -20Q2 -11 20 -19','#55d9b7',2.7)
 }
}
function sole(p,u,side){
 const {shape:s,oval:o,line:l}=p,accent=u.accent
 o(1,0,10,6.5,side<0?'#223657':N,N,2.8)
 s('M-6 -5Q3 -9 8 -4L7 -2L-6 -2Z',u.gearType==='boots'&&u.gear?G:accent,null)
 l('M-5 3H7',side<0?tint(W,-.28):W,1.8)
}
function scarf(p,u,neck,prism){
 const {shape:s,line:l}=p
 if(prism){rainbowScarf(p);return}
 s('M6 -5Q-14 6 -32 -6Q-43 -15 -55 -7Q-45 -7 -36 3Q-26 13 -2 8Z',neck,N,2.7)
 s('M-5 0Q-29 -2 -48 10Q-39 9 -35 17Q-23 4 -7 7Z',tint(neck,-.16),N,2.4)
 if(u.pattern==='silk')s('M-42 9L-38 5L-34 8L-37 12Z M-33 6L-30 3L-26 5L-30 9Z M-25 5L-22 2L-19 4L-22 7Z',G,W,.7)
 else if(u.pattern==='batik'){
   l('M-42 9Q-38 3 -34 6T-25 3T-16 2',W,1.15)
   s('M-39 8Q-39 5 -36 5Q-33 7 -39 8 M-27 5Q-26 0 -22 2Q-23 5 -27 5','#43e0cf',W,.85)
   l('M-35 9L-34 9M-20 4L-19 4','#ffb052',1.8)
 }
 else if(u.pattern==='tea'){
   s('M-42 10Q-41 4 -34 4Q-35 11 -42 10 M-32 6Q-30 0 -24 1Q-25 7 -32 6 M-23 4Q-22 -1 -15 -1Q-17 6 -23 4','#a8f44f',W,.95)
 }else if(u.pattern)l('M-41 9Q-28 3 -12 3',W,1.7)
}
function rearArm(p,coat){
 const {oval:o}=p
 o(0,7,7,13,coat,N,2.4);o(0,17,8,8,W,N,2.4)
}
function postWing(p,ac){
 const {shape:s,line:l}=p
 s('M0 12Q-28 11 -43 -8L-34 -9Q-46 -18 -47 -28L-35 -23Q-39 -30 -40 -39Q-27 -31 -18 -31Q-3 -26 1 -7Z',W,N,3.1)
 s('M-8 5L-31 -8L-17 -6L-30 -20L-6 -10Z',G,null)
 l('M-12 2L-28 -11M-13 -11L-29 -24',tint(ac,.32),2.6)
}
function glove(p,handX=0,handY=0){
 const {oval:o,c}=p
 o(handX-4,handY+1,7.8,7.2,W,N,2.4)
 // A moving SVG string would fill the shared cache with single-use paths.
 c.beginPath();c.moveTo(handX-5,handY+3);c.lineTo(handX-4,handY+5)
 c.strokeStyle=tint(W,-.27);c.lineWidth=1.4;c.stroke()
}
// Every part keeps its own pivot. One small atlas per distinct courier in a
// battle, retired by Field.dispose(). Keep two transparent pixels at seams.
const celWidth=196
function blit(c,layer,x,y,w,h,left,top){
 const q=layer.width/celWidth
 c.drawImage(layer,x*q,y*q,w*q,h*q,left,top,w,h)
}
function staticParcel(u){
 return !u.instrument&&!u.lantern&&u.pattern!=='shell'&&u.role!=='area'&&u.role!=='runner'
}
function costume(cache,u,coat,neck,prism,quality){
 const q=quality>1?2.5:1.5
 const previous=cache.get(u)
 if(previous?.width===celWidth*q)return previous
 const atlas=makeCanvas(celWidth*q,112*q),ctx=atlas.getContext('2d')
 if(!ctx)return null
 const p=pen(ctx)
 ctx.setTransform(q,0,0,q,48*q,38*q);torso(p,u,coat,neck,prism)
 ctx.setTransform(q,0,0,q,70*q,88*q);scarf(p,u,neck,prism)
 ctx.setTransform(q,0,0,q,94*q,12*q);rearArm(p,coat)
 ctx.setTransform(q,0,0,q,124*q,12*q);sole(p,u,-1)
 ctx.setTransform(q,0,0,q,124*q,36*q);sole(p,u,1)
 if(staticParcel(u)){ctx.setTransform(q,0,0,q,108*q,80*q);item(p,u,0,0)}
 if(u.evolved){ctx.setTransform(q,0,0,q,190*q,46*q);postWing(p,u.accent)}
 ctx.setTransform(q,0,0,q,158*q,76*q);glove(p)
 cache.set(u,atlas)
 return atlas
}
export function paintCourier(c,u,a,phase,time,options={}){
 const {size=1,dir=1,quality=1,steps=STRIDE,calm=false}=options
 if(a.alpha<.015)return
 c.save();c.scale(dir*size,size);c.globalAlpha*=a.alpha
 const p=pen(c),{shape:s,line:l,oval:o,group:g,rect,star}=p
 const fur=u.hue,accent=u.accent,coat=u.evolved?tint(accent,-.6):[0,2,3,11,15].includes(u.id)?(u.id===2?'#ffe0e1':B):tint(accent,-.24)
 const neck=u.id===0?R:PALETTE[u.trim]?.[0]||(u.evolved?G:u.pattern==='silk'?'#603994':u.pattern==='batik'?'#125789':accent)
 const afloat=u.mount==='longtail',prism=(u.trim||u.color)==='rainbow'
 const lift=calm?0:a.lift,y=afloat?-24+(a.y-lift)*.25:-22+a.y-lift,x=a.x
 // Translucent poses need the original per-stroke alpha compositing.
 const layer=options.torsos&&a.alpha===1&&costume(options.torsos,u,coat,neck,prism,quality)
 // Rear limb, planted foot, then the nearer leg. The upper body pivots above the hips.
 const boot=side=>{
   const f=bootStep(phase,steps,side,COURIER_SPREAD,a.run,options)
   const i=f.x,j=-7-f.lift-lift
   c.beginPath();c.lineCap='round';c.moveTo(x+side*6,y-3);c.quadraticCurveTo((x+i)/2+4,y+8,i,j);c.lineWidth=12;c.strokeStyle=N;c.stroke()
   c.lineWidth=7;c.strokeStyle=side<0?tint(coat,-.22):coat;c.stroke()
   g(i,j,f.rot,()=>{
     if(layer)blit(c,layer,108,side<0?0:24,32,24,-16,-12)
     else sole(p,u,side)
   })
 }
 if(!afloat){boot(-1);boot(1)}
 else{
   s('M-50 -24Q-16 -36 56 -30L43 -16L-33 -10Z','#87412f',N,3)
   l('M-43 -25Q-12 -31 54 -29','#fbac49',2.9)
 }
 if(u.parasol)g(-45+x*.65,y-72,-.37+a.lean*.16+(calm?0:sin(time*3.2)*.027),()=>umbrella(p,u.parasol))
 g(x,y,a.lean,()=>{
   animalTail(p,u,time,a,calm,layer)
   if(afloat)rect(-17,-5,35,18,5,tint(coat,-.25),N,2.5)
   g(-7,-14,a.back,()=>{
     if(layer)blit(c,layer,80,0,28,44,-14,-12)
     else rearArm(p,coat)
   })
   const flap=calm?0:sin(time*13)*.09
   g(-5,-22,flap-a.run*.13,()=>{
     if(layer)blit(c,layer,0,64,80,48,-70,-24)
     else scarf(p,u,neck,prism)
   })
   if(layer)blit(c,layer,0,0,80,64,-48,-38)
   else torso(p,u,coat,neck,prism)
   const forged=typeof u.id==='string'
   const face=()=>{
     stampFace(c,u,a.mood,quality)
     if(u.kind==='whale'&&u.hat==='scarf'&&!calm){
       const spray=sin(time*6.3)
       o(-35,-43+spray*5,2.4,3.6,'#95ecff',N,1.6,.42)
       o(17,-52-spray*4,2,2.6,'#b6f8ff',N,1.5,-.4)
     }
   }
   const neckY=-54+a.run*sin(phase*TAU*2)*.9
   if(!forged||u.instrument)g(2,neckY,a.face,face)
   if(afloat){
     c.save();c.rotate(-a.lean);c.translate(-x,-y)
     longtail(p,a,time,calm)
     c.restore()
   }
   // A downward arm angle of zero points at the floor.
   // Present the forged courier's item beside their face during the reveal.
   const open=forged?ease((a.arm-1.7)/.68):0
   const swing=u.role==='guard'&&a.arm>1.83?1.83+(a.arm-1.83)*.25:a.arm
   const long=u.kind==='hornbill'||u.kind==='crocodile'||u.kind==='pangolin'
   const show=(long?1.34:u.role==='area'?1.52:1.72)+(a.arm-2.7)*.33
   const angle=u.instrument&&!u.lantern?1.34+sin((a.arm-.6)*1.08)*.31:u.lantern?1.31+sin((a.arm-.4)*.87)*.34:lerp(swing,show,open),len=(u.instrument?21:18)+a.reach*8+open*(u.lantern?8:long?16:10)
   const handX=9+sin(angle)*len,handY=-14+cos(angle)*len
   g(9,-14,-angle,()=>o(0,len*.49,7,len*.62,coat,N,2.8))
   if(u.lantern)g(handX,handY,0,()=>carryLight(p,u,a,time,calm,layer))
   else if(u.instrument)g(handX+4,handY+1,a.tilt*.28,()=>instrument(p,u.instrument,a.reach,calm,quality))
   else g(handX+6,handY-1,a.tilt,()=>{
     if(layer&&staticParcel(u))blit(c,layer,80,48,60,64,-28,-32)
     else item(p,u,a.reach,time)
   })
   if(u.instrument&&u.lantern)g(handX-23,handY+7,-.28,()=>instrument(p,u.instrument,a.reach,calm,quality),.79)
   if(layer)blit(c,layer,140,64,32,24,handX-18,handY-12)
   else glove(p,handX,handY)
   // A wide bill or muzzle stays in front of the raised parcel on the swing.
   if(forged&&!u.instrument)g(2,neckY,a.face,face)
   if(u.evolved&&!calm){star(-30,-83,4+2*sin(time*5),G,null);star(42,-42,3+2*sin(time*7),W,null)}
 })
 c.restore()
}

