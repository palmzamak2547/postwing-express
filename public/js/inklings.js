// Ink critters. Each cel pivots at its cheeks, with independent planted feet,
// sweep, tail and face motion. The atlas holds only the recently visible cels.
import { INK as N, PAPER as W, GOLD as G, RED as R, TAU, pen, tint, lru, makeCanvas, clamp } from './ink.js'
import { bootStep, STRIDE } from './courier.js'

const { sin, cos, abs } = Math
const V = '#6948af', D = '#392f72', L = '#a787ef', B = '#252752', M = '#ffc372', F = '#ff835f'
const A = '#54ded5', C = '#f6daaa', P = '#f05b92'
const SKY='#85d7ff',T='#178d9f',J='#4eba85',H='#c9e97c',Z='#824058',STEEL='#7381ae'
const cache = lru(48)
const plum = ['#7750ce','#a54270','#7951b0','#6460b1','#7458cb']
// 0 glare, 1 wide-eyed, 2 sly lids, 3 visor, 4 one raised brow.
const looks=[
  4,0,3,0,1, 1,3,2,4,0, 0,4,0,3,2, 2,3,0,1,2,
  1,0,4,3,2, 1,0,3,2,0, 1,3,0,4,2, 1,0,3,2,0,
  0,0,4,0,2, 1,0,4,3,2, 4,0,1,2,3, 1,3,0,2,4,
]
const bossLooks=[0,4,2,0,1,2,3,4,0,0,0,3,2,0,4,3,1,0]
const base = (p, fill = V, shape = 'M-33 -2C-33 -20 -20 -31 1 -31Q32 -30 34 -3C37 21 22 31 -1 30Q-36 30 -33 -2Z') => {
  p.shape(shape,fill,N,3.9)
  p.shape('M-30 -4C-24 19 0 26 26 14Q18 29 -2 27Q-32 26 -30 -4',tint(fill,-.42),null)
}
function gleam(p,x=-21,y=-18,r=-.6) {
  p.oval(x,y,6,3,'#dccbff',null,0,r)
  p.oval(x-6,y+6,1.8,1.9,W,null)
}
function eye(p,x,y,side,mood,hue) {
  const {group:g,oval:o,line:l,shape:s}=p
  g(x,y,-side*.1,()=>{
    if (mood===2) {
      l('M-6 -5L6 5M-6 5L6 -5',N,5)
      l('M-6 -5L6 5M-6 5L6 -5',W,2.7)
    } else if (mood===1) {
      l('M-7 -2Q0 3 7 -2',N,5.4)
      l('M-7 -2Q0 3 7 -2',W,2.3)
    } else if(mood===0&&(p.look===1||p.look===4&&side===1)){
      o(0,0,9.7,9.4,W,N,2.6)
      o(2*side,.7,5,6.2,hue,N,1.6)
      o(2.4*side,.6,2.5,4.4,N,null)
      o(2.4*side-1.7,-2.7,2,2,W,null)
      l('M-10 -8Q-2 -14 7 -8',N,2.6)
    } else if (mood===0&&p.look===2){
      s('M-10 -5Q-8 9 2 8Q10 7 10 -1Q2 -1 -10 -5Z',W,N,2.4)
      o(3*side,2,3.7,4.7,hue,N,1.4)
      o(3*side,2,1.9,3.5,N,null)
      l('M-14 -8L-9 -5L9 -1',N,3.8)
      o(3*side-1,1,1.45,1.5,W,null)
    } else if (mood===0&&p.look===3){
      s('M-11 -5L10 -1L8 7L-7 6Z',W,N,2.6)
      s('M-2 -3L6 -2L5 6L-1 6Z',hue,N,1.1)
      l('M1 0L2 5',N,2.3)
      l('M-11 -6L10 -2',N,3.5)
    } else {
      s('M-11 -8Q-7 -4 10 -2Q10 9 0 9C-9 9 -12 2 -11 -8Z',mood===3?G:W,N,2.8)
      o(3*side,2,4.3,5,hue,N,1.4)
      o(3.5*side,2,2.1,4,N,null)
      o(3*side-1,0,1.6,1.5,W,null)
      l('M-12 -9Q-5 -6 10 -2',N,3.6)
    }
  },side,1)
}

function visage(p,mood,x=6,y=0,style='grin',hue=R) {
  const {group:g,shape:s,oval:o,line:l}=p
  g(x,y,0,()=>{
    eye(p,-12,0,1,mood,hue)
    eye(p,12,-1,-1,mood,hue)
    g(1,13,0,()=>{
      if (style==='beak') {
        s('M-3 -5Q9 -11 21 2Q19 10 12 10Q9 7 5 7H-4L-11 0Z',G,N,3)
        s('M-8 0Q1 3 14 2L12 7L-3 6Z','#e9832e',null)
        l('M-7 0Q5 3 14 2',N,2.3)
        l('M0 -4Q6 -6 11 -3',W,1.8)
      } else if (style==='bill') {
        s('M-10 -2Q-4 -9 5 -5L19 0Q16 8 4 7L-6 6L-11 2Z',G,N,2.6)
        l('M-6 1L11 2',N,1.9)
      } else if (style==='pout') {
        o(3,1,8,6,F,N,2.4)
        o(4,1,3.5,2.8,B,null)
      } else if (style==='snout') {
        o(0,2,13,7.8,C,N,2.3)
        s('M-6 -3Q0 -6 6 -3Q4 4 0 4Q-4 3 -6 -3Z',N,null)
        l('M-6 5L0 3L5 5',N,1.9)
      } else if(style==='mask') {
        s('M-13 1L0 -2L14 1L9 7L-2 9L-10 6Z',G,N,2.5)
        l('M-5 2L-4 6M1 2L2 6M6 2L7 5',N,1.9)
      } else if (style==='moustache') {
        s('M0 -1Q4 -5 11 0Q16 3 20 -2Q18 10 0 5Q-18 10 -20 -2Q-15 3 -10 0Q-4 -5 0 -1Z',W,N,2.5)
      } else if (mood===2) l('M-8 2Q0 -3 7 3',N,3)
      else {
        s('M-11 -1Q1 2 10 -3Q9 8 0 8Q-8 8 -11 -1Z',B,N,2.4)
        o(1,5,4.4,1.9,F,null)
        s('M-10 -1L-4 0L-6 4ZM3 -1L9 -3L6 3Z',W,null)
      }
    })
  })
}
function crown(p,x,y,r=0,k=1) {
  const {group:g,oval:o,line:l,shape:s,star}=p
  g(x,y,r,()=>{
    s('M-21 -16L-9 -9L-2 -23L8 -9L20 -16L15 1Q0 -2 -16 1Z',G,N,3)
    s('M-14 -5Q-4 -7 14 -5L12 0L-13 0Z','#e77d31',null)
    l('M-16 0Q-1 -3 15 0',G,3.4)
    o(-21,-16,3,R,N,1.8)
    o(20,-16,3,R,N,1.8)
    star(-1,-10,7,W,N,1.6)
  },k)
}
function flare(p,r=0) {
  p.group(-20,-21,r,()=>{
    p.shape('M6 7Q-17 8 -21 -11L-12 -8L-16 -22Q4 -15 6 7Z',R,N,3)
    p.shape('M1 1L-9 -6L-4 -6L-8 -14Q2 -8 1 1',G,null)
  })
}
function floret(p,x,y,r,col,heart=G){
  p.group(x,y,.17,()=>{
    for(let i=0;i<5;i++) p.group(0,0,i*TAU/5,()=>p.oval(0,-6.1,4.3,6,col,N,1.9))
    p.oval(0,0,4,4,heart,N,1.7)
  },r/12)
}
function leaf(p,x,y,r,k,col=J) {
  p.group(x,y,r,()=>{
    p.shape('M0 0Q-13 -10 -3 -25Q13 -14 0 0Z',col,N,2.5)
    p.line('M0 -3L-2 -15',H,2)
  },k)
}
function medical(p,x,y,k=1) {
  p.group(x,y,0,()=>{
    p.oval(0,0,9,9,W,N,2.2)
    p.line('M0 -5V5M-5 0H5',J,4)
  },k)
}
function fluff(p,x,y,w,h,col=W) {
  p.group(x,y,0,()=>{
    p.shape('M-37 4Q-45 -7 -32 -14Q-35 -27 -18 -26Q-15 -37 -1 -32Q11 -41 20 -26Q36 -28 33 -13Q46 -4 37 6Q41 21 25 22Q14 33 3 27Q-7 36 -17 26Q-34 28 -33 15Q-46 13 -37 4Z',col,N,3.2)
  },w/80,h/66)
}
function spikes(p,count,x,y,r,col,alt=col,round=false) {
  p.group(x,y,0,()=>{
    for(let j=0;j<count;j++){
      p.group(0,0,j*TAU/count,()=>{
        p.shape(round?'M-11 -23L-9 -37Q0 -46 9 -36L11 -23Z':'M-11 -24L0 -43L10 -24Z',j%2?col:alt,N,3)
        if(!round)p.line('M-3 -30L0 -36',W,1.7)
      })
    }
  },r/43)
}
function ear(p,x,y,r,k,outer,inner,sharp=false) {
  p.group(x,y,r,()=>{
    if(sharp){
      p.shape('M-14 5Q-16 -7 -7 -26Q5 -23 15 3Z',outer,N,3.5)
      p.shape('M-9 -2L-7 -19L6 -4Z',inner,null)
    } else {
      p.oval(0,0,13.5,14.5,outer,N,3.1)
      p.oval(1,0,8,9,inner,null)
    }
  },k)
}
function collar(p,col=R,badge=G) {
  p.shape('M-25 15Q0 26 25 15L23 26Q3 32 -23 26Z',col,N,2.5)
  p.oval(-10,24,5,5,badge,N,1.8)
  p.oval(-11.5,22.4,1.7,1.3,W,null)
}
function hull(p,fill,metal=false){
  const {shape:s,line:l,oval:o}=p
  s('M-41 6L-8 15L19 15L43 5Q39 23 22 31H-19Q-35 27 -41 6Z',fill,N,3.5)
  s('M-32 19L3 23L34 18L21 28H-17Z',metal?B:'#ba5270',null)
  l('M-36 12L-9 19H15L37 12',metal?G:R,3)
  for (const x of [-16,0,16])o(x,24,3.4,3.4,metal?G:SKY,N,1.9)
}
function sail(p,x,y,r,k=1){
  p.group(x,y,r,()=>{
    p.line('M0 -44V9',N,4.5)
    p.shape('M-2 -38L-30 1Q-15 -4 0 1Z',W,N,3)
    p.shape('M-22 -11L-3 -16L-3 -10L-25 -6Z',R,null)
    p.shape('M0 -45Q12 -50 19 -42L8 -40L1 -35Z',R,N,2.5)
  },k)
}
function spiralHorn(p,x,y,r,dir,col=G,k=1) {
  p.group(x,y,r,()=>{
    p.shape('M11 7Q24 -9 8 -17C-10 -25 -24 -1 -12 10Q-4 20 7 9Q12 0 1 -2Q-3 -2 -3 3Q-9 -3 1 -7Q11 -10 11 7Z',col,N,3)
    p.line('M-5 -16L-2 -10M-14 -7L-9 -6M-14 4L-9 3',tint(col,-.27),1.9)
  },dir*k,k)
}
function shellLight(p,x,y,k=1) {
  p.group(x,y,0,()=>{
    p.oval(0,0,9,9,SKY,N,2)
    p.oval(1,-1,7,7,W,null)
    p.oval(3,2,4,4,'#e6ddfd',null)
    p.oval(-3,-4,2,2,'#ffffff',null)
  },k)
}

