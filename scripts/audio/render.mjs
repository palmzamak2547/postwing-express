/** Mono speech & spot effects, stereo music. All time stamps refer to PCM frames. */
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {readFileSync,unlinkSync,existsSync} from 'node:fs'

export const rate=44100
export const seconds=n=>Math.round(n/rate*1e6)/1e6
const round=n=>Math.round(n*1000)/1000
const frames=s=>Math.round(s*rate)
const gain=n=>Math.pow(10,n/20)
const asBytes=data=>Buffer.from(data.buffer,data.byteOffset,data.byteLength)
const asFloat=data=>new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
const pcm=channels=>['-f','f32le','-ar',String(rate),'-ac',String(channels),'-i','pipe:0']
const bounded=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n))

function ff(input,commands,report=false) {
  const {SystemRoot,PATH,TEMP,TMP}=process.env
  const result=spawnSync('ffmpeg',['-hide_banner','-nostdin','-v',report?'info':'error','-threads','1','-filter_threads','1',...commands],{
    windowsHide:true,env:{SystemRoot,PATH,TEMP,TMP},input,maxBuffer:64*1024*1024,timeout:30000
  })
  if(result.status!==0||result.error)throw new Error('FFmpeg failed ('+(result.error?.code||result.status)+') '+(result.stderr||'').toString().slice(-180))
  return report ? result.stderr.toString('utf8') : result.stdout
}

export function decode(fileOrBytes,channels=1,filters=[]) {
  const isFile=typeof fileOrBytes==='string'
  const options=['-protocol_whitelist',isFile?'file':'pipe','-i',isFile?fileOrBytes:'pipe:0',
    '-map','0:a:0','-t','88','-vn','-ac',String(channels),'-ar',String(rate)]
  if(filters.length) options.push('-af',filters.join(','))
  const f=asFloat(ff(isFile?undefined:fileOrBytes,[...options,'-f','f32le','pipe:1']))
  if(!f.length || f.length<channels*frames(.03))throw new Error('Empty source')
  return f
}

export function loudness(signal,channels=1) {
  const report=ff(asBytes(signal),[...pcm(channels),'-af','apad=whole_dur=0.43,ebur128=peak=true','-f','null','-'],true).split('Summary:').at(-1)
  const lufs=Number(report.match(/I:\s+(-?[\d.]+) LUFS/)?.[1])
  const dbtp=Number(report.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1])
  if(!Number.isFinite(lufs+dbtp)||lufs<-64)throw new Error('Silent or invalid source')
  return {lufs,dbtp}
}

/** A seekable stream gives browsers a real encoder-delay/end-padding tag. */
export function mp3(data,scratch,kind='voice'){
  const stereo=kind==='music',channels=stereo?2:1
  const path=resolve(scratch,'encode-'+process.pid+'.mp3')
  try {
    ff(asBytes(data),[...pcm(channels),'-map_metadata','-1','-fflags','+bitexact','-flags:a','+bitexact',
      '-codec:a','libmp3lame','-compression_level','1','-b:a',stereo?'128k':kind==='effect'?'96k':'64k',
      '-write_xing','1','-id3v2_version','0','-y',path])
    const file=readFileSync(path)
    let result=decode(path,channels)
    // FFmpeg occasionally retains the final hybrid synthesis overlap (< 1.1 ms).
    // All sprite and loop maps use the original sample count, inside their handles.
    const excess=(result.length-data.length)/channels
    if(excess<0||excess>48) throw new Error('MP3 encoder sample count drift '+excess)
    if(excess)result=result.subarray(0,data.length)
    return {file,result}
  } finally {if(existsSync(path))unlinkSync(path)}
}

export function signalMetrics(data){
  let peak=0,energy=0
  for(let i=0;i<data.length;++i){
    const s=data[i]
    peak=Math.max(peak,Math.abs(s))
    energy+=s*s
  }
  const rms=Math.sqrt(energy/data.length)
  if(!Number.isFinite(peak)||peak<.001||rms<.0001)throw new Error('Silent audio span')
  return {peak:round(peak),rms:round(rms)}
}

