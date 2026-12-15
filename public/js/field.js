import {INK as N,GOLD as G,PAPER as W,RED as R,BLUE as B,pen,tint,clamp,ease,lerp,TAU,makeCanvas} from './ink.js'
import {pose,blendPose,paintCourier,STRIDE,CONTACT,COURIER_SPREAD} from './courier.js'
import {paintInk,inkSpread} from './inklings.js'
import {HZ} from './battle.js'
const {floor,ceil,sin,cos,max,min,abs,PI}=Math
// Combat coordinates mark the front of each unit. An invariant
// rig offset leaves walk distances untouched and keeps the two sides readable.
const inset=a=>a.boss?54:a.side===1?-20:20
const colors=['#ffc776','#dd8f56','#f5ca71','#a199da','#ffd976','#88dbdb','#b2ddff','#dc9851','#efad68','#82c1a9','#a9a2ff','#fed394']
// The field, posts, and all actors use the same coordinate system as combat.
// Static layers are painted once. The zoom and pan affect the picture only.
function bridge(k){
 const el=makeCanvas(2280,360),c=el.getContext('2d')
 c.scale(1.5,1.5);c.translate(260,72)
 const {line:l,rect,oval:o,group:g,shape:s,star}=pen(c)
 const plank=colors[k],rail=tint(plank,-.62),wood=tint(plank,-.28)
 for(let x=-250;x<1290;x+=126){
  g(x,0,0,()=>{
    rect(-17,11,34,143,5,rail,N,4);rect(-4,11,10,143,3,wood,null)
    s('M-11 99L-68 42H-40L-10 74L39 42H70L14 99Z',rail,N,3)
    rect(-24,36,48,30,4,wood,N,3.5)
    rect(-25,41,50,8,3,plank,N,2)
    o(0,57,3,3,G,N,2)
    l('M0 -18Q61 -1 126 -18',N,5);l('M0 -19Q61 -2 126 -19',plank,2.4)
    rect(-7,-28,14,31,4,wood,N,2.5);rect(-9,-31,18,9,3,plank,N,2)
  })
 }
 rect(-265,-16,1530,56,0,wood,N,3)
 for(let i=-6;i<30;i++){
  const x=i*46-6
  g(x,0,0,()=>{
   const col=tint(plank,-(((i+6)*12347)%9)*.016)
   s('M0 -14H46L53 20H7Z',col,wood,1.8)
   l('M2 -12H44M9 18H50',tint(plank,.63),2.3)
   l(i%3?'M13 -5L26 -5M32 11L48 11':'M7 -4L28 -4M10 13L36 13',wood,1.3)
   rect(6,20,46,15,2,wood,rail,2);o(13,27,2.1,2.1,rail,null);o(46,27,2.1,2.1,rail,null)
  })
 }
 rect(-265,34,1530,11,1,rail,N,2.5)
 for(let i=-3;i<12;i++){
  const x=i*126
  g(x,0,0,()=>{
   l('M0 37Q62 84 126 37',N,6.2);l('M0 37Q62 84 126 37',G,2.7)
   s('M33 56L52 61L37 78Z',i%2?R:B,N,2)
   s('M75 61L93 56L88 78Z',i%2?B:R,N,2)
   s('M54 61H73L63 83Z',W,N,2);star(63,68,4,G,null)
  })
 }
 return el
}
function station(dark){
 const el=makeCanvas(392,552),c=el.getContext('2d')
 c.scale(2,2);c.translate(103,258)
 const {line:l,rect,oval:o,group:g,shape:s,envelope,star}=pen(c)
 const coat=dark?'#6543a6':'#e63b2e',wall=dark?'#45337b':'#ffde9a',glow=dark?'#fd4e91':G,trim=dark?'#ab8ed7':W
 const deep=dark?'#271f53':'#973b30'
 o(-9,0,83,9,'#26294965',null)
 s('M-71 -9L-67 -86L-61 -123H40L51 -7Z',wall,N,4)
 rect(-77,-20,135,16,5,trim,N,4)
 rect(-81,-10,143,12,4,coat,N,4)
 g(-9,-2,0,()=>{
   for(const i of [-57,44]){rect(i,-106,14,94,3,coat,N,3);rect(i-3,-29,20,10,2,glow,N,2.5)}
   s('M-37 0V-46Q-37 -82 0 -82Q36 -82 36 -46V0Z',trim,N,3.6)
   s('M-27 0V-47Q-26 -72 0 -72Q27 -72 27 -47V0Z',N,N,2)
   s('M-27 -34L-14 -48H15L26 -34V0H-27Z',deep,null)
   if(dark){
     s('M-25 -48Q-23 -67 -1 -70Q19 -68 26 -48L18 -34L11 -45L2 -29L-9 -45L-18 -35Z',W,N,3)
     o(-14,-24,5,8,glow,null,-.5);o(14,-24,5,8,glow,null,.5)
   }else{
     rect(-21,-15,43,15,3,'#b45732',N,3);envelope(1,-17,36,.06)
   }
 })
 s('M-91 -98L-62 -127L-52 -166H32L44 -126L70 -98Z',coat,N,4.5)
 s('M-86 -99Q-76 -73 -57 -88Q-39 -73 -23 -88Q-7 -70 10 -88Q28 -72 41 -88Q60 -72 67 -99Z',deep,N,3.5)
 l('M-84 -103H62',glow,5)
 s('M-48 -148L-45 -185Q-16 -219 24 -184L29 -148Z',wall,N,3.5)
 s('M-60 -171Q-30 -209 -11 -211Q12 -210 40 -171Z',coat,N,4)
 l('M-51 -175H31',glow,5)
 rect(-17,-228,10,21,3,trim,N,3)
 s('M-12 -228V-251Q18 -255 28 -245Q43 -236 60 -243L50 -230L59 -218Q31 -212 11 -224Q3 -228 -12 -225Z',coat,N,3.6)
 star(14,-236,9,glow,N,1.6)
 o(-12,-251,6,6,G,N,2.8)
 if(dark){
   s('M-49 -133Q-93 -149 -79 -188Q-65 -163 -46 -165L-16 -150L21 -163Q42 -158 59 -187Q72 -151 31 -131Z',deep,N,4)
   s('M-69 -163Q-61 -152 -47 -153L-39 -141ZM25 -153Q39 -153 50 -163L22 -139Z',glow,null)
 }else{
   for(let i of [-1,1])g(-10,-135,0,()=>s('M5 9Q48 20 69 -13L53 -11L63 -25L36 -15L40 -26L4 -15Z',W,N,3.5),i,1)
 }
 o(-10,-134,38,38,glow,N,4);o(-10,-134,31,31,coat,N,3.5)
 if(dark){
  s('M-35 -135Q-35 -153 -11 -155Q11 -154 14 -135V-120L1 -123L-1 -114H-18L-21 -123L-33 -121Z',trim,N,3)
  o(-21,-136,6,8,N,null,-.65);o(0,-136,6,8,N,null,.65)
 }else envelope(-10,-134,44,-.12)
 for(let i of [-77,57]){
  rect(i-4,-97,8,27,3,G,N,2)
  rect(i-8,-72,16,24,6,glow,N,3);l('M'+(i-2)+' -66v9',W,3)
 }
 return el
}
function meter(c,x,y,w,h,f,fg){
 c.fillStyle=N;c.beginPath();c.roundRect(x-w*.5-2,y-2,w+4,h+4,5);c.fill()
 c.fillStyle='#35436c';c.fillRect(x-w*.5,y,w,h)
 if(f>0){c.fillStyle=fg;c.fillRect(x-w*.5,y,w*clamp(f),h);c.fillStyle='#ffffff70';c.fillRect(x-w*.5,y,w*clamp(f),h*.32)}
}
// Place readouts in CSS pixels. A camera zoom mustn't shrink the type or
// move a number under the warning card. Each box reserves its whole rise.
function free(boxes,x,y,w,h){
 for(const b of boxes)if(abs(x-b.px)<w+b.hw&&abs(y-b.py)<h+b.hh)return false
 return true
}
function occupy(boxes,b,x,y,w,h){
 b.px=x;b.py=y;b.hw=w;b.hh=h;boxes.push(b)
}
// The oval and glint never move relative to one another. Do not flatten
// the live warning ring, flight-height transform or team markers into them.
function guardGlow(p,boss,mid,side){
 p.oval(0,-mid,boss?100:55,mid+10,'#87e8ff45',side===1?'#adf7ff':'#f5a8ff',3)
 p.line('M-39 -67Q-35 -92 -12 -96',W,4)
}
function showGuard(c,p,cache,boss,mid,side){
 if(boss)return guardGlow(p,boss,mid,side)
 const key=mid*side
 let image=cache.get(key)
 if(!image){
   image=makeCanvas(240,288)
   const ctx=image.getContext('2d')
   if(!ctx)return guardGlow(p,boss,mid,side)
   ctx.setTransform(2,0,0,2,120,256)
   guardGlow(pen(ctx),boss,mid,side)
   cache.set(key,image)
 }
 c.drawImage(image,-60,-128,120,144)
}
const byPriority=(a,b)=>b.priority-a.priority
const byImpact=(a,b)=>byPriority(a,b)+((b.offset!=null)-(a.offset!=null))*600
function drawMeters(field,dx,ground){
 const {c,scale,width,meters,boxes,g}=field
 const p=pen(c),unit=clamp(scale,.64,1.28)
 meters.sort(byPriority)
 for(const m of meters){
  const a=m.actor,boss=a.boss,ward=g.boss?.escortUid===a.uid
  const x=Math.round(dx+m.x*scale)
  let y=Math.round(ground+m.y*scale)
  const w=Math.round((boss?88:42)*unit),h=Math.round((boss?6:4)*unit)
  const shield=a.shield>0,icon=ward||a.mark||a.root||a.slow||a.haste||m.warn
  const hw=w*.5+(icon?11*unit:4),hh=max(h*.5+(shield?5:3),icon?10*unit:0)
  if(ward&&field.guideTop)y=max(y,Math.ceil(field.overlay.hh*2+hh))
  // The escort flies across the boss. Its gold pointer takes precedence
  // over the second copy of the boss health bar already in the HUD.
  if(boss||a.fly){
   const head=m.head??={}
   occupy(boxes,head,x,y+(boss?72:67)*scale,(boss?51:32)*scale,(boss?52:38)*scale)
  }
  // A crowded formation shows the most vulnerable or tactically relevant
  // member. Never attribute the combined health of a group to one actor.
  m.shown=x>=hw&&x<=width-hw&&free(boxes,x,y,hw,hh)
  if(!m.shown)continue
  occupy(boxes,m,x,y,hw,hh)
  const left=x-w*.5,top=y-h*.5,hp=clamp(a.hp/a.maxHp)
  p.rect(left-1.5,top-1.5,w+3,h+(shield?6:3),3,N,null)
  c.fillStyle='#41476b';c.fillRect(left,top,w,h)
  c.fillStyle=a.side===1?'#56f0b7':'#ff6385';c.fillRect(left,top,max(1,w*hp),h)
  if(shield){c.fillStyle='#69eaff';c.fillRect(left,top+h+1,w*clamp(a.shield/a.maxHp*3),2)}
  if(icon){
   if(ward)p.group(x,y+3*unit,0,()=>p.shape('M-9 -3L0 0L9 -3V1L0 8L-9 1Z',G,N,2.5),unit)
   else if(m.warn)p.star(left,y,11*unit,G,N,2.8)
   else if(a.mark)p.oval(left,y,5*unit,5*unit,R,N,2)
   else if(a.root||a.slow)p.star(left,y,8*unit,'#8adfff',N,2.5)
   else p.bolt(left,y,8*unit,G,N,2.5)
  }
 }
}
function drawNumbers(field,dx,ground){
 const {c,prefs,scale,time,width,height,boxes,numbers,guideTop,overlay}=field
 const size=clamp(Math.round(scale*20),14,23),rise=prefs.calm?0:height<390?3:Math.round(size*.52)
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.strokeStyle=N
 if(field.resort){numbers.sort(byImpact);field.resort=false}
 for(const n of numbers){
  const x=dx+n.x*scale
  if(x<0||x>width){if(n.offset!=null)n.end=time;continue}
  const big=n.total>=55,font=big?size+2:size,hh=(font+rise+3)*.5
  c.font='900 '+font+'px "Post",sans-serif'
  if(n.font!==font){n.hw=c.measureText(n.text).width*.5+4;n.font=font}
  const hw=n.hw,py=ground-n.level*scale-hh-7
  // Once drawn, keep the label anchored to the impact. Repacking visible
  // numbers as new hits arrive would make them jump between targets.
  const pinned=n.offset!=null,gap=n.boss?54*scale+hw+3:hw*2+4
  for(let i=0;i<(pinned?1:9);i++){
   const col=i%3
   const shift=pinned?n.offset:-n.side*(col===0?7:col===1?gap:-gap)
   const cx=Math.round(clamp(x+shift,hw+1,width-hw-1))
   const topEdge=guideTop&&abs(cx-overlay.px)<overlay.hw+hw?overlay.hh*2:guideTop
   const bottom=ground-113*scale-hh
   const row=i<3?py:i<6?py-hh*2-1:bottom
   const cy=pinned?Math.round(py+n.row):max(Math.round(row),Math.ceil(topEdge+hh))
   if(cy>bottom+1||cy-hh<guideTop||!free(boxes,cx,cy,hw,hh)){
    // A passing flyer or a new warning can cover a label. Don't flash
    // the old value again after the obstruction has passed.
    if(pinned)n.end=time
    continue
   }
   if(!pinned){n.offset=cx-x;n.row=cy-py}
   occupy(boxes,n,cx,cy,hw,hh)
   const v=clamp((time-n.born)/.56)
   const top=Math.round(cy+rise*(.5-v*(2-v)))
   c.globalAlpha=clamp((n.end-time)*6)
   c.lineWidth=max(3,font*.22)
   c.fillStyle=n.heal?'#87ffad':n.side===1?'#ff95ab':big?'#ffe15d':'#fff'
   c.strokeText(n.text,cx,top);c.fillText(n.text,cx,top)
   break
  }
 }
 c.globalAlpha=1
}
function flyingLetter(c,x,y,u,time){
 const {line:l,group:g,envelope,star}=pen(c)
 g(x,y,sin(time*.2)*.13,()=>{
   l('M-155 1H-15','#ffad1777',13)
   l('M-100 16H-31M-110 -15H-36M-128 0H-30','#ffffef',5)
   envelope(0,0,57,-.1,G);star(-44+sin(time*.3)*9,-8,10,W,null)
 },u,abs(u))
}
// Use the combat countdown so landing stays on its tick at any replay speed.
// A second launch can replace the timer while the first arc is still in flight.
function leap(a,m,tick,f){
 const end=tick+a.jump
 if(!m.touchdown||a.hp>0&&m.touchdown!==end){
  const elapsed=m.touchdown>tick?tick-m.takeoff:0
  m.takeoff=tick-(elapsed?a.jump*elapsed/(m.touchdown-tick):0)
  m.touchdown=end
 }
 const p=clamp((tick+f-m.takeoff)/(m.touchdown-m.takeoff))
 return 160*p*(1-p)
}
let bridgeCache,bridgeId,blue,red
export class Field{
 constructor(canvas,g,prefs){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:true,desynchronized:false})
  this.prefs=prefs;this.hist=new Map();this.g=g
  this.dust=Array.from({length:128},()=>({end:-100,born:-100}))
  this.meters=[];this.boxes=[];this.numbers=[];this.spare=Array.from({length:24},()=>({}))
  this.home={};this.foe={}
  this.torsos=new Map();this.glows=new Map()
  this.index=0;this.time=0;this.shake=0;this.focus=200;this.locked=0;this.zoom=0;this.goal=0;this.dark=0
  this.active=[];this.lastTick=-1
  if(!bridgeCache||bridgeId!==g.stage.island){bridgeId=g.stage.island;bridgeCache=bridge(bridgeId)}
  blue??=station(false);red??=station(true)
  this.control=new AbortController()
  const bind=(key,fn)=>canvas.addEventListener(key,fn,{signal:this.control.signal})
  let grab=null
  bind('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);grab=[e.clientX,this.focus]})
  bind('pointermove',e=>{if(!grab)return;this.focus=grab[1]-(e.clientX-grab[0])/this.scale;this.locked=2.6})
  const up=()=>{grab=null}
  bind('lostpointercapture',up);bind('pointerup',up);bind('pointercancel',up)
  const guide=canvas.parentElement?.querySelector('#battle-guide')
  this.overlay={}
  const readGuide=()=>{
   this.guideTop=guide?.offsetTop||0
   const bottom=this.guideTop+(guide?.offsetHeight||0)+6
   this.overlay.px=this.width*.5;this.overlay.py=bottom*.5
   this.overlay.hw=(guide?.offsetWidth||0)*.5+4;this.overlay.hh=bottom*.5
  }
  this.sizer=new ResizeObserver(entries=>{
   const resize=entries.some(e=>e.target===canvas)
   if(resize)this.size()
   readGuide()
   if(resize)this.draw(1,0)
  })
  this.sizer.observe(canvas);if(guide)this.sizer.observe(guide)
  this.size();readGuide()
 }
 size(){
  const {canvas}=this,rect=canvas.getBoundingClientRect()
  const ratio=min(devicePixelRatio||1,2,1800/rect.width,1230/rect.height)
  this.width=rect.width;this.height=rect.height;this.ratio=ratio
  canvas.width=Math.max(1,Math.round(rect.width*ratio));canvas.height=Math.max(1,Math.round(rect.height*ratio))
 }
 dispose(){this.sizer.disconnect();this.control.abort();this.hist.clear();this.torsos.clear();this.glows.clear()}
 fx(type,x,y,duration,col,value=0,side=1,extra=0){
  const o=this.dust[this.index++%this.dust.length]
  o.type=type;o.x=x;o.y=y;o.duration=duration;o.born=this.time;o.end=this.time+duration;o.value=value;o.col=col;o.side=side;o.extra=extra
 }
 // Pool short bursts by nearby recipients. Keep repairs, healing, airborne
 // targets and boss impacts distinct, even in a single area strike.
 number(e,a){
  const {time,numbers,spare}=this
  const px=e.x+(e.uid?inset(e):0)
  const heal=e.type==='heal',ward=e.uid===this.g.boss?.escortUid
  const level=e.boss?209:a?.fly?216:!e.uid?226:e.side===1?146:135
  let n
  for(const item of numbers){
   if(item.end>time&&time-item.born<.28&&item.side===e.side&&item.heal===heal&&item.level===level&&item.ward===ward&&
      (item.uid===e.uid||abs(item.x-px)<90)){n=item;break}
  }
  if(!n){
   n=spare.pop()
   if(!n)return
   n.x=px;n.born=time;n.side=e.side;n.heal=heal;n.level=level;n.uid=e.uid;n.offset=null;n.total=0;n.ward=ward;n.boss=e.boss
   numbers.push(n)
  }
  n.total+=e.amount;n.text=(heal?'+':'')+n.total;n.font=0;n.end=time+.56
  n.priority=(e.boss?5000:ward?2000:0)+n.total
  this.resort=true
 }
 feed(e){
  const {side:s,amount:n,uid,type}=e,x=e.x+(uid?inset(e):0)
  const col=s===1?'#81f9ff':'#fa5176'
  const y=-(e.boss?87:e.fly?126:53)
  switch(type){
   case 'spawn':this.lastTick=-1;this.fx(1,x,-10,.35,col,40,s);if(e.boss)this.shake=6;break
   case 'attack':
   case 'talent':
    if(abs(e.tx-e.x)>80&&e.cast)this.fx(5,x,y,e.cast/HZ,e.heal?'#50ef9c':e.boss?'#ff5677':s===1?'#ffe658':'#d767ff',e.tx,s,e.target)
    else if(type==='talent')this.fx(1,x,-26,.36,G,50,s)
    break
   case 'hit':case 'heal':{
    const a=this.g.units.find(u=>u.uid===uid)
    const pos=a?.fly?y-85:y
    if(type==='hit'){
      // Express settles on every recipient on this tick. Stamp the targets at
      // once. Keep the flight trail low so it never overtakes a damage number.
      if(e.kind==='express')this.fx(8,x,pos+14,.225,G,uid%2,s)
      else this.fx(2,x,pos,.21,e.kind==='pulse'?R:G,uid%5,s)
    }
    if(this.prefs.numbers&&n>0)this.number(e,a)
    break
   }
   case 'base':this.shake=9;this.dark=.3;this.fx(2,18,-67,.24,R,2,-1);break
   case 'ko':if(e.boss)this.shake=8;this.fx(1,x,-31,.45,e.boss?G:W,45,s);break
   case 'skill':
    if(e.code===10){this.shake=6;this.fx(4,s===1?-75:1075,-19,.225,G,0,s)}
    if(e.code===8)this.fx(6,s===1?0:1000,-38,.48,'#a3f5fe',0,s)
    if(e.code===7)this.fx(1,s===1?0:1000,-80,.72,'#98eaff',125,s)
    break
   case 'deliver':this.fx(7,s===1?1000:0,-62,.68,G,n,s);break
   case 'perfect':this.shake=4;this.fx(1,this.focus,-66,.45,W,194,1);break
   case 'phase':this.shake=6;this.fx(1,x,-68,.6,'#ff669c',116,s);break
  }
 }
 draw(f,dt){
  const {c,g,width:w,height:h,ratio:r,prefs}=this
  if(!w||!h)return
  const calm=prefs.calm
  this.time+=dt
  const time=this.time,T=g.tick+f-1
  this.locked-=dt;this.shake=max(0,this.shake-40*dt);this.dark=max(0,this.dark-dt)
  const wide=w>h*1.2
  const y=floor(h*(wide?.81:.735)+clamp((wide?390:520)-h,0,100)*.1)
  const base=min(w/(wide?1010:555),h/(wide?347:510))
  // Keep the boss silhouette below the telegraph on short phones. Reserve
  // this space from the start so opening a warning never moves the camera.
  const room=(y-this.guideTop-(wide?73:83))/182
  const natural=this.guideTop&&g.stage.boss!=null?clamp(room,base*.84,base):base
  const fit=min(w/1250,natural)
  this.zoom=lerp(this.zoom,this.goal,calm?1:1-Math.exp(-10*dt))
  const scale=this.scale=lerp(natural,fit,this.zoom)
  const half=w/scale*.5
  let far=0,front=1000
  for(const a of g.units)if(a.hp>0&& !a.sent){if(a.side===1)far=max(far,a.x);else front=min(front,a.x)}
  const target=front-far<220?(far+front)*.5:far+84
  if(this.locked<=0)this.focus=lerp(this.focus,target,1-Math.exp(-3.6*dt))
  this.focus=half>=625?500:clamp(this.focus,half-125,1125-half)
  const dx=w*.5-this.focus*scale
  const j=calm?0:this.shake*.51
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,c.canvas.width,c.canvas.height)
  c.setTransform(r*scale,0,0,r*scale,(dx+j*sin(time*150))*r,(y+j*sin(time*89))*r)
  const left=this.focus-half,right=this.focus+half
  // Bunting, bridge & goal markers.
  const p=pen(c)
  c.drawImage(bridgeCache,-260,-72,1520,240)
  if(left< -260||right>1260){
   for(let z=1;z*1400<half+700;z++){
    c.drawImage(bridgeCache,-260-z*1518,-72,1520,240);c.drawImage(bridgeCache,-260+z*1518,-72,1520,240)
   }
  }
  const t=calm?0:time
  if(!calm){
    c.save()
    for(let i=0;i<18;i++){
     const x=-235+(i*471+time*(13+i%5*6))%1480
     if(x<left||x>right)continue
     const cy=-64-i*73%340+sin(i*6+t)*21
     c.globalAlpha=.65+.25*sin(i+t*2)
     p.star(x,cy,2.2+1.8*sin(t*3+i),W,null)
    }
    c.restore()
  }
  if(left<115){
   c.drawImage(blue,-134,-258,196,276)
   meter(c,-24,-206,89,9,g.enemy?g.delivered/g.target:g.hp/g.maxHp,'#74f2ab')
  }
  if(right>896){
   c.save();c.translate(1034,0);c.scale(-1,1);c.drawImage(red,-103,-258,196,276);c.restore()
   meter(c,1025,-205,89,9,g.enemy?g.enemy.delivered/g.target:g.seal/g.target,'#ff76ad')
  }
  if(g.stage.mode==='arena'||g.stage.rule==='tide'){
    p.group(500,-19,0,()=>{
     p.rect(-4,-117,8,118,2,N,null)
     p.shape('M2 -116H59L49 -100L59 -85H2Z',g.bridge?'#33c8f5':g.enemy?.bridge?R:W,N,3);p.star(28,-101,12,G,N)
    })
  }
  if(g.tick!==this.lastTick){
   this.lastTick=g.tick;this.active.length=0
   for(let i=0;i<3;i++)for(const a of g.units)if(i===a.trail)this.active.push(a)
   if(this.hist.size>60){const ids=new Set(g.units.map(a=>a.uid));for(const key of this.hist.keys())if(!ids.has(key))this.hist.delete(key)}
  }
  this.meters.length=0
  for(const a of this.active){
   const x=lerp(a.prevX,a.x,f)+inset(a)
   let memory=this.hist.get(a.uid)
   if(!memory){memory={state:null,at:time,entered:time,pose:null,from:null};this.hist.set(a.uid,memory)}
   // Remember takeoff even beyond the camera edge. Ordinary flyers stay aloft.
   const jump=a.jump?leap(a,memory,g.tick-1,f):0
   if(!a.airTimer)memory.airStart=null
   else memory.airStart??=g.tick-1
   if(x<left-118||x>right+118)continue
   const y=(a.trail-1)*8,boss=a.boss
   const air=!a.fly?0:!a.airTimer?1:ease(min(T-memory.airStart,a.airTimer-f)/(HZ*.28))
   const lift=air*(87+sin(t*4+a.uid)*6)+jump
   const q=a.owner?1:boss?1.03:a.elite?1.09:1
   const s=a.side
   // The tutorial waits for the second tap at simulation tick zero.
   // Let Moss finish landing once in wall time while the world is paused.
   const waiting=a.side===1&&a.spawnTick===0&&a.state==='spawn'&&g.stage.intro
   const elapsed=max(waiting?time-memory.entered:0,(T-a.sinceTick)/HZ)+(g.outcome!=='playing'?this.after||0:0)
   const distance=max(0,(a.x-a.prevX)*s)
   const walk=(a.walk-distance*(1-f))/q
   if(memory.state!==a.state){
    memory.starting=a.state==='move'&&!memory.pose?.run
    if(memory.starting){
     // Start with the same foot forward as in the previous standing pose.
     const home=a.owner?COURIER_SPREAD:inkSpread(boss,a.id)
     memory.start=(a.walk-distance)/q
     memory.bias=(memory.stance===-1?0:.5)+max(0,CONTACT/2-home/STRIDE)
    }
    // The first visible step can already be a fraction of a tick in motion.
    memory.from=memory.pose;memory.at=time-(memory.starting?min(dt,elapsed):0);memory.state=a.state
   }
   const phase=(walk-(memory.start||0))/STRIDE+(memory.bias||0)
   const pic=pose(a.state,elapsed,phase,t+a.uid*.39,clamp(a.windup/(HZ*.38),.34,1.12),a.evolved)
   if(calm&&pic.mood===1)pic.mood=0
   const blended=memory.pose=blendPose(memory.from,pic,(time-memory.at)/(a.state==='hit'?.045:.09))
   if(blended.run===1)memory.stance=sin(TAU*(phase-CONTACT/2))<0?-1:1
   const stance=memory.stance,push=memory.starting&&blended.run<1?walk-memory.start:0
   if(a.sent)blended.alpha*=clamp((a.life+1)/9)
   const warn=g.warning?.uid===a.uid?clamp((T-g.warning.startTick)/(g.warning.endTick-g.warning.startTick)):0
   const mid=boss?80:a.owner?56:45
   const shield=a.shield>0||a.protect>0||a.owner?.shelterTick>T+1
   c.save();c.translate(x,y)
   p.oval(0,-1,boss?65:34,boss?10:6,'#36233e4c',null)
   if(a.owner&&g.enemy)p.oval(0,0,33,6,null,s===1?'#33f1ff':'#ff457a',3)
   c.translate(0,-lift)
   if(shield)showGuard(c,p,this.glows,boss,mid,s)
   if(a.hit&&!calm)c.translate(s*-1.5,0)
   if(a.owner)paintCourier(c,a.source,blended,phase,t,{dir:s,size:q,calm,stance,push,torsos:this.torsos,quality:scale*r>1.12?2:1})
   else paintInk(c,a,blended,phase,t,{dir:s,size:q,calm,stance,push,air,warning:warn,quality:scale*r>1.12?2:1})
   if(a.hp>0&&!a.sent){
    const ward=g.boss?.escortUid===a.uid
    if(boss||a.fly||ward||a.elite||a.hp<a.maxHp||a.shield||a.root||a.slow||a.haste||a.mark){
     memory.x=x;memory.y=y-lift-(boss?198:a.owner?138:116)
     memory.actor=a;memory.warn=warn>.001
     // Reserve airborne faces before laying out the ground formation.
     const rank=ward?10:boss?9:a.fly?8:a.mark?6:a.hp<.25*a.maxHp?5:a.elite?4:a.shield?3:2
     memory.priority=rank-a.hp/a.maxHp+(memory.shown?.04:0)
     this.meters.push(memory)
    }
    if(warn>.001)p.oval(0,-mid,85+8*sin(t*11),93,null,'#ff4163',4)
   }
   c.restore()
  }
  if(g.outcome!=='playing')this.after=(this.after||0)+dt
  for(const o of this.dust){
   if(o.end<time)continue
   const v=clamp((time-o.born)/o.duration)
   if(calm&&o.type!==7)continue
   const s=o.side,x=o.x,cy=o.y
   c.save();c.globalAlpha=clamp((1-v)*3)
   if(o.type===1){
    const rad=o.value*(.3+.86*ease(v))
    p.oval(x,cy,rad,rad*.76,null,o.col,4*(1-v))
    for(let i=0;i<6;i++)p.star(x+rad*sin(i*TAU/6),cy+rad*.8*cos(i*TAU/6),8*(1-v),o.col,null)
   }else if(o.type===2){
    p.group(x,cy,o.value+.42*v,()=>{
     p.shape('M-3 -9L13 -33L10 -8L36 -12L14 3L21 20L3 11L-5 27L-10 10L-34 16L-17 -3L-26 -17Z',o.col,'#fc752a',2)
     p.star(0,0,19,W,null)
    },(this.active.length>9?.72:1)*(.7+.28*sin(PI*v)))
   }else if(o.type===4){
    flyingLetter(c,x+s*v*1200,cy-sin(PI*v)*11,s*1.08,20*time)
   }else if(o.type===8){
    p.group(x,cy-12*v,(o.value?.17:-.17)*(1-v),()=>{
     p.star(0,0,41*(.72+sin(PI*v)*.36),G,W,1.5)
     p.envelope(0,0,32+v*9,-.13,W)
    },this.active.length>9?.78:1)
   }else if(o.type===5){
    const a=g.units.find(u=>u.uid===o.extra)
    const ax=lerp(x,a?a.x+inset(a):o.value,v),ay=lerp(cy,a?.fly?-120:-50,v)-sin(v*PI)*45
    p.oval(ax-8*s,ay,17,6,o.col,N,1.5,.3*(v-.5));p.star(ax,ay,11,W,null)
   }else if(o.type===6){
    p.group(x+s*v*1020,cy,0,()=>{
      p.line('M-110 0H24C70 0 62 -47 34 -40Q20 -37 25 -23M-86 14H-5Q22 14 12 34M-76 -17H-9Q10 -17 -4 -56',o.col,9)
    },s*1.7,1.7)
   }else if(o.type===7){
    p.envelope(x-30*s,cy-(calm?20:170*ease(v)),63,.23,G)
   }
   c.restore()
  }
  this.boxes.length=0
  if(this.guideTop)this.boxes.push(this.overlay)
  if(left<115)occupy(this.boxes,this.home,dx-24*scale,y-201*scale,48*scale,9*scale)
  if(right>896)occupy(this.boxes,this.foe,dx+1025*scale,y-200*scale,48*scale,9*scale)
  c.save();c.setTransform(r,0,0,r,0,0)
  drawMeters(this,dx,y)
  for(let i=this.numbers.length-1;i>=0;i--){
   const n=this.numbers[i]
   if(n.end<=time||!prefs.numbers){this.spare.push(n);this.numbers.splice(i,1)}
  }
  if(this.numbers.length)drawNumbers(this,dx,y)
  c.restore()
  if(this.dark>0&&!calm){c.setTransform(1,0,0,1,0,0);c.strokeStyle='rgba(255,49,80,'+this.dark+')';c.lineWidth=36*r;c.strokeRect(0,0,w*r,h*r)}
 }
}