function duke(p,mood,angry) {
  const {shape:s,oval:o,line:l,group:g,star}=p
  // Captain's battered bicorne, windstream plumes and a wax-sealed cravat.
  s('M-21 12Q-39 8 -43 22L-33 21L-38 28Q-19 28 -10 19Z',R,N,3.4)
  s('M-24 6L-33 18L-20 17L-27 27Q-4 35 19 22L32 24L28 15L35 8L25 -10Z',angry?'#8c407c':D,N,3.6)
  s('M-21 2L-38 4L-33 -7L-41 -16L-34 -18Q-27 -34 3 -33Q38 -31 34 -1L38 10L30 10L32 17L18 21L-6 20L-26 13Z',angry?'#733aa0':'#5946ac',N,3.8)
  s('M-31 -3L-14 6L-15 14L-25 10L-22 7L-31 7Z',L,null)
  s('M-21 1Q-15 9 -1 10L16 9L25 17Q10 23 0 19L-8 21L-8 17L-16 17Z',W,N,2.3)
  s('M-24 15Q-4 25 19 18L20 24Q4 32 -21 24Z',R,N,2.4)
  o(-8,24,6.4,6.1,G,N,2.1)
  star(-8,24,4.4,W,null)
  visage(p,mood,8,-3,'beak',R)
  s('M-28 -19Q-51 -22 -49 -39Q-37 -33 -32 -37L-39 -47Q-20 -46 -13 -31Z',A,N,3.2)
  s('M-34 -25Q-26 -48 -8 -46Q12 -45 20 -32L36 -36L28 -17Q1 -12 -27 -15L-37 -27Z',B,N,3.4)
  s('M-29 -28Q-7 -41 6 -35L18 -28Q-2 -34 -23 -23Z',V,null)
  l('M-32 -28L-25 -20Q0 -18 26 -22L32 -32',G,3.4)
  s('M-22 -18Q0 -24 27 -20L37 -13Q20 -15 6 -12L-20 -12Z',angry?R:'#332658',N,2.9)
  g(2,-28,-.12,()=>{
    s('M-5 -5L-16 -8Q-13 2 -5 3H5Q13 1 16 -8L4 -5Z',W,N,2.1)
    o(0,-1,7.5,7.5,G,N,2.2)
    star(0,-1,5.5,angry?R:V,null)
  })
}

function coastal(p,id,mood,color) {
  const {shape:s,line:l,oval:o,group:g}=p
  switch(id) {
    case 0:
      s('M-31 1Q-29 -12 -15 -21Q-1 -29 -8 -44Q13 -40 14 -25Q31 -16 32 2Q34 26 6 29Q-33 32 -31 1Z',color,N,3.9)
      s('M-26 -1Q-22 17 -2 22Q18 24 29 11Q22 28 -4 26Q-30 25 -26 -1',D,null)
      s('M-11 -20Q1 -28 -2 -37Q7 -33 8 -26Q-5 -26 -11 -20',L,null)
      gleam(p,-17,-13)
      visage(p,mood,3,0)
      break
    case 1:
      s('M-31 -5L-37 -23L-21 -19Q-2 -29 22 -20L35 -24L32 -5L36 6L24 19Q1 31 -24 20L-35 7Z',color,N,3.8)
      s('M-31 -5Q-24 -19 -8 -20L17 -17L28 -8L14 -13L-6 -10L-15 -14Z',F,null)
      s('M-24 11L-11 10Q6 19 26 10L21 20Q-13 28 -24 11Z',W,N,2.3)
      l('M-26 -11L-20 -23M22 -13L26 -25',N,5)
      o(-21,-25,5.6,5.7,F,N,2.6)
      o(26,-26,5.2,5,R,N,2.6)
      visage(p,mood,4,-3,'grin',G)
      break
    case 2:
      s('M-14 15Q-43 13 -43 -9Q-44 -30 -23 -35Q-2 -42 10 -23L6 -5Z','#9e78db',N,3.8)
      l('M-17 -7Q-21 -23 -30 -18Q-36 -14 -31 -10',D,4.8)
      base(p,D)
      s('M-30 -2L-35 -24Q-29 -42 -17 -35Q-9 -48 1 -41Q15 -48 22 -34Q34 -36 37 -19L34 -5Q15 -15 -10 -12Z','#a784ea',N,3.8)
      s('M-29 -6L-29 -23L-21 -28Q-25 -22 -21 -12L-8 -12L-10 -18L-3 -11Z','#6d4eae',null)
      l('M-16 -33Q-10 -26 -10 -15M2 -38L4 -16M21 -32L18 -14',D,2.6)
      s('M-32 -11Q-7 -16 34 -10L39 -4Q5 -9 -31 -3Z',G,N,2.9)
      s('M-25 15L3 20L29 12L22 27L3 33L-20 28Z','#a993c9',N,2.8)
      visage(p,mood,5,3,'mask')
      break
    case 3:
      s('M-22 -8L-37 -9L-28 -16L-35 -27L-19 -22Q-7 -36 0 -38L-2 -27Q32 -29 31 0Q33 25 7 26L-14 24L-26 11L-32 12Z',color,N,3.8)
      s('M-18 -5Q-13 -12 -7 -6Q5 6 25 -9L29 -1Q32 17 10 22Q-17 23 -18 -5',W,null)
      s('M-19 -16Q3 -24 24 -16Q5 -20 -11 -12Z',L,null)
      visage(p,mood,5,0,'bill',R)
      break
    case 4:
      for(let i=0;i<11;i++)g(0,0,TAU*i/11,()=>s('M-10 -25L-1 -40L10 -24Z',i%2?G:L,N,3))
      o(0,0,33,31,color,N,3.9)
      s('M-27 11Q1 1 28 11Q15 32 -5 27Q-20 25 -27 11Z',C,null)
      gleam(p)
      o(-23,7,3,3,D,null)
      o(-21,14,2,2,D,null)
      visage(p,mood,7,-1,'pout',G)
      break
  }
}

function breeze(p,id,mood) {
  const {shape:s,oval:o,line:l,group:g,rect,star}=p
  switch(id){
    case 5:
      sail(p,-3,0,-.19)
      g(4,-1,0,()=>{base(p,V);gleam(p);visage(p,mood,5,-3)},.84)
      hull(p,W)
      break
    case 6:
      for(const x of [-22,-4])g(x,-27,-.1,()=>{
        rect(-7,-15,14,23,2,STEEL,N,3.5)
        rect(-9,-15,18,7,2,R,N,2.5)
      })
      rect(-32,-26,66,47,10,D,N,3.8)
      s('M-36 -26H33L39 -13L-37 -18Z',T,N,3.3)
      l('M-28 -22L24 -20',A,2.3)
      visage(p,mood,5,-4,'mask',G)
      hull(p,STEEL,true)
      break
    case 7:
      leaf(p,-24,-10,-.93,1.15)
      base(p,'#673978')
      collar(p,J)
      s('M-42 -12Q-39 -20 -4 -43Q16 -37 41 -12Q4 -19 -42 -12Z',G,N,3.2)
      s('M-22 -18L-4 -38L3 -39L9 -19Z',M,null)
      l('M-38 -15Q0 -22 38 -15',R,3.5)
      l('M-21 -18L-8 -35M-8 -19L-3 -36M5 -19L1 -36M18 -18L5 -34','#b76d3c',1.8)
      medical(p,12,-22,.93)
      visage(p,mood,4,-1,'pout',J)
      break
    case 8:
      s('M-30 -7Q-17 -24 -25 -33Q0 -30 11 -19L29 3L-16 22L-35 23L-31 12L-42 9Z',T,N,3.2)
      s('M-37 5Q-20 -18 -1 -21Q28 -27 36 -3Q41 18 24 22L-16 22Z','#7152ae',N,3.6)
      s('M-23 7Q-4 16 35 5Q38 23 8 24Q-13 22 -23 7Z',M,N,2.5)
      for(let i=0;i<3;i++)o(-23+i*4,-5-i*4.2,1.8,1.8,A,null)
      visage(p,mood,9,-3)
      break
    case 9:
      o(1,-31,7,10,null,N,3)
      rect(-15,-32,30,66,5,G,N,3.4)
      rect(-28,-25,57,48,13,R,N,3.8)
      s('M-22 -20Q-4 -25 21 -18L17 14Q-3 18 -25 15Z',P,null)
      for(const y of [-16,-10,12,17])l('M-23 '+y+'h47',Z,2)
      s('M-19 1L-10 -15L-5 -7L11 -23L17 -5L24 1L17 15L-12 15Z',V,N,2.3)
      visage(p,mood,3,-1,'grin',G)
      break
    case 10:
      s('M-24 7L-42 -14L-22 -11L-30 -32L-4 -21L18 -34L33 -7L41 4L17 17L-3 30L-18 11Z',W,N,3.8)
      s('M-22 -8L-25 -26L-5 -17L-3 23L-15 8Z',SKY,null)
      s('M1 -16L16 -29L29 -9L14 -5Z','#b9c5fc',null)
      s('M-9 2L-5 24L23 7Z',V,null)
      visage(p,mood,6,-3,'bill')
      break
    case 11:
      s('M-9 -17Q-32 -36 -44 -15Q-51 6 -31 24Q-12 37 7 20L-6 9Q-30 22 -32 1L-18 8Z',F,N,3.5)
      l('M-44 8L-33 6M-37 17L-28 12M-25 26L-23 17',Z,2.5)
      base(p,'#ad4772')
      s('M-18 -21L-8 -37L12 -27L33 -17L25 -10Q3 -17 -18 -21Z',F,N,3)
      l('M-4 -25Q4 -49 28 -39M-8 -25Q-11 -45 -31 -37',N,3.1)
      o(28,-39,3.5,3.5,G,N,2)
      o(-31,-37,3.5,3.5,G,N,2)
      visage(p,mood,5,-2)
      break
    case 12:
      s('M-42 -11L0 -42L42 -11L3 33Z','#6867cd',N,3.8)
      s('M-36 -12L-3 -36L-1 -11Z',W,null)
      s('M1 -36L36 -12L2 -11Z',R,null)
      s('M-33 -7L-3 -6L1 26Z',D,null)
      l('M-36 -10L36 -10M0 -36L2 22',N,2.8)
      visage(p,mood,2,-2,'grin',G)
      break
    case 13:
      fluff(p,0,-7,83,67,'#e7e7ff')
      o(3,2,28,26,D,N,3.1)
      spiralHorn(p,-27,-11,-.32,1)
      spiralHorn(p,29,-14,.32,-1,G,.86)
      s('M-12 -20Q-18 -32 -6 -32Q1 -39 7 -33Q18 -32 13 -20Q1 -13 -12 -20Z',W,N,2.6)
      visage(p,mood,4,-1,'snout',SKY)
      break
    case 14:
      sail(p,-14,-4,-.15,1.08)
      g(4,0,0,()=>{
        base(p,D)
        s('M-35 -15L-27 -33L-8 -25L15 -30L29 -13Z',W,N,3)
        l('M-30 -19L22 -17',R,4)
        visage(p,mood,5,-1)
      },.88)
      s('M-43 18L31 19L44 11Q45 25 32 28L-29 29Z',SKY,N,3.2)
      l('M-32 22H20',W,2.4)
      break
    case 15:
      ear(p,-21,-24,-.24,1.24,V,P)
      ear(p,20,-22,.25,1.08,V,P)
      base(p,D)
      s('M-29 -7Q6 -20 29 -11L32 -4Q-4 -7 -28 0Z',L,null)
      l('M-19 10L-36 7M-20 13L-34 17M27 8L38 5M26 12L38 14',N,2.6)
      visage(p,mood,6,0,'snout',P)
      break
    case 16:
      flare(p,.16)
      s('M-35 1L-31 -22L-11 -36H15L33 -19L36 4L24 24L4 33L-23 25Z',STEEL,N,3.8)
      s('M-30 -6L-7 -14L11 -11L32 -6L26 19L4 28L-19 21Z',B,N,2.8)
      s('M-34 -5L-30 -18L1 -9L34 -18L36 -5L5 -2Z',L,N,3.1)
      s('M-5 -33L4 -39L11 -33L8 -12L2 -6L-3 -12Z',G,N,2.4)
      visage(p,mood,4,1,'mask',R)
      break
    case 17:
      ear(p,-22,-14,-.16,1.1,D,P,true)
      ear(p,19,-16,.53,1.08,D,P,true)
      base(p,'#6e458b')
      s('M-4 -28Q-9 -15 10 -15C-1 -6 -14 -18 -4 -28Z',G,null)
      visage(p,mood,4,0,'grin',P)
      break
    case 18:
      s('M-13 -22Q-29 -41 -4 -51Q-8 -42 2 -38L11 -44Q25 -35 13 -21Z',R,N,2.9)
      s('M-4 -24L-7 -36L1 -29L8 -35L8 -25Z',G,null)
      rect(-28,-25,59,51,7,'#803f8d',N,3.7)
      rect(-30,-26,63,10,4,G,N,2.8)
      rect(-30,18,63,9,3,G,N,2.8)
      s('M-23 -14L-11 -14L-22 14Z',P,null)
      star(0,-19,7,W,N)
      visage(p,mood,3,-1)
      break
    case 19:
      o(-2,-31,8,10,null,N,5.5)
      o(-2,-31,8,10,null,G,2.6)
      o(2,24,9,9,G,N,3)
      s('M-38 19Q-29 6 -29 -11Q-25 -34 0 -31Q31 -33 30 -5Q29 3 37 19Z',D,N,3.7)
      s('M-35 14Q-10 21 34 14L40 22Q12 29 -38 23Z',G,N,3.3)
      l('M-24 -12Q-17 -30 10 -26',L,4.5)
      medical(p,0,-23,.96)
      visage(p,mood,4,-2,'grin',J)
      break
  }
}