function level(data,channels,target,ceiling) {
  const {lufs,dbtp}=loudness(data,channels)
  const desired=gain(target-lufs)
  const volume=Math.min(desired,gain(ceiling-dbtp+4.2))
  const top=gain(ceiling), knee=top*.64, width=top-knee
  for(let i=0;i<data.length;++i) {
    const s=data[i]*volume
    data[i]=Math.abs(s)<knee?s:Math.sign(s)*(knee+width*Math.tanh((Math.abs(s)-knee)/width))
  }
  const metrics=signalMetrics(data)
  return {lufs,dbtp,target,gain:round(volume),...metrics}
}

function trim(mono,kind){
  const voice=kind==='voice'
  const {peak}=signalMetrics(mono)
  const threshold=Math.max(.0013,peak*(voice?.012:.022))
  const window=frames(.003)
  let first=-1,last=-1
  for(let i=0;i<mono.length;i+=window) {
    let energy=0
    for(let j=i;j<Math.min(mono.length,i+window);++j)energy+=mono[j]*mono[j]
    if(energy>=window*threshold*threshold) {
      if(first<0)first=i
      last=i+window
    }
  }
  if(first<0||last-first<frames(.025))throw new Error('No audible material')
  const start=Math.max(0,first-frames(voice?.032:.005))
  const end=Math.min(mono.length,last+frames(voice?.09:.055))
  const out=mono.slice(start,end)
  const head=frames(voice?.004:.0005),tail=Math.min(frames(.012),Math.floor(out.length/5))
  for(let i=0;i<head;++i)out[i]*=i/head
  for(let i=0;i<tail;++i)out[out.length-1-i]*=i/tail
  return out
}

// The stamp, landing, perfect guard and fanfare share this short acoustic signature.
// Keep a cue's high register out of the voice band when speech commonly plays over it.
const signatures={
  tap:[.32,[.001,83,.068]],
  deploy:[.79,[.002,71,.102],[.074,78,.157]],
  post:[.78,[.025,77,.104],[.107,84,.29]],
  heal:[.64,[.015,71,.29],[.095,74,.36],[.166,79,.42]],
  shield:[.34,[.036,64,.22],[.096,69,.305]],
  perfect:[.45,[.004,76,.32],[.089,81,.47],[.17,88,.53,.55]],
  warning:[.49,[.008,57,.28],[.352,64,.27],[.352,69,.43]],
  reward:[.73,[.01,76,.15],[.068,79,.18],[.142,84,.26]],
  forge:[.64,[.046,59,.18],[.175,67,.27],[.323,71,.43],[.497,74,.5],[.68,79,.6]],
  evolve:[.43,[.09,52,.83],[.28,59,.77],[.51,64,.74],[.793,67,.6],[.98,71,.58]],
  victory:[.62,[.01,52,.187],[.182,55,.18],[.365,59,.19],[.495,60,.68],[.51,64,.73],[.55,67,.827],[.636,76,.65,.58],[.72,79,.7,.65]],
}
function signature(input,name) {
  const sequence=signatures[name]
  if(!sequence)return input
  const [relative,...notes]=sequence
  const length=Math.max(input.length,...notes.map(([start,,span])=>frames(start)+frames(span)))
  const bed=new Float32Array(length)
  for(const [start,key,span,velocity=1] of notes){
    const hz=440*2**((key-69)/12)
    const begin=frames(start),total=frames(span)
    for(let i=0;i<total;++i){
      const time=i/rate,p=2*Math.PI*hz*time
      const attack=Math.min(1,time/.003)
      const decay=Math.exp(-4*i/total)
      const tail=Math.min(1,(total-i)/(rate*.017))
      const tone=Math.sin(p)+decay*(.24*Math.sin(2*p)+.18*Math.sin(3.012*p)+.078*Math.sin(5.34*p))
      bed[begin+i]+=velocity*attack*decay*tail*tone
    }
  }
  const ratio=relative*signalMetrics(input).rms/signalMetrics(bed).rms
  for(let i=0;i<length;++i)bed[i]=bed[i]*ratio+(input[i]||0)
  return bed
}

