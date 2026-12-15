// Six short electronic ornaments at the point of contact. No network, timer
// or voice allocation. Bundled music and effects play independently of these.
const phrases={
  lute:  [[0,392,.38],[.056,587.33,.51]],
  flute: [[0,659.26,.16],[.114,783.99,.28]],
  drum:  [[0,153,.22],[.155,113,.34]],
  khaen: [[0,293.66,.39],[.01,440,.37],[.16,587.33,.23]],
  ranat: [[0,587.33,.15],[.079,659.26,.14],[.154,880,.17],[.234,783.99,.28]],
  chime: [[0,1485,.51],[.246,1720,.13]]
}
// Frequency ratio, relative energy, decay and attack. The plucked and
// percussion partials die faster than the fundamental. Air builds gradually.
const spectra={
  lute:[[1,1,1],[1.006,.5,.93],[2,.66,.63],[3.03,.48,.53],[5,.23,.27]],
  flute:[[1,.74,1],[2,.15,.88],[3,.11,.78]],
  drum:[[1,1.8,1],[1.6,.8,.82],[2.14,.59,.56],[4.15,.26,.21],[9.88,.2,.1]],
  khaen:[[1,.33,1],[1.997,.26,1],[3,.19,.95],[4.012,.14,.91],[5,.078,.95]],
  ranat:[[1,.92,1],[3.99,.36,.58],[6.75,.17,.26]],
  chime:[[1,.51,1],[1.53,.59,.92],[2.45,.42,.79],[3.23,.25,.63],[4.24,.12,.39]]
}
export const hasMotif=id=>typeof id==='string'&&Object.hasOwn(phrases,id)
export function gesture(ctx,dest,id,volume=.09) {
 if(!ctx||!dest||!hasMotif(id))return false
 const breath=id==='flute'||id==='khaen',drum=id==='drum',time=ctx.currentTime
 for(const [off,hz,duration] of phrases[id])for(const [ratio,power,len] of spectra[id]){
   const src=ctx.createOscillator(),gain=ctx.createGain()
   const start=time+off,end=start+duration*len
   const f=hz*ratio,amp=power*volume*(id==='chime'?1.31:id==='ranat'?1.22:.94)
   src.frequency.setValueAtTime(f*(drum?1.64:breath?.975:1.013),start)
   src.frequency.exponentialRampToValueAtTime(f,start+(breath?.048:.019))
   if(id==='flute'){
     src.frequency.linearRampToValueAtTime(f*1.008,start+.077)
     src.frequency.linearRampToValueAtTime(f*.994,start+.118)
     src.frequency.linearRampToValueAtTime(f,end)
   }
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(amp,start+(breath?.034:.002))
   if(breath)gain.gain.linearRampToValueAtTime(amp*.83,end-.056)
   gain.gain.exponentialRampToValueAtTime(.0001,end)
   src.connect(gain);gain.connect(dest)
   src.onended=()=>{src.disconnect();gain.disconnect()}
   src.start(start);src.stop(end+.003)
 }
 return true
}