function dial(p,x,y,r,face=W) {
  const {group:g,oval:o,line:l}=p
  g(x,y,0,()=>{
    o(0,0,12,12,G,N,2.5)
    o(0,0,8.5,8.5,face,N,1.7)
    l('M-1 -6L0 0L6 -2',N,2.2)
    o(0,0,1.9,1.9,R,null)
  },r/12)
}
function crystal(p,x,y,rot,k,color=SKY) {
  p.group(x,y,rot,()=>{
    p.shape('M-8 1L-11 -14L-4 -30L7 -22L10 -7L4 1Z',color,N,2.6)
    p.shape('M-8 -14L-4 -25L-1 -5Z',W,null)
    p.shape('M2 -4L0 -22L6 -19L8 -7Z',tint(color,-.25),null)
  },k)
}
function antlers(p,x,y,r,k,col=F) {
  p.group(x,y,r,()=>{
    const d='M1 5Q-6 -2 -2 -13L-3 -26M-2 -12Q-16 -12 -14 -24M-3 -18Q9 -17 10 -31'
    p.line(d,N,10)
    p.line(d,col,5.2)
    p.line('M-1 -22L-2 -24M8 -26L9 -29',M,2.2)
  },k)
}
function tailFish(p,x,y,r,k,hue){
  p.group(x,y,r,()=>{
    p.shape('M3 2Q-6 -14 -21 -15L-16 -1L-23 14Q-7 17 3 2Z',hue,N,3.1)
    p.line('M-7 0L-15 -7M-8 4L-16 9',tint(hue,.5),2)
  },k)
}
function middle(p,id,mood) {
  const {shape:s,oval:o,line:l,group:g,star,rect}=p
  switch(id){
    case 20:
      l('M-14 -19Q-27 -29 -22 -37M12 -20Q6 -40 23 -35',N,3.5)
      o(-22,-37,5,5,G,N,2.5);o(23,-35,5,5,G,N,2.5)
      o(-20,-3,18,23,J,N,3.5,-.4)
      s('M-33 -19L-29 -23L-16 -3L-24 -6Z',H,null)
      g(5,2,.06,()=>{base(p,D);visage(p,mood,4,-2)},.88)
      s('M-15 -16Q-11 -32 13 -26L9 -21L20 -22L11 -14Z',H,N,2.7)
      break
    case 21:
      s('M-22 25L-41 17L-34 8L-46 -4L-36 -9L-45 -24L-26 -22L-28 -37L-10 -30L-8 -44L8 -35L20 -39L25 -23L41 -25L33 -7L41 5L24 18Z',G,N,3.6)
      s('M-37 -18L-21 -13L-21 -26L-6 -18L8 -30L11 -15L26 -20L18 5L-28 6Z','#ee873b',null)
      g(5,4,0,()=>{base(p,D);visage(p,mood,3,-2,'snout',G)},.93)
      leaf(p,4,-20,.45,.95)
      break
    case 22:
      ear(p,-30,2,.3,.95,Z,M);ear(p,30,-2,-.2,.88,Z,M)
      base(p,Z)
      s('M-16 -6Q-16 -20 5 -10Q21 -21 28 -5Q35 11 24 18Q6 30 -12 18Q-23 11 -16 -6Z',M,N,2.3)
      s('M-18 -23Q-3 -26 3 -39Q12 -38 10 -28L20 -31L18 -20Z','#b76659',N,2.7)
      visage(p,mood,5,-1,'snout')
      break
    case 23:
      spikes(p,15,0,-1,41,J,H)
      o(0,0,33,32,'#658747',N,3.2)
      s('M-27 -2Q-19 -15 5 -13Q26 -16 30 0Q27 17 3 24Q-19 21 -27 -2Z',D,N,3.2)
      s('M-19 -16L-9 -27L0 -20L6 -31L17 -19L22 -20L20 -13L-18 -12Z',H,null)
      s('M-4 -27Q-17 -35 -14 -46L-4 -44Q-6 -34 5 -29Z','#b67545',N,2.6)
      visage(p,mood,4,0,'grin',G)
      break
    case 24:
      for(let j=0;j<8;j++) g(0,-4,TAU*j/8,()=>o(0,-25,13,14,j%2?P:F,N,3.2))
      o(0,-2,28,28,'#763881',N,3.3)
      leaf(p,-18,21,-2.1,.92)
      leaf(p,15,24,1.62,.92)
      medical(p,2,-23,.92)
      visage(p,mood,3,-1,'pout',J)
      break
    case 25:
      o(0,-6,35,35,'#d2f8fe',T,3.1)
      l('M-29 -18Q-25 -32 -9 -35','#fff',4.8)
      s('M-24 -2L-13 -19L6 -25L26 -9L33 6L21 20L-7 24Z',T,N,3.2)
      s('M-18 -2L-10 -13L3 -20L22 -7L-2 -9Z',A,null)
      visage(p,mood,6,-2,'pout',P)
      break
    case 26:
      s('M-9 -1Q-26 -25 -48 -28Q-46 3 -32 13L-40 26Q-21 23 -13 17Q9 33 23 16Q42 15 47 -28Q30 -24 13 -8Z','#436da5',N,3.6)
      s('M-43 -21L-17 -3L-29 5L-36 -10Z',SKY,null)
      s('M42 -20L24 -7L29 4Z',SKY,null)
      o(3,0,29,23,D,N,3)
      s('M-14 9Q3 15 25 7Q22 23 2 23Q-17 22 -14 9Z',W,null)
      for(const x of [-17,-7,3])o(x,-13,2,2,A,null)
      visage(p,mood,5,-1,'grin',A)
      break
    case 27:
      for(let j=-2;j<=2;j++){
        g(0,5,j*.46,()=>o(0,-28,13,21,j%2?SKY:A,N,3))
      }
      o(0,0,31,28,V,N,3.4)
      gleam(p,-15,-17)
      s('M-38 8L-22 11L5 22L30 11L39 9Q30 35 -2 32Q-30 30 -38 8Z',T,N,3.2)
      l('M-25 17Q-9 28 9 25',A,2.8)
      shellLight(p,-17,21,.81)
      visage(p,mood,4,-1)
      break
    case 28:
      antlers(p,-21,-7,-.42,1.01);antlers(p,8,-13,.31,1.1,P)
      s('M-31 1Q-27 -21 -3 -24Q33 -28 34 3Q39 25 3 29Q-34 28 -31 1Z','#6050ac',N,3.6)
      s('M-27 -6L-28 -21L-11 -12L-6 -18L8 -13L25 -19L27 -8Z',R,N,2.7)
      floret(p,-21,-14,10,F)
      visage(p,mood,5,1,'pout',P)
      break
    case 29:
      s('M-12 -8Q-40 0 -41 23L-31 18Q-24 37 -10 30Q0 25 -9 16L-15 20Q-12 25 -17 24L-20 15L2 9Z',A,N,3)
      s('M-24 -6L-34 -21L-19 -21L-20 -37L-7 -30L5 -42L12 -28L24 -33L24 -13Z',M,N,3.3)
      g(5,-1,0,()=>{base(p,T);visage(p,mood,5,-2,'pout',G)},.93)
      s('M14 7L38 2L41 14L17 17Z',A,N,2.9)
      o(40,8,4,7,T,N,2.2)
      shellLight(p,-13,-19,.85)
      break
    case 30:
      for(let j=0;j<6;j++)g(0,-3,j*TAU/6,()=>{
        const d='M0 -20V-41M-10 -37L0 -29L10 -37'
        l(d,N,8);l(d,SKY,4)
      })
      o(0,-2,26,26,'#6358bb',N,3.4)
      star(-1,-17,8,W,SKY)
      visage(p,mood,2,-2,'grin',SKY)
      break
    case 31:
      s('M-22 -19L-6 -46L9 -19Z',C,N,3.1)
      l('M-13 -33L3 -24M-17 -27L-7 -22M-7 -37L-16 -24','#e59c57',2)
      ear(p,-24,-16,0,1.05,W,P);ear(p,20,-18,0,1.03,W,P)
      base(p,'#6557b9')
      s('M-29 -7Q-23 -36 -8 -29Q-1 -38 11 -30Q29 -29 30 -10Q19 -4 17 -15Q8 -10 2 -16Q-4 -11 -12 -12Q-24 -5 -29 -7Z',W,N,2.6)
      o(1,-32,7,7,R,N,2.3)
      l('M1 -36Q3 -46 10 -44',N,2.4)
      visorCookies(p)
      visage(p,mood,4,1,'snout')
      break
    case 32:
      ear(p,-21,-19,-.13,1.03,'#8561bf',W,true)
      ear(p,20,-18,.47,1.06,'#8561bf',W,true)
      s('M-26 -7Q-23 -28 6 -28Q29 -28 33 -6L37 4L25 7L32 15L3 24L-31 15L-25 7L-38 4Z','#865fc8',N,3.5)
      s('M-27 2Q-7 4 3 14Q23 2 32 3L26 14L5 22L-22 13Z',W,null)
      collar(p,R)
      l('M-27 -14Q-11 -24 28 -15',N,8.6)
      l('M-27 -14Q-11 -24 28 -15',R,4.6)
      visage(p,mood,5,-2,'snout')
      break
    case 33:
      crystal(p,-16,-10,-.43,.98)
      crystal(p,14,-12,.45,.93)
      crystal(p,-2,-18,.05,1.01,W)
      s('M-34 2L-23 -18L4 -24L26 -14L35 7L16 26L-12 30L-27 19Z','#7165ca',N,3.5)
      s('M-26 -2L-20 -14L2 -20L-8 -11ZM-24 12L-8 22L8 22L-8 27Z',SKY,null)
      star(-19,-12,5.2,W,null)
      visage(p,mood,4,1,'grin',SKY)
      break
    case 34:
      o(1,1,31,32,'#354079',N,3.8)
      s('M-20 0Q-17 -14 4 -6Q29 -17 28 8Q26 23 4 27Q-22 25 -20 0Z',W,null)
      s('M-25 -24L-28 -39Q-6 -47 16 -39L17 -24Q8 -30 -25 -24Z',W,N,3.1)
      medical(p,-4,-34,.85)
      visage(p,mood,4,-1,'bill',J)
      break
    case 35:
      for(let j=0;j<9;j++)g(0,0,TAU*j/9,()=>rect(-6,-38,12,17,2,G,N,2.8))
      o(0,0,31,31,'#d58048',N,3.8)
      o(0,0,26,26,D,N,2.8)
      for(let j=0;j<7;j++)g(0,0,TAU*j/7,()=>o(0,-27,2,2,G,null))
      visage(p,mood,1,-1,'mask',G)
      break
    case 36:
      o(0,-25,10,12,null,N,7);o(0,-25,10,12,null,G,3)
      g(0,0,-.2,()=>dial(p,0,0,31,C))
      rect(-27,-11,56,27,9,'#464888',N,3.1)
      s('M-6 -10L4 -32L11 -29L5 -11Z',R,N,2.4)
      visage(p,mood,1,-2,'mask',G)
      break
    case 37:
      rect(-34,-34,66,66,6,D,N,3.7)
      rect(-28,-30,63,58,6,STEEL,N,3.2)
      rect(-22,-24,51,46,5,B,N,2.3)
      for(const x of [-24,30])for(const y of [-24,22])o(x,y,2,2,W,null)
      for(const y of [-20,10])rect(-37,y,14,13,2,G,N,2.7)
      visage(p,mood,4,-5,'mask',G)
      dial(p,7,21,11,G)
      break
    case 38:
      for(const x of [-12,6]){o(x,-32,9,9,null,N,8);o(x,-32,9,9,null,G,3.5)}
      rect(-7,-35,9,15,3,G,N,2.4)
      base(p,'#714688')
      rect(-30,-24,59,12,5,'#e7a848',N,2.6)
      medical(p,4,-20,.94)
      visage(p,mood,4,0,'moustache',J)
      break
    case 39:
      o(-4,-4,34,34,D,N,3.5)
      o(-4,-4,28,28,null,G,4)
      for(let j=0;j<12;j++)g(-4,-4,j*TAU/12,()=>l('M0 -23V-19',W,2))
      s('M-5 -21L-9 -39L-5 -48L0 -39L-2 -21Z',G,N,2.3)
      visage(p,mood,1,-4,'mask',G)
      break
  }
}
function visorCookies(p) {
  p.line('M-20 -19L-15 -21',P,2.8)
  p.line('M-8 -23L-7 -20',G,2.7)
  p.line('M8 -24L12 -26',T,2.7)
  p.line('M20 -20L22 -17',R,2.5)
}