export function oneShot(input,spec) {
  const {kind,pitch=0,speed=1,lowcut,levelDb,until}=spec
  const voice=kind==='voice'
  const filters=['aresample='+rate,'highpass=f='+(lowcut||(voice?88:47))]
  if (voice) filters.push('acompressor=threshold=0.115:ratio=2.25:attack=4:release=95:makeup=1.45')
  if (pitch) filters.push('asetrate='+Math.round(rate*2**(pitch/12)),'aresample='+rate)
  if (speed!==1)filters.push('atempo='+speed)
  if (spec.from)filters.push('atrim=start='+spec.from)
  let mono=trim(decode(input,1,filters),kind)
  if(until && mono.length>frames(until)){
    mono=mono.subarray(0,frames(until))
    const tail=Math.min(mono.length,frames(.055))
    for(let i=0;i<tail;++i)mono[mono.length-1-i]*=i/tail
  }
  if(!voice)mono=signature(mono,spec.name)
  const meter=level(mono,1,levelDb??(voice?-16.9:-20.5),voice?-3:-3.6)
  const duration=seconds(mono.length)
  if(voice&&(duration<.34||duration>10))throw new Error('Unnatural speech duration '+spec.id+' '+duration)
  return {data:mono,duration,meter}
}

/** Compare onsets and local energy so a looping take keeps its pulse across the cut. */
export function chooseLoop(data,spec){
  const count=data.length/2
  const hop=frames(.01), bins=Math.floor(count/hop)
  const en=new Float64Array(bins),onset=new Float64Array(bins)
  let mean=0,prev=0
  for(let i=0;i<bins;++i){
    let sum=0,rough=0
    for(let j=i*hop*2;j<(i+1)*hop*2;j+=2){
      const amp=(data[j]+data[j+1])*.5
      sum+=amp*amp
      rough+=(amp-prev)*(amp-prev)
      prev=amp
    }
    en[i]=Math.sqrt(sum/hop)
    mean+=en[i]/bins
    const bright=Math.sqrt(rough/hop)
    onset[i]=bright+.3*en[i]
  }
  if(mean<.0004)throw new Error('Silent theme')
  for(let i=bins-1;i>3;--i)onset[i]=Math.max(0,onset[i]-.55*onset[i-1]-.45*onset[i-3])
  const refBeat=6000/spec.bpm
  const corr=(lag,start,end,arr=onset)=>{
    let xy=0,xx=1e-12,yy=1e-12
    for(let i=Math.max(0,start);i<Math.min(bins-lag,end);++i){
      const x=arr[i],y=arr[i+lag]
      xy+=x*y;xx+=x*x;yy+=y*y
    }
    return xy/Math.sqrt(xx*yy)
  }
  let chosenBeat=refBeat,score=-Infinity
  for(let quarter=Math.round(refBeat*4*.78);quarter<=Math.round(refBeat*4*1.24);++quarter) {
    const s=corr(quarter,0,bins)+.66*corr(quarter*2,0,bins)+.45*corr(Math.round(quarter/4),0,bins)
      -.6*Math.abs(Math.log(quarter/(refBeat*4)))
    if(s>score){chosenBeat=quarter/4;score=s}
  }
  const available=Math.min(16,Math.floor((bins-180)/(chosenBeat*4)))
  const bars=spec.bars??Math.max(8,Math.floor(available/4)*4)
  const nominal=chosenBeat*4*bars
  let best=-Infinity,position=0,span=0,blend=0
  for(let lag=Math.round(nominal*.968);lag<=Math.round(nominal*1.032);++lag){
    const cross=Math.round(Math.min(110,chosenBeat*1.66,(bins-lag)/4))
    if(cross<24) continue
    const binsRemaining=bins-lag-cross
    for(let i=18;i<binsRemaining-12;i+=4) {
      let e1=0,e2=0
      for(let j=i;j<i+cross;++j){e1+=en[j];e2+=en[j+lag]}
      e1/=cross*mean;e2/=cross*mean
      const equallyLoud=Math.min(e1,e2)/Math.max(.01,e1,e2)
      const goodLevel=bounded(Math.min(e1,e2)/.75)
      const similarAttacks=corr(lag,i-100,i+cross+100)
      const similarTexture=corr(lag,i,i+cross,en)
      const confidence=(similarAttacks+similarTexture*.6+equallyLoud*.44+goodLevel*.85)
        -4*Math.abs(lag-nominal)/nominal -.04*Math.abs(i-binsRemaining*.5)/binsRemaining
      if(confidence>best){best=confidence;position=i;span=lag;blend=cross}
    }
  }
  if(!span)throw new Error('Not enough musical material for '+spec.id)
  const start=spec.start==null?position*hop:frames(spec.start)
  const length=spec.length==null?span*hop:frames(spec.length)
  const fade=spec.fade==null?blend*hop:frames(spec.fade)
  if(start+length+fade>count||fade<2||start<0||length<frames(4))throw new Error('Invalid splice')
  const loop=data.slice(start*2,(start+length)*2)
  for(let i=0;i<fade;++i){
    const k=i/(fade-1)
    const angle=k*k*(3-2*k)*Math.PI*.5
    const a=Math.cos(angle),b=Math.sin(angle)
    for(let c=0;c<2;++c)loop[2*i+c]=a*data[(start+length+i)*2+c]+b*data[(start+i)*2+c]
  }
  return {loop,start:seconds(start),length:seconds(length),fade:seconds(fade),bpm:round(6000/chosenBeat),bars}
}

