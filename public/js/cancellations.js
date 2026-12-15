// The 12 island post offices cut their own dies. Each design is part of
// both the interactive book and its printable card, no font glyphs for art.
import {path} from './ink.js'
const die=[
 'M-29 13H29 M-24 22H18 M-19 5A19 19 0 0 1 19 5M0 -31V-22M-22 -22L-16 -16M22 -22L16 -16M-32 -4L-26 -3M32 -4L26 -3M-8 4H9',
 'M-12 -22H12V-29H-12ZM-12 -22C-29 -17 -29 13 -10 19H10C29 13 29 -17 12 -22M-6 -22Q-18 -5 -6 19 M6 -22Q18 -5 6 19M-10 24H10M0 24V33',
 'M-12 27L-5 2H5L12 27M-19 28H19M0 -6L-6 -31L5 -32L4 -9M5 -4L30 -9L31 2L8 1M-4 -1L-29 3L-30 -8L-7 -7M-6 18L6 13',
 'M8 -29A29 29 0 1 0 29 8Q-5 13 8 -29ZM21 -22V-8M14 -15H28M-11 9V18M-15 13H-7',
 'M10 -15Q23 -20 30 -29Q10 -32 6 -16Q-20 -29 -27 -9Q-31 7 -12 22Q12 37 19 12Q24 -6 10 -15ZM-15 -8Q-22 3 -10 11M6 -16L0 -30',
 'M-27 8L0 -22L27 8L0 26ZM-27 8H27M0 26L-9 8L0 -22L9 8L0 26M-29 -13V-27M-35 -20H-22M21 -24L25 -19',
 'M0 -31V31M-27 -15L27 15M-27 15L27 -15M-10 -23L0 -16L10 -23M-10 23L0 16L10 23M-25 -3L-14 -8L-15 -20M25 3L14 8L15 20M-25 3L-14 8L-15 20M25 -3L14 -8L15 -20',
 'M-20 18H20V-12Q20 -26 0 -26Q-20 -26 -20 -12ZM-20 -13H20M0 -13V5M-20 5H20M-14 18L-24 28M14 18L24 28M-9 11H-7M7 11H9M-8 -31H8',
 'M-30 -7L25 -27L3 29L-7 8ZM25 -27L-7 8M-14 4L-27 17M-8 15L-22 28M15 12L26 1',
 'M-30 3Q0 -39 30 3Q23 -3 15 3Q8 -3 0 3Q-8 -3 -15 3Q-23 -3 -30 3ZM-15 3Q-9 -15 0 -18Q9 -15 15 3M0 3V20Q-6 32 -14 21M0 -19V-28M22 14L18 22M-23 13L-26 20',
 'M10 -30L15 -18L29 -17L19 -7L22 6L10 0L-2 6L1 -7L-9 -17L5 -18ZM-12 -7L-30 11M-10 5L-26 21M1 10L-18 29M20 16V26M15 21H25',
 'M-24 -10H24V22H-24ZM-24 -9L0 9L24 -9M-25 -4L-34 -6M25 -4L34 -6M-25 7L-32 5M25 7L32 5M-11 -20A12 12 0 0 1 11 -20M0 -31V-35M-19 -24L-23 -28M19 -24L23 -28'
]
export const bindingInk=['#18528b','#087476','#b32862','#493881','#894417']
export const cancelInk=['#8a7662','#16649c','#a93052','#92510e']
export function cancel(c,island,level,x=78,y=78,size=156){
 c.save();c.translate(x,y);c.scale(size/150,size/150);c.rotate((island*7%11-5)*.026)
 c.strokeStyle=c.fillStyle=cancelInk[level]
 c.lineCap='round';c.lineJoin='round'
 const ring=(r,w)=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=w;c.stroke()}
 if(!level){c.globalAlpha=.54;c.setLineDash([4,8])}
 ring(66,level?5:3);c.setLineDash([])
 if(level){ring(57,1.9);c.globalAlpha=.93}
 c.lineWidth=5.6;c.stroke(path(die[island]))
 c.font='800 17px Post, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText(String(island+1).padStart(2,'0'),0,45)
 for(let i=0;i<level;i++){
   const xx=14*(i-(level-1)/2)
   c.beginPath();c.arc(xx,-45+Math.abs(xx)*.13,4.4,0,Math.PI*2);c.fill()
 }
 c.restore()
}