function lantern(p,x,y,r,k=1,hue=R) {
  p.group(x,y,r,()=>{
    p.rect(-6,-16,12,30,2,G,N,2.4)
    p.rect(-11,-12,22,23,8,hue,N,2.4)
    p.line('M-7 -8V7M6 -8V7',tint(hue,-.3),2)
    p.star(-1,-1,6,G,null)
    p.line('M0 14L-1 21',N,5)
    p.line('M0 14L-1 21',R,2.3)
  },k)
}
function lion(p,k=1) {
  p.group(0,-1,0,()=>{
    fluff(p,0,0,85,73,R)
    for(const side of [-1,1])p.group(22*side,-22,.24*side,()=>{
      p.oval(0,0,13,12,W,N,3.1)
      p.oval(0,1,7,7,G,N,2.3)
      p.oval(0,2,3.6,3.5,N,null)
    })
    p.oval(2,2,31,27,Z,N,3.3)
    p.shape('M-30 -8Q-28 -19 -12 -20L0 -16L10 -21Q29 -19 32 -10Q13 -14 2 -8Q-8 -13 -30 -8Z',G,N,2.7)
    p.oval(1,-22,9,9,R,N,2.6)
    p.star(1,-22,6.2,W,null)
    p.shape('M-26 8Q0 19 29 8L24 18L28 21L17 22L13 30L5 25L-4 30L-13 22L-20 23L-19 15Z',W,N,2.3)
  },k)
}
function seal(p,x,y,r,col=R) {
  p.group(x,y,-.1,()=>{
    spikes(p,11,0,0,13,col,col,true)
    p.oval(0,0,10,10,col,N,1.9)
    p.oval(0,0,6,6,null,G,1.7)
    p.star(0,0,4.7,W,null)
  },r/13)
}
function catMask(p,x,y,rot,k,color) {
  p.group(x,y,rot,()=>{
    ear(p,-20,-17,-.22,1.05,color,F,true)
    ear(p,19,-18,.52,1.05,color,F,true)
    p.shape('M-31 -6Q-22 -28 3 -27Q33 -26 34 -4L32 7L37 11L29 13L31 18L19 25L4 29L-21 22L-32 11L-27 6L-33 4Z',color,N,3.6)
    p.shape('M-26 6Q-17 8 -4 12L3 17L14 11L31 7Q25 22 3 27Q-18 22 -26 6Z',W,null)
  },k)
}
function late(p,id,mood){
  const {shape:s,oval:o,line:l,group:g,rect,star,bolt,envelope}=p
  switch(id){
    case 40:
      lion(p,.92)
      visage(p,mood,3,0,'snout',G)
      break
    case 41:
      antlers(p,-17,-10,-.47,1,G)
      antlers(p,16,-12,.46,.92,G)
      s('M-28 3L-43 -17L-24 -11L-29 -27L-5 -18L9 -30L23 -19L38 -22L33 0L38 10L26 22L9 31L-14 21L-25 24Z',R,N,3.4)
      s('M-29 -5L-18 -11L3 -8L26 -15L32 6L22 18L-16 13Z',Z,null)
      l('M-9 -14L-2 -21L7 -18L14 -24',G,3.4)
      visage(p,mood,4,-1,'moustache',G)
      break
    case 42:
      rect(-32,-30,64,62,13,Z,N,3.1)
      s('M-32 -20L-24 -2L-29 17L-19 26L-5 16L16 27L31 8L24 -17Z',R,null)
      l('M-28 -16L-13 20L3 -16L16 19L27 -17',G,3.7)
      o(0,-23,32,10,C,N,3.1)
      o(0,21,31,9,C,N,3.1)
      rect(-27,-11,54,28,8,'#644184',N,3)
      for(const x of [-17,-7,3,13])o(x,-18,1.9,1.9,N,null)
      visage(p,mood,2,-1,'mask')
      break
    case 43:
      s('M-31 -23L-12 -30L1 -22L20 -31L36 -18L30 5L36 13L14 31L0 24L-10 31L-30 18L-27 8Z','#d14454',N,3.9)
      for(const x of [-1,1])g(17*x,-14,.27*x,()=>{
        s('M-8 1Q-12 -9 2 -28Q0 -17 8 1Z',G,N,2.8)
      },x,1)
      s('M-26 -11L-8 -9L4 0L19 -11L29 -10L26 9L11 15L4 12L-15 16L-29 5Z',Z,null)
      s('M-19 10L-7 18L-14 23ZM27 8L22 22L14 17Z',W,N,2)
      visage(p,mood,3,-2,'grin',G)
      break
    case 44:
      g(5,1,.02,()=>{ base(p,D);collar(p,Z);visage(p,mood,3,0,'grin',G) },.88)
      s('M-23 -12Q-18 -37 6 -37Q23 -36 32 -19L38 -11Q6 -21 -23 -12Z',R,N,3)
      l('M-15 -20Q4 -27 25 -21',G,3.1)
      lantern(p,-24,-24,-.27,.9)
      break
    case 45:
      s('M-31 2Q-33 -12 2 -45Q8 -28 24 -18Q34 -10 33 2Q35 27 2 29Q-26 31 -31 2Z','#376db4',N,3.8)
      s('M-26 2Q-26 -9 1 -37Q3 -20 15 -17Q-7 -21 -17 0Z',SKY,null)
      s('M-20 11Q-5 29 27 8Q22 23 1 24Q-10 26 -20 11Z',A,null)
      gleam(p,-14,-16,-.88)
      visage(p,mood,4,0,'grin',SKY)
      break
    case 46:
      catMask(p,0,0,0,1,D)
      bolt(0,-22,12,G,N)
      l('M-24 4L-34 1M-23 8L-35 11M25 3L37 0M26 7L37 9',N,2.3)
      visage(p,mood,4,0,'snout',G)
      break
    case 47:
      s('M-36 -1Q-34 -11 -28 -13Q-29 -34 -17 -34Q-7 -36 0 -27Q8 -37 19 -33Q29 -31 29 -16Q38 -9 36 9Q33 28 0 26Q-36 29 -36 -1Z',T,N,3.7)
      s('M-29 3Q-26 -11 -23 -13Q-24 -27 -16 -28Q-2 -28 2 -16Q14 -35 21 -25L26 3Z',J,null)
      s('M-31 5Q-11 7 5 11L32 5Q27 23 3 23Q-24 23 -31 5Z',H,null)
      visage(p,mood,3,-6,'grin',G)
      o(-24,4,4.5,2.4,P,null);o(28,3,4,2.2,P,null)
      break
    case 48:
      l('M-16 -33Q-21 -46 -8 -46Q1 -46 1 -35V-12',N,9)
      l('M-16 -33Q-21 -46 -8 -46Q1 -46 1 -35V-12',G,4.1)
      base(p,'#533c99')
      s('M-42 -15L-27 -4L-12 -8L1 -2L18 -9L26 -5L43 -16Q38 14 23 21L0 31L-26 18Z',T,N,3.5)
      s('M-37 -9L-25 2L0 27L-22 16ZM1 27L23 2L35 -5L21 17Z',A,null)
      g(0,-5,0,()=>visage(p,mood,3,0,'mask'),.97)
      break
    case 49:
      fluff(p,-2,-2,85,61,W)
      o(1,2,30,23,'#655fae',N,3.1)
      s('M-29 -9Q-34 -23 -16 -20Q-8 -40 9 -27Q26 -32 29 -13Q13 -7 6 -13Q-9 -5 -15 -12Z',SKY,N,2.8)
      visage(p,mood,5,1,'pout',SKY)
      break
    case 50:
      s('M-25 -25L-9 -25L1 -39L9 -23L25 -28L25 -11L41 -4L29 6L29 23L11 20L0 33L-11 20L-30 23L-26 8L-40 -2L-24 -9Z','#8d6ccb',N,3.4)
      o(0,-2,24,24,D,N,2.2)
      star(-10,-25,7,W,null);star(19,-18,5,G,null)
      visage(p,mood,2,-1,'grin',P)
      break
    case 51:
      s('M12 -38Q-15 -17 -3 7Q11 26 36 5Q27 38 -10 28Q-40 22 -39 -9Q-38 -40 12 -38Z',G,N,3.4)
      o(5,1,30,27,D,N,3.3)
      l('M-4 -16Q-13 -38 -33 -28M14 -14Q32 -40 35 -28',N,3.4)
      o(-33,-28,4,4,A,N,2.1);o(35,-28,4,4,A,N,2.1)
      s('M-20 -7Q-2 -31 30 -7Q10 -14 -20 -7Z',L,null)
      visage(p,mood,5,0,'mask',G)
      break
    case 52:
      s('M-17 14Q-26 -2 -38 -3L-33 -9L-44 -26L-24 -21L-25 -38L-2 -25L13 -17L19 4Z',R,N,3.1)
      g(6,3,.1,()=>{base(p,'#a6448c');gleam(p);visage(p,mood,3,-2,'grin',G)},.89)
      star(5,-21,9,G,N,1.9)
      break
    case 53:
      base(p,D)
      s('M-37 -14L-31 -19L-19 -20L-3 -44L27 -33L14 -30L23 -21L36 -15Z',V,N,3.3)
      l('M-21 -20H22',G,3.3)
      star(-2,-32,6,W,null)
      visage(p,mood,5,-1,'moustache',G)
      o(17,-1,12,12,'#507cb8',N,3)
      o(17,-1,9,9,T,G,2)
      star(19,-3,6.4,W,null)
      break
    case 54:
      s('M-37 -2L-31 -29L-18 -27L-4 -44L16 -35L21 -25L32 -25L39 -3L31 13L33 26L15 31L-19 29L-35 19Z',B,N,3.8)
      s('M-30 -7L-27 -24L-14 -19L-4 -37L14 -31L3 -16L24 -22L30 -13L15 -10Z','#715797',null)
      l('M-28 -24L-16 -19L-22 -12M9 -30L4 -19L10 -15M-24 9L-17 23L4 26L13 18L23 22L29 13',F,3.3)
      visage(p,mood,4,-1,'mask',G)
      break
    case 55:
      s('M-33 -9L1 -38L35 -9V25H-33Z',W,N,3.8)
      s('M-30 -6L1 -32L32 -6L0 8Z',M,null)
      g(2,-1,-.09,()=>{base(p,D);visage(p,mood,2,-1)},.81)
      s('M-34 -3L-9 11L-1 9L9 12L35 -3L33 26H-33Z',W,N,3.2)
      l('M-29 22L-11 12M12 13L30 23','#db9948',2.6)
      seal(p,0,16,8.7)
      break
    case 56:
      spikes(p,12,0,-2,40,'#cb344d',R,true)
      o(0,-2,31,30,'#762c6a',G,3.2)
      o(0,-2,28,27,D,N,2.5)
      crown(p,0,-16,-.1,1.1)
      visage(p,mood,2,-1,'mask',G)
      break
    case 57:
      s('M0 -44L12 -21L36 -29L28 -6L43 9L19 12L15 32L0 20L-18 31L-21 12L-43 5L-24 -7L-31 -27L-11 -22Z',G,N,3.4)
      o(0,-3,26,25,'#834295',N,2.7)
      star(-1,-22,8,W,null)
      visage(p,mood,3,-2,'grin',G)
      break
    case 58:
      envelope(-21,-25,38,-.54)
      envelope(10,-28,34,.32)
      base(p,'#5b518e')
      s('M-30 -13Q-25 -29 3 -30Q23 -31 34 -15L42 -11L-20 -9Z',T,N,3.1)
      l('M-25 -16L33 -16',A,2.8)
      medical(p,1,-21,.9)
      visage(p,mood,4,0,'moustache',J)
      break
    case 59:
      base(p,'#593676')
      collar(p,R)
      s('M-40 -18L-30 -20L-29 -36L-18 -43L1 -39L15 -42L25 -35L27 -19L40 -15L34 -11L-35 -11Z',B,N,3.7)
      s('M-27 -23L23 -23L25 -17L-27 -17Z',R,null)
      seal(p,0,-22,8)
      visage(p,mood,4,-1,'moustache',G)
      o(16,-1,11,11,null,G,2.2)
      l('M26 5Q35 14 22 22',G,1.8)
      break
  }
}
// Bosses keep their theme in silhouette: sailcloth & suckers, frost plumage,
// eclipsed moon, melting sap, coral scales, snow wool, brass and lantern silk.
function regalia(p,id,mood,angry) {
  const {shape:s,oval:o,line:l,group:g,rect,star}=p
  const flash=angry?R:G
  switch(id){
    case 0: duke(p,mood,angry);break
    case 1:
      s('M-22 -15L-45 -26L-39 -17L-48 -15Q-38 -4 -19 -8Z',R,N,2.7)
      s('M-32 5C-43 -15 -30 -41 -5 -42Q29 -46 34 -20Q40 -1 31 15L24 25Q3 36 -18 26L-34 17Z','#9444a8',N,3.7)
      s('M-34 -9Q-33 10 -16 14L10 23L25 18Q17 31 -4 28Q-35 26 -34 -9Z',D,null)
      s('M-35 -17Q-9 -27 35 -20L36 -9Q-7 -15 -34 -6Z',angry?R:Z,N,2.7)
      l('M-30 -12Q-10 -18 31 -14',F,2)
      for(const [x,y,k] of [[-16,-31,4],[-7,-35,2.4],[19,-28,3],[-25,3,2.4]])o(x,y,k,k,P,null)
      gleam(p,-19,-29)
      g(2,-16,-.09,()=>{o(0,0,9,9,N,G,2.1);star(0,0,7,W,null)})
      g(1,2,0,()=>visage(p,mood,4,0,'pout',G),1.15)
      break
    case 2:
      s('M-3 -22Q-27 -42 -39 -39L-35 -11L-39 4L-27 9L-32 16L-4 33L22 28L34 12L43 8L35 1L39 -33L12 -24Z',W,N,3.6)
      s('M-36 -33L-31 -9L-15 -16L-7 -21ZM13 -20L31 -10L34 -28Z',SKY,null)
      s('M-33 -7Q-11 -19 4 -8Q18 -19 34 -8L29 8L17 13L13 23L2 19L-8 25L-16 14L-26 11Z','#5440a1',N,2.7)
      crystal(p,-12,-20,-.45,.8)
      crystal(p,14,-19,.54,.93)
      crystal(p,2,-19,.08,1.17,W)
      s('M-25 -19L-4 -22L2 -16L21 -22L30 -17L5 -10Z',flash,N,2.7)
      shellLight(p,2,-20,1.03)
      g(1,0,0,()=>visage(p,mood,4,0,'bill',SKY),1.12)
      for(let j=0;j<5;j++)shellLight(p,-18+j*10,21+sin(j*.8)*5,.55)
      break
    case 3:
      o(-6,-8,42,42,G,N,3.2)
      o(1,-7,36,38,'#442565',N,2.8)
      s('M-28 -6Q-36 -16 -39 -35Q-28 -27 -10 -25L-1 -38L10 -21L37 -36L29 -6L36 13L22 14L24 22L5 30L-17 23L-22 16L-34 12Z',B,N,3.2)
      s('M-31 -26L-20 -17L-29 -15ZM18 -16L31 -28L26 -12Z',P,null)
      s('M-15 -11L-24 -3L-12 11L2 15L12 10L28 14L32 -9L17 -13L4 -6Z','#673a9e',null)
      s('M-1 -32Q-7 -20 14 -19Q4 -11 -4 -17Q-10 -26 -1 -32Z',flash,null)
      g(1,1,0,()=>visage(p,mood,2,0,'grin',P),1.17)
      s('M-17 13L-8 16L-13 24ZM14 15L22 11L20 21Z',W,N,1.8)
      seal(p,3,26,8,R)
      break
    case 4:
      s('M-36 12Q-23 -1 -25 -23Q-24 -40 4 -36Q32 -35 31 -6Q38 5 38 18Q31 30 20 23Q14 36 0 27Q-15 34 -20 24Q-38 33 -36 12Z','#883f83',N,3.8)
      s('M-34 14Q-20 21 -12 13Q-4 10 2 20Q19 14 23 18L35 9Q39 29 19 22Q15 32 4 25Q-9 33 -20 22Q-36 30 -34 14Z',M,N,2.2)
      s('M-29 -17Q-24 -40 1 -37Q30 -39 34 -14L34 0Q31 7 27 -4L23 -14L14 -10L6 -13Q-1 -5 -7 -13L-16 -10L-21 1Q-31 5 -29 -17Z',G,N,3.1)
      s('M-21 -22Q-3 -40 20 -24L9 -23L-4 -26Z',W,null)
      leaf(p,-5,-31,-1.02,1.08);leaf(p,-4,-34,.66,1.02,H)
      o(4,-34,9,8,angry?R:F,N,2.4)
      o(1,-37,3,2,W,null)
      visage(p,mood,4,1,'grin',G)
      break
    case 5:
      s('M-38 13Q-50 -19 -27 -31Q-12 -49 15 -37Q40 -33 37 -11L42 9L32 10L38 18L23 23L18 31Q-1 27 -8 31L-19 25Q-42 32 -38 13Z',T,N,3.5)
      s('M-35 8L-44 -10L-31 -9L-33 -23L-17 -17L-19 7Z',A,N,2.9)
      s('M-26 -9Q-12 -9 -3 -20Q7 -9 29 -13Q37 0 28 15Q6 32 -10 19Q-29 12 -26 -9Z','#71409b',N,2.8)
      s('M-29 -4Q-29 -21 -15 -24Q12 -38 29 -26Q43 -13 27 -8Q22 -7 21 -15Q9 -8 0 -18Q-10 -7 -29 -4Z',A,N,2.5)
      antlers(p,-8,-23,-.3,.89,F)
      antlers(p,9,-25,.3,.85,P)
      shellLight(p,1,-26,1.08)
      shellLight(p,-31,3,.84)
      visage(p,mood,4,0,'pout',A)
      for(let j=0;j<5;j++)shellLight(p,-16+j*9,20+sin(j*.8)*5,.5)
      l('M-32 -14L-40 -18M-35 -7L-44 -10',N,2.1)
      break
    case 6:
      for(const side of [-1,1]) g(30*side,-5,.1*side,()=>{
        o(0,0,15,21,'#7883cc',N,3.4)
        o(2,0,9,13,'#d787b7',N,2.2)
      })
      s('M-30 -13Q-22 -37 4 -36Q31 -33 32 -10L27 6L29 19L15 23L8 31L0 26L-16 32L-23 18L-31 15Z','#5a4aa0',N,3.7)
      fluff(p,1,-24,65,41,'#a8c6ec')
      s('M-31 -9Q-29 -37 -14 -36Q-6 -49 11 -41Q24 -44 28 -30L34 -22L32 -12L16 -17L14 -8L-2 -17L-11 -8L-15 -13Z',W,N,3)
      l('M-16 -29L-7 -32M8 -35L13 -31M20 -24L25 -21',SKY,2.7)
      collar(p,angry?G:R)
      for(const side of [-1,1])g(13*side+4,7,0,()=>{
        s('M-4 5Q9 1 17 -9Q25 11 1 17Q-8 17 -4 5Z',W,N,2.8)
      },side,1)
      eye(p,-7,0,1,mood,G)
      eye(p,18,0,-1,mood,G)
      break
    case 7:
      rect(-28,-31,58,60,5,'#884667',N,3.5)
      s('M-34 -22L-35 -32Q-14 -48 0 -49Q19 -46 34 -34L33 -23Z','#d28348',N,3.3)
      s('M-23 -29L2 -43L23 -30Z',B,N,2)
      star(1,-34,8,G,null)
      for(const x of [-26,26])rect(x-4,-23,9,46,2,G,N,2.2)
      rect(-34,18,69,12,3,'#e8a74b',N,3.2)
      l('M-24 24H26',Z,2)
      dial(p,0,-5,28,'#ffedb0')
      o(2,-4,19,18,D,null)
      l('M1 -6L-11 -17M3 -8L12 -19',G,2.9)
      visage(p,mood,1,-6,'moustache',G)
      break
    case 8:
      s('M-24 17L-44 6L-34 -1L-45 -11L-31 -12L-37 -32L-14 -21L-9 -42L6 -29L28 -41L28 -25L42 -25L35 -8L42 1L29 10L30 20L13 23L6 34L-8 22Z',J,N,3.5)
      antlers(p,-19,-21,-.33,1.06,G)
      antlers(p,18,-23,.44,1.01,G)
      s('M-26 5Q-34 -6 -27 -21L-11 -16L2 -26L19 -17L35 -21L30 -1L35 14L18 25L5 27L-12 18L-24 22Z',R,N,3.1)
      s('M-28 -14L-19 -6L-11 -12L1 -2L13 -12L28 -7L27 10L1 15L-23 7Z',Z,null)
      s('M-28 -8L-36 -18L-23 -13L-16 -16L-3 -7L-9 -2ZM12 -7L25 -17L36 -16L32 -10L17 -2Z',G,N,2.5)
      g(1,1,0,()=>visage(p,mood,3,-1,'moustache',G),1.12)
      seal(p,2,-19,8.2,G)
      break
    case 9:
      fluff(p,0,-6,86,69,'#46468b')
      s('M-30 -13L-18 -35L-10 -27L-3 -45L10 -31L30 -34L25 -20L38 -14L29 -2L15 3L-16 2L-32 -6Z',SKY,N,3.2)
      s('M-31 6Q-34 -20 -14 -15Q1 -27 14 -16Q33 -21 31 1L36 14L22 12L24 22L8 19L0 26L-14 19L-24 22L-20 11Z',D,N,2.8)
      s('M-18 12L-11 19L-18 26L-7 26L-13 33L-22 28L-26 19Z',A,N,2)
      spiralHorn(p,-28,-13,-.3,1,angry?R:A,.81)
      spiralHorn(p,29,-16,.31,-1,angry?R:A,.71)
      p.bolt(-1,-27,13,G,N)
      visage(p,mood,4,-1,'snout',SKY)
      for(let i=0;i<3;i++)p.line('M'+(i*7-6)+' 23l-2 6',SKY,2.3)
      break
    case 10:
      spikes(p,8,0,-9,46,G,F)
      o(0,-5,34,34,'#ae4ca5',N,3.5)
      o(0,-5,28,27,'#453476',N,2.7)
      s('M-27 -13Q-11 -11 0 -28Q11 -11 27 -13L17 -7L0 1L-18 -7Z',P,N,2)
      for(const j of [-1,1])g(9*j,-20,.27*j,()=>{
        l('M0 0Q-7 -15 7 -23',N,3.2)
        star(7,-23,6,W,N,1.8)
      },j,1)
      star(0,-20,10,W,N,2.1)
      visage(p,mood,1,-1,'grin',G)
      s('M-18 14L0 20L21 14L1 31Z',R,N,2.7)
      star(1,23,6,G,null)
      break
    case 11:
      s('M-32 -22Q-28 -40 -4 -36Q23 -41 30 -18L35 10L22 14L29 31L5 24L-10 32L-20 25L-37 31L-29 11Z',B,N,3.2)
      rect(-16,-54,31,22,9,'#515383',N,3.7)
      s('M-13 -42L-6 -44L-6 -29H-14ZM9 -45L5 -42V-30H14Z',STEEL,null)
      l('M-7 -48H7',W,2.6)
      rect(-35,-34,70,17,3,'#684577',N,3.4)
      rect(-38,-24,76,10,2,angry?R:G,N,2.9)
      s('M-32 -9L-11 -11L1 -5L14 -12L31 -6L24 14L6 27L-22 15Z',W,N,3.4)
      s('M-29 -6L-3 4L29 -8L23 8L4 17L-21 9Z',B,null)
      if (mood===2)l('M-19 -3L-4 8M-19 8L-4 -3M10 -3L22 7M10 7L22 -3',W,2.8)
      else {
        s('M-22 -3L-4 2L-9 6L-18 5ZM7 2L25 -4L21 5L12 6Z',mood===1?B:angry?G:R,null)
        l('M4 16V21M-2 14V19M10 14V19',N,1.8)
      }
      seal(p,-1,-27,8.7)
      break
    case 12:
      ear(p,-26,-17,-.35,.99,D,C)
      ear(p,25,-16,.35,.95,D,C)
      s('M-29 -13Q-12 -33 18 -23Q38 -19 33 3L38 11L31 11L34 17L13 23L-4 29L-25 20L-36 17L-31 9L-39 7Z','#795790',N,3.6)
      s('M-32 -4L-11 -13L2 -6L14 -10L27 -8L34 4L22 10L4 9L-13 11L-25 3Z',B,null)
      s('M-23 9L-8 7L3 13L17 6L30 8L23 17L2 24L-18 17Z',W,null)
      collar(p,'#cf4340')
      g(0,-16,-.1,()=>{
        s('M-19 1L-24 -31Q3 -40 22 -32L17 0Z','#413562',N,3.6)
        s('M-19 -14L18 -14L16 -6L-18 -5Z',R,null)
        rect(-34,-6,68,10,4,D,N,3.1)
        rect(-5,-15,11,10,2,G,N,2.3)
        l('M-17 -28H-11',L,3)
      })
      visage(p,mood,4,-1,'moustache',G)
      o(15,-1,12.5,12.5,null,N,4.4);o(15,-1,12.5,12.5,null,G,2.4)
      l('M25 7Q31 16 29 22',G,1.8)
      break
    case 13:
      for(let i=0;i<10;i++)g(0,-5,i*TAU/10,()=>{
        s('M-5 -13Q-21 -27 0 -42Q20 -23 5 -10Z',i%2?'#cb427a':P,N,2.8)
        l('M-3 -25L0 -35',W,1.7)
      })
      s('M-31 -4Q-26 -27 -1 -23Q33 -24 32 -1L29 15L6 27L-19 20Z','#703786',N,2.9)
      s('M-31 -9Q-24 -17 -13 -15L-2 -24L8 -16L22 -18L27 -9L4 -4L-4 -11Z',J,N,2.2)
      for (const j of [-1,1])leaf(p,3*j,22,1.87*j,1.13,H)
      floret(p,-3,-25,11,W,flash)
      visage(p,mood,3,-1,'grin',J)
      s('M-9 11L-4 13L-8 21ZM10 11L17 9L15 20Z',W,N,1.8)
      break
    case 14:
      o(0,-18,19,19,N,G,3.1)
      o(0,-18,12,12,V,N,2.4)
      star(0,-19,10,flash,null)
      for (const side of [-1,1])g(19*side,side===1?3:-1,side*.15,()=>{
        o(0,-31,7,9,null,N,8);o(0,-31,7,9,null,G,4)
        s('M-30 20L-27 1Q-27 -30 0 -28Q30 -29 27 4L31 21Z',side===1?'#7654b2':D,N,3.9)
        o(3,23,9,9,G,N,3.4)
        rect(-33,13,66,12,3,G,N,3.6)
        l('M-18 -10Q-7 -24 6 -21',L,4)
        eye(p,1,-2,side===1?-1:1,mood,side===1?R:A)
        star(1,-18,6,W,null)
      },.74)
      break
    case 15:
      s('M-34 14L-43 -7L-33 -9L-44 -23L-28 -21L-28 -39L-9 -28L-2 -49L8 -30L27 -42L23 -26L43 -29L36 -9L44 1L32 17L22 21L11 29L-5 27L-22 30Z',angry?R:'#39998d',N,3.2)
      s('M-29 -22L-17 -14L-2 -29L14 -17L28 -26L33 -4L30 11L35 18L8 30L-24 19L-35 -2Z',angry?B:W,N,3.4)
      for(const j of [-1,1])g(17*j,-14,j*.21,()=>{
        s('M-8 2Q-1 -9 -3 -26Q9 -13 7 -2Z',G,N,2.8)
        s('M-4 21L1 34L7 19Z',angry?W:G,N,2.2)
        l('M6 12L12 8M5 18L14 15',angry?G:R,2.6)
      },j,1)
      s('M-21 -8L-5 -15L4 -6L13 -15L27 -8L23 1L6 11L-2 5L-16 10Z',angry?'#af3a6f':R,null)
      visage(p,mood,3,-2,'mask',angry?G:R)
      crown(p,0,-20,-.12,.92)
      break
    case 16:
      o(0,-5,39,39,'#7c62ce',N,3.8)
      o(0,-5,35,35,A,N,2.4)
      o(0,-5,31,31,B,N,2.3)
      s('M-25 -20Q-11 -37 14 -32Q-6 -27 -19 -9Z',V,null)
      star(-8,-23,5,W,null);star(14,-17,3,SKY,null)
      for(const j of [-1,1])g(35*j,-8,-j*.19,()=>{
        rect(-5,-10,12,21,4,L,N,2.5)
        rect(-2,-7,7,14,2,flash,N,1.9)
      })
      l('M14 -41L20 -53',N,4)
      o(21,-53,5.3,5.3,R,N,2)
      visage(p,mood,3,-6,'mask',A)
      break
    case 17:
      catMask(p,1,-1,-.06,1.13,W)
      for(const j of [-1,1])g(15*j,-4,0,()=>{
        s('M-15 6L-6 -13L6 -18L15 -6L21 -8L15 5L20 4L9 10L1 9L-3 14Z',angry?'#a6316f':R,N,2.1)
        l('M8 14L16 11M7 18L13 16',R,2.3)
      },j,1)
      collar(p,D)
      s('M1 -39L7 -25L19 -25L9 -19L14 -10L2 -15L-10 -11L-6 -21L-18 -25L-6 -25Z',G,N,2.5)
      star(1,-23,8,R,null)
      visage(p,mood,3,-1,'snout',G)
      seal(p,-6,23,9.4)
      break
  }
}
function wing(p,hue,light) {
  const {shape:s,line:l}=p
  s('M0 -7Q-14 -3 -29 -18Q-33 -9 -26 -2L-34 -5Q-32 7 -20 10L-27 12Q-11 21 3 7Z',hue,N,3.2)
  s('M-26 -12L-16 -1L-24 -3Q-21 2 -11 7L-19 8Q-10 15 -5 10L-12 -3Z',light,null)
  l('M-20 3L-13 6',N,1.9)
}
function claw(p) {
  const {shape:s,line:l}=p
  s('M-8 6Q-19 -12 -5 -21L0 -10L8 -23Q23 -14 12 2Q4 10 -8 6Z',R,N,3.1)
  s('M-10 -2L-5 -15L0 -5L10 -16Q8 1 -10 -2Z',F,null)
  l('M-8 -8L-7 -12',W,2.3)
}
function batWing(p,hue) {
  p.shape('M3 9Q-13 -7 -32 6Q-27 -5 -41 -8Q-25 -10 -26 -25Q-5 -19 3 -5Z',hue,N,3)
  p.shape('M-30 -7L-19 -9L-21 -18L-9 -8L-22 -3Z',P,null)
  p.line('M0 3L-19 -9',N,2.7)
}
function tentacle(p,col=V) {
  p.shape('M6 7Q-11 17 -23 5Q-40 -14 -20 -21Q-9 -25 -10 -14Q-11 -8 -17 -12Q-24 -11 -16 -6Q-10 -3 3 -7Z',col,N,3.1)
  p.shape('M-2 7Q-22 12 -23 -6Q-20 2 -2 1Z',P,null)
  p.oval(-17,1,2.1,2.1,W,null)
  p.oval(-9,4,2.3,2.3,W,null)
}
function plume(p) {
  p.shape('M4 5Q-6 10 -26 3Q-26 -2 -35 1Q-41 -13 -30 -25Q-26 -13 -20 -18Q-12 -8 -8 -9L0 -5Z',W,N,3.1)
  p.shape('M-33 -17Q-34 -8 -20 -7L-24 -3L-13 0L-20 3L-26 0L-30 -2L-33 -7Z',R,null)
  p.line('M-14 -5Q-11 1 -3 1',G,2)
}
function bud(p,col=J) {
  p.shape('M5 -5Q-12 -19 -31 -17Q-30 -6 -23 -4L-31 -2Q-17 17 3 6Z',col,N,3)
  p.line('M-25 -10L-4 3',H,2.6)
}
function comet(p,hue=R) {
  p.shape('M1 -9Q-14 -6 -34 -24L-31 -13L-44 -17Q-36 0 -26 -1L-31 5L-18 4L-22 11Q-6 15 4 4Z',hue,N,3.2)
  p.shape('M-29 -10L-22 -2L-15 -4L-18 1L-9 0L-10 4L-2 1Z',G,null)
}
function fin(p,hue=A) {
  p.shape('M2 -6L-11 -8L-26 -22Q-30 -14 -22 -2L-30 -2Q-22 9 -12 8L-16 15Q-4 11 2 5Z',hue,N,3)
  p.line('M-19 -9L-9 0M-20 2L-12 4',W,2.1)
}
function triangleFan(p,col=R) {
  p.shape('M2 5L-28 -1L-33 -13L-24 -23L-8 -28L1 -19Z',col,N,3)
  p.line('M-3 1L-27 -11M-3 1L-18 -18M-3 1L-8 -21',G,2.5)
  p.oval(-2,1,3.6,3.6,G,N,1.8)
}
function boltArm(p) {
  p.shape('M1 5L-19 11L-15 0L-36 4L-16 -11L-21 -17L4 -7Z',G,N,3.1)
  p.line('M-22 -2L-13 -5',W,1.9)
}
function ring(p,col=G) {
  const c=p.c
  c.beginPath();c.ellipse(0,0,50,13,0,0,Math.PI)
  c.lineWidth=6;c.strokeStyle=N;c.stroke()
  c.lineWidth=3;c.strokeStyle=col;c.stroke()
}
function rotor(p,x,y,t,size,col=G) {
  p.group(x,y,t,()=>{
    for(let j=0;j<4;j++)p.group(0,0,j*TAU/4,()=>{
      p.shape('M0 0L-8 -10L-2 -17L3 -15L5 -7Z',j%2?W:col,N,1.9)
    })
    p.oval(0,0,3.9,3.9,R,N,1.9)
  },size)
}
function mallet(p,x,y,r,col) {
  p.group(x,y,r,()=>{
    p.line('M0 0V-23',N,6)
    p.line('M0 0V-23',G,3.1)
    p.oval(0,-24,6.1,6.1,col,N,2.5)
    p.oval(0,0,7.3,6.2,D,N,2.4)
  })
}
function bossRear(p,id,a,t,w) {
  const {group:g,oval:o,shape:s,line:l,rect}=p
  const f=sin(t*6),charge=w*.9+clamp(a.tilt*2)*.3-a.reach*.5
  switch(id){
    case 0:
      g(-20,13,f*.15+w*.65+a.tail*.65,()=>wing(p,D,L),1.08)
      g(18,9,f*.15-w*.9+a.reach*.58,()=>wing(p,D,L),-.91,.91)
      break
    case 1:
      for(const side of [-1,1])g(21*side,11,-side*(.65+charge*.6+sin(t*4+side)*.28),()=>tentacle(p,D),-side*1.08,1.08)
      break
    case 2:
      g(20,11,-.45-charge-f*.27,()=>wing(p,SKY,W),-1,1)
      break
    case 3:
      for(const side of [-1,1])g(20*side,5,-side*(.35+charge*.7+f*.23),()=>batWing(p,V),-side,1)
      break
    case 4:
      o(31+10*a.reach,11+a.back*7,11,12,G,N,3.4)
      break
    case 5:
      g(24,7,-.3-f*.35-charge*.7,()=>fin(p,SKY),-.83,.83)
      break
    case 6:
      g(-23,13,f*.24+a.tail,()=>l('M0 0Q-23 6 -28 -10',N,5.5))
      break
    case 7:
      g(26,2,-charge-f*.24,()=>{l('M0 0L15 7',N,9);dial(p,15,7,11,G)})
      break
    case 8:
      g(-27,7,a.tail+f*.29,()=>comet(p,R),.9)
      break
    case 9:
      g(-28,0,f*.26+charge,()=>boltArm(p))
      g(24,3,-f*.22-charge,()=>boltArm(p),-.9,.9)
      break
    case 10:
      for(const side of [-1,1])g(18*side,0,-side*(charge*.45+f*.28),()=>{
        s('M0 6Q-6 -21 -32 -32Q-44 -19 -31 -5Q-47 4 -31 16L-21 16Q-9 10 0 6Z',P,N,3)
        p.star(-27,-14,7,W,N)
        o(-29,5,4,4,G,N,1.8)
      },-side,1)
      break
    case 11:
      g(27,11,-charge-.14,()=>{
        rect(-3,-10,18,24,5,B,N,2.8)
        seal(p,12,0,9,R)
      })
      break
    case 12:
      g(-29,10,f*.17+a.tail,()=>{
        s('M4 -13Q-30 -9 -26 15Q-25 25 0 22L18 16L14 -10L7 -13L11 -23L-2 -20L-9 -22Z','#d6853c',N,3.2)
        l('M-8 -10L6 -14',G,4)
        p.envelope(-13,6,18,-.37)
      })
      break
    case 13:
      g(23,8,-charge-f*.31,()=>bud(p),-1,1)
      g(-19,4,charge+f*.27,()=>bud(p))
      break
    case 14:
      g(0,14,f*.24,()=>{
        l('M-20 -18L-9 12L8 12L20 -18',N,6)
        l('M-20 -18L-9 12L8 12L20 -18',G,2.8)
      })
      break
    case 15:
      g(27,12,.35-charge,()=>triangleFan(p,F),-.75,.75)
      break
    case 16:
      g(0,2,Math.PI-.31+f*.09,()=>ring(p,A),1.1)
      break
    case 17:
      for(let j=0;j<5;j++){
        const r=(j-2)*.44+sin(t*5+j*.7)*.13+a.tail*.3
        g(-25+abs(j-2)*5,6+(2-j)*3.5,r+.21+w*.45,()=>plume(p),1.06-abs(j-2)*.06)
      }
      break
  }
}
function bossFront(p,id,a,t,w) {
  const {group:g,oval:o,shape:s,line:l,rect,star,envelope}=p
  const f=sin(t*6),strike=a.reach,charge=w+clamp(a.tilt*2)*.5
  switch (id) {
    case 0:
      g(-17,15,f*.15+w*1.14+clamp(a.tilt*2)*.74-strike*.82-a.arm*.19,()=>wing(p,V,A),1.18)
      break
    case 1:
      g(-15,21,.1+f*.29-.62*strike,()=>tentacle(p,'#994cae'),.97)
      g(18,21,.06-f*.25+.51*strike,()=>tentacle(p,'#994cae'),-.89,.89)
      break
    case 2:
      g(-19,9,.24+charge*.8+f*.22-strike*.8,()=>wing(p,W,SKY),1.18)
      break
    case 3:
      g(-22,15,f*.18+charge*.4-strike*.42,()=>{
        s('M5 12L-11 4L-24 13L-17 -10L1 -4Z',D,N,2.7)
        star(-10,0,5,P,null)
      })
      break
    case 4:
      g(-22+strike*12,14+f*2,charge*.42-strike*.5,()=>{
        s('M-4 -7Q-20 -14 -20 -3L-17 9Q-10 12 -10 4L-5 14Q4 18 7 7Q9 -5 -4 -7Z',G,N,3)
        o(-13,-4,4,2.2,W,null)
      })
      break
    case 5:
      g(-22,10,.05+f*.29+charge*.75-strike*.67,()=>fin(p,A),.93)
      g(36,11-sin(t*4)*3-w*11,charge*.25,()=>{
        l('M-3 0L0 -15L8 -12',N,6)
        l('M-3 0L0 -15L8 -12',G,3)
        o(-7,0,5.3,3.7,G,N,2.1)
      })
      break
    case 6:
      g(5,6,-.1+f*.16+charge*.61-strike*1.1,()=>{
        s('M-6 -2Q-8 23 6 24Q19 27 23 16L14 12Q9 18 7 13L7 -2Q0 -6 -6 -2Z','#8374cd',N,2.9)
        l('M-4 3L3 4M-3 9L4 10M-1 15L5 15',D,2)
        o(19,14,5,2.2,P,N,1.7,.38)
      })
      break
    case 7:
      g(-24,-6,.3+f*.39+charge*.18,()=>{
        l('M0 0L0 21',N,7);l('M0 0L0 21',G,3.8)
        dial(p,0,23,11,G)
      })
      break
    case 8:
      g(-30,10,.1+f*.2+charge*.31,()=>lantern(p,-3,-1,.1,1.01))
      l('M-19 9Q-35 -1 -41 -15',G,2)
      break
    case 9:
      g(-31,15,f*.06+charge*.32,()=>{
        fluff(p,0,0,31,25,'#a3d9fb')
        p.bolt(0,5,10,G,N)
      })
      break
    case 10:
      g(29,4,0,()=>star(11*cos(t*4),13*sin(t*4),8+w*3,G,N,2.1))
      break
    case 11:
      g(-28+strike*11,16-charge*11,.2+a.tilt*.8,()=>{
        rect(-7,-18,14,16,5,D,N,2.5)
        rect(-14,-5,28,13,3,G,N,2.8)
        rect(-12,4,24,7,2,R,N,2.1)
      })
      break
    case 12:
      g(37+strike*5,18,-.2+charge*.5-strike*.62,()=>{
        const d='M0 18L0 -15Q0 -26 8 -21L8 -14'
        l(d,N,7.3);l(d,G,3.6)
        o(-1,-4,6,6,W,N,2.2)
      })
      break
    case 13:
      g(-22,13,f*.3+charge*.65,()=>{
        l('M0 0Q-22 8 -24 -11',N,7)
        l('M0 0Q-22 8 -24 -11',J,3.6)
        floret(p,-23,-12,11,P)
      })
      break
    case 14:
      mallet(p,-33,20,-.43+f*.31-charge*.22+strike*.73,R)
      mallet(p,33,19,.43-f*.31+charge*.22-strike*.73,A)
      break
    case 15:
      g(-18,15,.16+charge*.62+f*.25-strike*.84,()=>triangleFan(p,R),1.05)
      break
    case 16:
      g(0,2,-.31+f*.09,()=>{
        ring(p,G)
        const theta=(t*2)%TAU
        if(theta<Math.PI)o(50*cos(theta),13*sin(theta),5.4,5.4,R,N,1.9)
      },1.1)
      break
    case 17:
      g(-22+strike*9,18,charge*.52+a.tilt*.23,()=>{
        envelope(-5,-3,28,-.38,W)
        envelope(2,2,25,.03,W)
      })
      break
  }
}
function ribbons(p,t,hue) {
  p.group(-18,4,sin(t*7)*.25,()=>{
    p.shape('M4 -6Q-11 -11 -20 -1L-34 -8L-31 1L-37 5Q-24 12 -15 4L2 8Z',hue,N,2.7)
    p.line('M-28 4L-21 5',W,2.2)
  })
}
function smallRear(p,id,a,t,f) {
  const {shape:s,line:l,oval:o,group:g}=p
  const reach=a.reach
  switch(id) {
    case 1:
      g(34+reach*8,5,-.2-a.arm*.31,()=>claw(p),.88)
      break
    case 3: case 10: case 57:
      g(18,1,-f-.52,()=>wing(p,W,id===57?G:SKY),-.92,.92)
      break
    case 4: case 8: case 25: case 49:
      g(-24,2,f+a.tail,()=>tailFish(p,0,0,0,id===49?.89:1,id===4?F:id===8?J:id===25?A:SKY))
      break
    case 9:
      g(1,23,f+a.tail,()=>{
        s('M-5 -3L-8 12L-1 8L4 17L7 1Z',F,N,2.5)
        s('M-1 0L-3 6L2 5L4 11L3 1Z',G,null)
      })
      break
    case 12: case 41: case 44:
      ribbons(p,t,id===12?R:id===41?J:G)
      g(-14,4,f-.4,()=>s('M0 0Q-13 3 -19 14L-30 14L-22 24Q-16 22 -14 19L-12 11Z',R,N,2.3))
      break
    case 15: case 22: case 29:
      g(-19,16,f*1.3+a.tail,()=>{
        const d='M2 0Q-11 11 -25 0Q-36 -14 -23 -23Q-11 -26 -13 -15Q-16 -8 -20 -14'
        l(d,N,id===15?7:11)
        l(d,id===22?Z:id===29?A:P,id===15?3.4:6)
      })
      break
    case 17:
      for(const j of [-1,1])g(18*j,-2,-j*(.28+f*.91),()=>batWing(p,V),-.91*j,.91)
      break
    case 18: case 52:
      g(-17,2,a.tail+f*.38,()=>comet(p,id===18?P:F),id===18?.71:1)
      break
    case 20: case 24:
      g(-24,-9,f+.15,()=>o(-9,0,10,16,id===20?'#b2fefe':J,N,2.2,-.54))
      break
    case 26:
      g(-13,10,.33+a.tail+f*.5,()=>{
        const d='M8 0Q-15 21 -40 9Q-50 3 -46 -10'
        l(d,N,6);l(d,SKY,2.2)
      })
      break
    case 32:
      g(-21,9,a.tail+f,()=>plume(p),.87)
      break
    case 36:
      for(const j of [-1,1])g(j*19,0,-j*(.2+f*.7),()=>wing(p,STEEL,W),-.89*j,.77)
      break
    case 42:
      mallet(p,27,16,.42+a.back*.46,G)
      break
    case 46:
      g(-25,4,a.tail+f,()=>boltArm(p),.85)
      break
    case 48:
      l('M-36 -15Q-35 -31 -21 -25M30 -18Q36 -26 41 -19',SKY,2.9)
      break
    case 54:
      g(-22,0,a.tail*.8+f,()=>comet(p,F),.74)
      break
    case 56:
      ribbons(p,t,R)
      break
    default:
      if(id!==23&&id!==30&&id!==35&&id!==50) o(26+reach*9,10+cos(a.arm)*4,7.2,8,D,N,2.6)
  }
}
function smallFront(p,id,a,t,f) {
  const {shape:s,line:l,group:g,oval:o,star,rect,envelope}=p
  const reach=a.reach,angle=a.arm,y=15+cos(angle)*3
  switch(id){
    case 1:
      g(-29+reach*12,y+2,.23+angle*.42,()=>claw(p),.92)
      break
    case 3: case 10: case 57:
      g(-19,9,f+.44+a.tail,()=>wing(p,W,id===57?G:id===10?SKY:L),id===10?.84:1)
      break
    case 4: case 8: case 25: case 26: case 29: case 49:
      g(-22,9,f*.72+angle*.18,()=>fin(p,id===4?F:id===8?J:id===49?SKY:A),id===26?.64:.58)
      break
    case 5: case 6: case 14:
      g(-22,14,.35+sin(t*7)*.26-angle*.44,()=>{
        l('M9 -12L-14 8',N,6.3)
        l('M9 -12L-14 8',C,2.5)
        s('M-9 0L-4 7L-17 19L-23 10Z',id===6?G:R,N,2.5)
      })
      break
    case 7: case 34:
      g(-25+reach*12,y,a.tilt,()=>{
        rect(-10,-6,20,16,5,W,N,2.8)
        rect(-6,-12,12,7,2,id===7?J:R,N,2.1)
        l('M-4 2H4M0 -2V6',J,3.1)
      })
      break
    case 9: case 12: case 30: case 36: case 50: case 52:
      star(-30,15+f*9,3.5+reach*3,id===30?SKY:G,N,1.5)
      if(id===36)rotor(p,0,-34,t*6,.62,A)
      break
    case 11:
      l('M-23 18L-35 -4',N,4.9)
      rotor(p,-34,-5,t*4+angle,.99,SKY)
      break
    case 13: case 21: case 31: case 40: case 46:
      g(-23+reach*10,y+1,-.14+angle*.4,()=>{
        o(0,0,10,9,id===21||id===40?M:W,N,2.8)
        l('M-4 1L-4 5M0 2L0 6',STEEL,1.8)
      })
      break
    case 16: case 43: case 56:
      g(-23+reach*9,y-2,.05-a.tilt*.65,()=>{
        s('M-12 -14Q0 -10 10 -12L11 2L0 15L-12 4Z',id===16?STEEL:id===43?R:D,N,2.7)
        star(0,-1,8,G,N)
      })
      break
    case 17:
      g(-20,13,.1+f*.26,()=>s('M0 -2L-17 -5L-12 11L3 8Z',D,N,2.5))
      break
    case 18: case 33: case 54:
      g(-23+reach*12,y-1,angle-.8,()=>{
        crystal(p,0,3,.08,.74,id===54||id===18?F:SKY)
        o(0,4.3,7,4.5,D,N,2.5)
      })
      break
    case 19:
      g(-26,y-2,f*.46+angle*.26,()=>{
        o(0,7,4,4,G,N,1.9)
        s('M-11 2L-8 -3Q-9 -16 1 -14Q9 -16 8 -3L12 3Q2 8 -11 2Z',G,N,2.5)
        l('M-5 -5L-4 -8',W,2)
      })
      break
    case 20: case 47: case 51:
      g(-25+reach*9,10,-.2+f,()=>{
        const d='M3 -4Q-9 -7 -13 7L-11 10'
        l(d,N,7.2);l(d,id===51?G:J,3.6)
        o(-12,9,4.1,4,id===51?M:H,N,1.8)
      })
      break
    case 22:
      g(-26+reach*9,y,a.tilt,()=>{
        leaf(p,1,-5,.48,.55)
        o(0,0,8,11,G,N,2.3,.38)
        o(-2,-3,1.8,3,W,null)
      })
      break
    case 23: case 35:
      g(-26,y-3,t*3,()=>{
        if(id===23)leaf(p,0,6,.34,.68,H)
        else {o(0,0,9,9,G,N,2.4);l('M-4 0H4M0 4V-4',N,2.2)}
      })
      break
    case 24: case 28:
      g(-23+reach*7,y,a.tilt,()=>floret(p,0,0,10,id===28?F:P,W))
      break
    case 27:
      shellLight(p,-24+reach*7,y-3,.96)
      break
    case 32:
      s('M-39 22H29L44 16Q45 27 31 30L-30 31Z',R,N,3.2)
      l('M-22 26H25',W,2.1)
      break
    case 37: case 38: case 39:
      g(-27+reach*5,14,-.2-angle*.4,()=>{
        if(id===39){
          s('M-4 0L-5 -18L0 -30L5 -18L3 0Z',G,N,2.4)
        }else{
          rect(-5,-16,9,24,2,STEEL,N,2.3)
          o(-1,-14,7,7,G,N,2.4)
        }
        o(1,3,7.7,7,G,N,2.4)
      })
      break
    case 41:
      g(-25,7,f*.41,()=>lantern(p,-2,-1,.17,.73))
      break
    case 42:
      mallet(p,-26,17,-.51+angle*.52,R)
      break
    case 44:
      g(-31,3,f*1.32,()=>{
        l('M0 -18Q-10 -5 -6 15',N,3)
        lantern(p,-5,12,.08,.86)
      })
      break
    case 45: case 48:
      o(-29+reach*8,y-1,6.1,8.4,SKY,N,2.6,.42)
      o(-30+reach*8,y-4,2.2,2.4,W,null)
      break
    case 53:
      g(-24+reach*8,y+1,-.63+angle*.31,()=>{
        rect(-14,-5,27,10,2,G,N,2.6)
        rect(8,-7,12,14,2,T,N,2.2)
        o(20,0,3,7,SKY,N,2.4)
      })
      break
    case 55: case 58:
      envelope(-23+reach*8,y,id===55?18:27,a.tilt-.23)
      break
    case 59:
      g(-27+reach*8,y,a.tilt,()=>{
        o(0,-7,8,8,D,N,2.4)
        rect(-10,-3,20,12,2,G,N,2.3)
        rect(-9,4,18,6,2,R,N,2.1)
      })
      break
    default:
      o(-24+reach*10,y,7.5,8.5,id===2?'#967ece':V,N,2.7)
  }
}