export function theme(input,spec,scratch) {
  const raw=decode(input,2,['highpass=f=42'])
  const {loop,...cut}=chooseLoop(raw,spec)
  if(spec.startBar){
    const shift=Math.round(loop.length/2*spec.startBar/cut.bars)*2
    const head=loop.slice(0,shift)
    loop.copyWithin(0,shift)
    loop.set(head,loop.length-shift)
    cut.startBar=spec.startBar
  }
  const meter=level(loop,2,spec.levelDb??-22,-3.4)
  // Circular handles keep the splice clean even if a browser retains a codec delay.
  const guard=frames(.17)*2
  const wrapped=new Float32Array(loop.length+guard*2)
  wrapped.set(loop.subarray(-guard));wrapped.set(loop,guard);wrapped.set(loop.subarray(0,guard),guard+loop.length)
  const {file,result}=mp3(wrapped,scratch,'music')
  const {lufs,dbtp}=loudness(result,2)
  const length=loop.length/2
  const seam=refineLoop(result,guard/2,length)
  return {file,cut,meter:{...meter,lufs,dbtp},play:{duration:seconds(result.length/2),start:seconds(seam.frame),length:seconds(length)},seam}
}

export function refineLoop(stereo,start,length) {
  let difference=Infinity,best=start
  const radius=frames(.052)
  for(let j=start-radius;j<start+radius;++j) {
    let error=0
    for(let c=0;c<2;++c){
      const i=2*j+c,end=i+2*length
      const delta=stereo[i]-stereo[end]
      const slope=(stereo[i+2]-stereo[i-2])-(stereo[end+2]-stereo[end-2])
      error+=delta*delta+.25*slope*slope
    }
    if(error<difference){difference=error;best=j}
  }
  return {frame:best,difference:Math.sqrt(difference)}
}

export function sprite(entries,scratch,kind='voice') {
  const guard=frames(.095),tail=frames(.095)
  const size=entries.reduce((n,item)=>n+item.data.length+guard,guard+tail)
  const group=new Float32Array(size)
  const map={}
  let cursor=guard
  for(const {id,data} of entries){
    if(map[id])throw new Error('Repeated sound key '+id)
    group.set(data,cursor)
    map[id]=[seconds(cursor-frames(.004)),seconds(data.length+frames(.042))]
    cursor+=data.length+guard
  }
  const {file,result}=mp3(group,scratch,kind)
  const meter=loudness(result)
  if(meter.dbtp>-.2)throw new Error('Clip bank peak too high '+meter.dbtp)
  for(const item of entries){
    const [at,span]=map[item.id]
    const sample=result.subarray(frames(at),frames(at+span))
    signalMetrics(sample)
  }
  return {file,map,duration:seconds(group.length),meter}
}