function faceCel(c,id,boss,mood,angry,quality) {
  const scale=quality>=2?2.5:quality<.9?1:boss?2:1.5
  const key=[id,+boss,mood,+angry,scale].join('/')
  const layer=cache.get(key,()=>{
    const atlas=makeCanvas(128*scale,112*scale),ctx=atlas.getContext('2d')
    ctx.scale(scale,scale)
    ctx.translate(64,68)
    const p=pen(ctx),hue=plum[id%plum.length]
    p.look=boss?bossLooks[id]:looks[id]
    if (boss) regalia(p,id,mood,angry)
    else if(id<5) coastal(p,id,mood,hue)
    else if (id<20) breeze(p,id,mood)
    else if(id<40)middle(p,id,mood)
    else late(p,id,mood)
    return atlas
  })
  c.drawImage(layer,-64,-68,128,112)
}

const bossWidth=1.59
const spread=(boss,id)=>!boss&&id===1?16:12
export const inkSpread=(boss,id)=>spread(boss,id)*(boss?bossWidth:1)
// Ground troops share two pairs of shoes. Keep articulated legs and
// individual foot rotations live, including during takeoff and fading.
const shoes=new Map()
function boot(p,boss,id,crab){
  const {oval:o}=p
  const soles=boss?(id===0?G:id===6?SKY:[2,12,17].includes(id)?W:D):crab?R:D
  o(1,0,boss?(id===6?11:9.5):8.4,5,soles,N,2.4)
  if (boss) p.line('M2 -2L3 3M6 -1L7 2',soles===D?L:soles===G?'#c17637':STEEL,1.7)
  else o(-1,-1,3,1.4,crab?F:L,null)
}
function drawSole(p,boss,id,crab){
  const {c}=p
  if(boss||c.globalAlpha!==1)return boot(p,boss,id,crab)
  let layer=shoes.get(crab)
  if(!layer){
    layer=makeCanvas(72,54)
    const ctx=layer.getContext('2d')
    if(!ctx)return boot(p,boss,id,crab)
    ctx.setTransform(3,0,0,3,36,27)
    boot(pen(ctx),boss,id,crab)
    shoes.set(crab,layer)
  }
  c.drawImage(layer,-12,-9,24,18)
}
function feet(p,a,phase,stride,lift,boss,id,options) {
  const {group:g,c}=p
  const crab=!boss&&id===1
  const step=side=>{
    const f=bootStep(phase,stride,side,spread(boss,id),a.run,options)
    const x=f.x,y=-6-lift-f.lift
    c.beginPath()
    c.moveTo(a.x+side*8,-20+a.y-lift)
    c.quadraticCurveTo(x+side*5,y-8,x,y)
    c.strokeStyle=N;c.lineWidth=8.8;c.stroke()
    g(x,y,f.rot,()=>{
      drawSole(p,boss,id,crab)
    })
  }
  step(-1);step(1)
}

export function paintInk(c,u,a,phase,time,options={}) {
  if (a.alpha<.015) return
  const {size=1,dir=1,quality=1,steps=STRIDE,calm=false}=options
  const boss=!!u.boss||u.kind==='boss',id=u.id
  const warning=clamp(options.warning||0),level=options.phase||u.phase||1
  const across=boss?bossWidth:1,up=boss?1.83:1
  const t=calm?0:time
  const flying=!!u.fly, air=options.air??(flying?1:0)
  const lift=(calm?0:a.lift)+(air?air*(3+2*sin(t*5+id)):0)
  const strike=a.reach
  const blink=!calm&&(u.uid?(time+id*.317+u.uid*.51)%4.73<.093:a.mood===1)
  const mood=a.mood===5?2:warning>.35||strike>.4?3:blink?1:0
  c.save()
  c.scale(size*across*dir,size*up)
  c.globalAlpha*=a.alpha
  const p=pen(c),{group:g,shape:s,star}=p
  if(air<1){
    const alpha=c.globalAlpha
    if(air)c.globalAlpha=alpha*(1-air)
    feet(p,a,phase,steps/across,lift,boss,id,options)
    if(air)c.globalAlpha=alpha
  }
  g(a.x,-42+a.y-lift,a.lean*.5,()=>{
    const flap=sin(t*(boss?6:13))*(flying?.57:.15)
    if (boss) bossRear(p,id,a,t,warning)
    else smallRear(p,id,a,t,flap)
    g(0,0,a.face,()=>faceCel(c,id,boss,mood,level>=2,quality))
    if (boss) {
      bossFront(p,id,a,t,warning)
      if (warning>0) {
        c.globalAlpha*=warning
        g(0,-4,.18*sin(t*13),()=>{
          s('M-47 15Q-25 44 32 19Q-1 41 -30 32L-28 37Q-43 30 -47 15Z',G,N,1.7)
          star(37,13,6+sin(t*14)*1.6,G,N)
          star(-41,-26,4.5,G,N)
        })
      }
    } else smallFront(p,id,a,t,flap)
    if(u.elite&&!boss)star(-27,-28,9,G,N,2.6)
  })
  c.restore()
}
