import {S,$,root,popup,html,esc,t,tr,on,view,go,present,execute,icon,sound,button,round,applyPrefs,dialog,line,save,toast,avatar,teardown,close,toggle,handlers} from './ui.js'
import {createBattle,controls,act,step,result,coach,HZ,ROLES,drain,MAX_INCOME} from './battle.js'
import {Field} from './field.js'
import {ISLANDS,BOSSES} from './stages.js'
import {modes} from './events.js'
export function cueFor(u){
 if(u.key)return u.key
 const theme=u.instrument||(u.lantern?'lantern':u.parasol?'parasol':u.mount?'boat':
   ['silk','tea','lotus'].includes(u.pattern)?u.pattern:u.kind)
 const id='forge-ink-'+theme
 return sound.line(id)?id:sound.forged(u.role,u.variant)
}
const percent=n=>Math.max(0,Math.min(100,n*100))+'%'
const tickText=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
const words=(i)=>[
 t('เพื่อน','Assist'),t('เร่งพลัง','Boost'),t('กางโล่','Guard'),t('ลมผลัก','Gust'),t('รักษา','Heal'),t('ส่งด่วน','Express')
][i-5]
const marks=['helper','bolt','shield','gust','heal','send']
const keymap=['1','2','3','4','5','f','e','q','w','r','t','a']
const skillInfo=()=>[
 t('ยืมผู้ส่งสารคนแรกจากทีมเพื่อนมาช่วยได้ 1 ครั้ง','Borrow a friend’s leader once.'),
 t('จ่ายพลังตอนนี้เพื่อเติมเร็วขึ้นตลอดการต่อสู้','Spend now for faster energy this battle.'),
 t('ป้องกัน 3.25 วิ กดช่วงท้าย 0.8 วิของคำเตือนเพื่อสะท้อนและรับพลังคืน 14','Shield for 3.25s. Guard in the final 0.8s to reflect and regain 14 energy.'),
 t('ผลักทั้งแนวให้ถอยแล้วตรึงไว้สั้น ๆ','Push the line back and pin it briefly.'),
 t('ฟื้นชีวิตทีม 42% ก่อนปรับโบนัส ล้างสถานะช้า ตรึง และไฟไหม้ ซ่อมฐาน 25.5% นอกอารีนา','Base heal 42%. Clears slow, root and burn. Repairs 25.5% of home HP outside the Arena.'),
 t('ยิงจดหมายด่วนทะลุแนวหมึก โดนบอสกับตัวบินแรงขึ้น','Shoot a letter across the line. Extra impact on bosses and fliers.')
]
function actionCard(u,i){
 const name=esc(tr(u.name))
 return html`<button data-do="act:${i}" class="slot" id="deploy-${i}" title="${name} · ${u.cost} [${i+1}]" aria-label="${name} ${u.cost}">
 ${avatar(u,'dispatch',false)}<span class="role-badge">${icon(u.role)}</span>
 <span class="slot-caption"><span>${name}</span><b>${icon('bolt')}${u.cost}</b></span>
 <span class="cooldown"></span><span class="cool-label"></span><kbd>${i+1}</kbd></button>`
}
const skill=(i)=>html`<button class="ability skill-${i}" data-do="act:${i}" id="deploy-${i}" title="${esc(skillInfo()[i-5])} [${keymap[i].toUpperCase()}]" aria-label="${words(i)}">
 <span class="ability-ink">${icon(marks[i-5])}</span><span>${words(i)}</span>
 ${i===6?'<b id="boost-price"></b>':''}<span class="cooldown"></span><span class="cool-label"></span><kbd>${keymap[i].toUpperCase()}</kbd></button>`
const drawControls=g=>html`<div class="play-deck"><div class="deck-inner">
 <div class="supply"><div class="energy"><div class="drive">
 <span class="energy-tag">${icon('bolt')}<b id="energy">0</b><small id="capacity"></small></span>
 <span class="energy-meter"><i id="energy-pip"></i></span><b id="income"></b></div>
 <div class="drive-foot"><span id="drive-label"></span><span id="rate"></span></div></div>${skill(6)}</div>
 <div class="slots">${g.team.map(actionCard).join('')}</div>
 <div class="abilities">${[7,8,9,10].map(skill).join('')}${g.helper?skill(5):''}</div>
 </div></div>`
const bridgeClock=ticks=>t('คุม ','Held ')+(ticks/HZ).toFixed(1)+t(' วิ','s')
export function battleMarkup(g,watch){
 const s=g.stage
 const title=s.mode==='campaign'?((s.island+1)+'–'+(s.index+1)+'  '+tr(s.name)):tr(modes[s.mode])+(s.mode==='tower'?' '+s.floor:'')
 return html`<div class="arena-scene"><img class="landscape" id="land" src="/art/isle${s.island}.webp" alt=""><canvas id="lane" aria-label="${t('สะพานส่งจดหมาย ลากเพื่อเลื่อนมุมมอง','Mail bridge. Drag to pan.')}"></canvas>
 <div class="weather" id="weather" aria-hidden="true"></div>
 <div class="combat-head">
 <div class="health-panels">
 ${g.enemy?html`<div class="base-vital score-vital"><strong id="progress"></strong><small id="hold-self"></small></div>`:
 html`<div class="base-vital">${icon('home')}<div><strong id="post-hp"></strong><div class="meter"><i id="post-health"></i></div></div></div>`}
 <div class="time-left">${icon('time')}<b id="clock"></b></div>
 ${g.enemy?html`<div class="base-vital score-vital rival"><strong id="rival-progress"></strong><small id="hold-rival"></small></div>`:
 html`<div class="base-vital right">${icon('post')}<div><strong id="progress"></strong><div class="meter"><i id="delivery"></i></div></div></div>`}
 </div>
 <div class="combat-menu">
 ${watch?html`<span class="watch-tag">${icon('replay')}${watch.comparison?t('ซ้อม','Trial'):t('ดูซ้ำ','Replay')}</span>`:html`<button id="deploy-11" data-do="act:11" aria-pressed="false" class="chip navy">${t('ออโต้','Auto')}</button>`}
 <button class="chip" id="speed" data-do="speed">1×</button>
 <button class="round" data-do="pause" aria-label="${t('หยุดชั่วคราว','Pause')}" data-back><span class="pause-bars"></span></button>
 </div></div>
 <div class="combat-name">${s.postmark?html`<div class="ink-order" id="stamp-guide" aria-label="${t('ตราผ่านทาง','Stamps')}"><span id="stamp-count"></span>${s.postmark.order.map((i,j)=>html`<span class="order-slot" id="stamp-${j}" role="img" aria-label="${words(i)}" title="${words(i)}">${icon(marks[i-5])}</span>`).join('')}</div>`:''}<span id="battle-title">${esc(title)}</span><span class="combat-mode">${g.practice?icon('heart'):S.judge?icon('ticket'):''}</span></div>
 <div class="combat-guide" id="battle-guide">
 <div class="boss-meter" id="boss" hidden><span id="boss-name"></span><span class="meter"><i id="boss-fill"></i></span><b id="boss-phase"></b></div>
 <div class="coach-tip" id="signal" role="status" hidden></div>
 <div class="warn-card" id="alert" hidden>
 <div class="row"><b id="alert-label"></b><span id="alert-time"></span></div>
 <div class="alert-line"><i id="warn-tick"></i></div>
 </div></div>
 <div class="rule-chip" id="rule-chip" hidden></div>
 <div class="scope-foot"><div class="map-scope" id="scope">
 ${icon('home')}<div class="scope-mid"><b id="ally-group"></b><b id="foe-group"></b><i id="focus-window"></i></div>${icon('flag')}</div>
 <button data-do="zoom" class="scope-switch">${icon('compass')}<span id="zoom-label">${t('ทั้งเลน','Full lane')}</span></button></div>
 </div>${drawControls(g)}`
}
const uiText=(el,txt)=>{if(el&&el.textContent!==String(txt))el.textContent=txt}
const measure=(el,r)=>{el.style.transform='scaleX('+Math.max(0,Math.min(1,r))+')'}
class Flight{
 constructor(args){
   const {config,tutorial=false,watch=null,forge=false}=args
   this.beat=args.exercise?.create()
   const g=this.g=this.beat?this.beat.g:createBattle(config)
   this.args=args;this.watch=watch;this.index=0;this.last=performance.now();this.at=0;this.pause=false;this.stop=0;this.end=false
   this.speed=tutorial||this.beat||S.leaveShow?1:watch?S.prefs.replaySpeed:S.prefs.speed
   this.tutorial=tutorial&&g.stage.intro&&!watch
   this.plan=args.challenge?.kind==='practice'&&args.challenge.plan||null
   this.raceReady=!!args.challenge&&!this.plan
   this.stampLesson=!this.beat&&!args.challenge&&!watch&&!S.judge&&S.prefs.hints&&g.stage.postmark?.lesson&&!g.stage.tier&&
      [2,3,4,9].includes(g.stage.id)&&!S.p.stars[g.stage.id]
   this.guided=this.tutorial?1:forge&&!watch?4:0
   this.subtitle=null;this.until=0;this.priority=0;this.warnFlag=false;this.inputMarker=-1
   this.barked=new Set();this.narration=0;this.uiTick=-1;this.raf=0;this.stopped=false
   present('combat'+(watch?' watching':this.beat?' beat-study':this.plan?' step-study':''),battleMarkup(g,watch))
   if(args.challenge?.express&&g.helper){
     const assist=$('deploy-5')
     assist.classList.add('ex-assist')
     assist.querySelector('span:nth-child(2)').textContent='USDT'
     assist.title=assist.ariaLabel=tr(g.helper.name)+' · USDT [F]'
   }
   if(this.beat){
     const label=document.createElement('span')
     label.className='watch-tag'
     label.textContent=t('ซ้อม ','Beat ')+(this.beat.index+1)+'/'+this.beat.len
     $('deploy-11').replaceWith(label)
   }
   const cover=!this.beat&&!watch&&!args.challenge&&S.p?.seals?.[g.team[0].id]?.cover
   if(cover)$('deploy-0')?.classList.add('bind-'+cover)
   this.field=new Field($('lane'),g,S.prefs)
   this.refs=Array.from({length:12},(_,i)=>{
    const el=$('deploy-'+i)
    if(!el)return null
    return {el,shade:el.querySelector('.cooldown'),num:el.querySelector('.cool-label')}
   })
   if(this.beat)for(const [i,ref] of this.refs.entries())if(ref){
     ref.el.disabled=i!==this.beat.code
     ref.el.classList.toggle('beat-target',i===this.beat.code)
   }
   sound.pause(false);sound.music(g.enemy?'arena':g.stage.mode==='raid'?'boss':g.stage.island);sound.preload([...g.team.map(cueFor),'boss-'+g.stage.boss])
   if(this.beat)this.signal(t('รอสีเขียว แล้วแตะ','Wait for green · ')+words(this.beat.code),4,8,'tip')
   else if(this.plan)this.cuePlan()
   else if(this.raceReady)this.signal(t('แตะคำสั่งแรกเพื่อเริ่มจับเวลา','Clock starts on your first move'),g.stage.limit,4,'tip')
   else if(this.guided===1)this.guide(1,t('แตะมอส ให้โล่นำขบวน','Tap Moss to lead with a shield.'))
   else if(this.guided===4)this.guide(0,t('แตะส่ง','Send')+' '+tr(g.team[0].name)+t(' ลงสนามเลย!',' into the lane!'))
   else if(g.enemy&&!watch)this.signal(t('ส่งครบ 5 ฉบับก่อน หรือคุมกลางไว้ตัดสินตอนเสมอ','First to 5. Hold the bridge to break ties.'),4.3,1)
   else if(g.nextStamp&&!watch)this.signal((g.stage.postmark?.bonus?t('ตราลุ้นดาว ·','Bonus stamp ·'):t('เก็บตรา เริ่มด้วย','First stamp ·'))+' '+words(g.nextStamp)+t(' ตอนแถบเขียว',' on green'),3.1,2)
   else if(!watch)this.signal(t('ส่งจดหมายให้ครบ ','Deliver ')+g.target+t(' ฉบับ',' letters')+(g.stage.boss!==null?t(' และหยุดบอส',' and stop the boss'):''),2.3,1)
   this.update(true);this.field.draw(1,0);this.tick=this.tick.bind(this)
   this.last=performance.now();this.raf=requestAnimationFrame(this.tick)
 }
 dispose(){this.stopped=true;cancelAnimationFrame(this.raf);this.field.dispose();sound.pause(false);S.flying=null}
 signal(txt,sec=2,priority=1,kind=''){
   if(this.priority>priority&&this.until>this.g.tick)return
   const tag=$('signal')
   tag.hidden=false;tag.textContent=txt;tag.className='coach-tip '+kind
   this.until=this.g.tick+Math.round(sec*HZ);this.priority=priority
 }
 guide(i,txt){
   this.refs[i].el.classList.add('teach')
   this.signal(txt,45,8,'tip');this.inputMarker=i
   if(this.guided===1){const goal=document.createElement('small');goal.className='learn-goal';goal.textContent=t('หยุดบอสและส่งจดหมายให้ครบ ','Stop the boss and deliver ')+this.g.target+t(' ฉบับ',' letters');$('signal').prepend(goal)}
 }
 clearGuidance(){
   if(this.inputMarker!==-1)this.refs[this.inputMarker].el.classList.remove('teach')
   this.inputMarker=-1;this.until=0;this.priority=0;$('signal').hidden=true
 }
 // Freeze on the exact fixed-step tick of each recorded input, including
 // several commands on the same tick. Only a genuine player tap advances it.
 cuePlan(){
   const g=this.g,n=g.inputs.length,next=this.plan[n]
   if(!next||next[0]!==g.tick||g.outcome!=='playing')return
   const i=next[1]
   const action=i<5?tr(g.team[i].name):i===11?(g.auto?t('ปิดออโต้','Auto off'):t('เปิดออโต้','Auto on')):i===5&&this.args.challenge.express?'USDT':words(i)
   this.planHint=(n+1)+'/'+this.plan.length+' · '+action
   this.priority=0
   this.guide(i,this.planHint)
   this.priority=10
 }
 do(i){
   const g=this.g
   if(this.watch||this.end||this.pause)return
   if(this.plan&&i!==this.inputMarker){sound.fx('fail',.18);return}
   if(this.beat){
     if(!this.beat.press(i)){sound.fx('fail',.25);return}
     this.clearGuidance();this.feed();this.update(true)
     if(this.beat.outcome.kind!=='hit')sound.fx('fail',.38)
     return
   }
   if(this.inputMarker>=0&&this.inputMarker!==i){
    if(i===11&&this.inputMarker!==7){this.guided=0;this.clearGuidance()}
    else{sound.fx('fail',.37);return}
   }
   if(this.guided===3&&i===7&&(!g.warning||g.tick<g.warning.perfectTick)){
     this.signal(t('รอก่อนนะ โล่จะสว่างตอนแถบเขียว','Wait for green. Guard will light up.'),1.2,4)
     sound.fx('tap',.5);return
   }
   if(!act(g,i)){
     const a=controls(g)[i]
     if(!a.wait){
       if(i===6&&g.income===MAX_INCOME)this.signal(t('เร่งพลังเต็มขั้นแล้ว','Boost at max level'),1,1)
       else if(a.cost>g.energy)this.signal(t('ขาดพลังอีก ','Need ')+Math.ceil(a.cost-g.energy)+t('',' more energy'),1,1)
     }
     sound.fx('fail',.27);return
   }
   if(this.raceReady){this.raceReady=false;this.clearGuidance();this.last=performance.now()}
   if(i===11){sound.fx('switch');this.signal(g.auto?t('ออโต้ส่งคนให้ คุณกดสกิลเอง','Auto dispatches. You time the skills.'):t('เลือกส่งเองได้เลย','You control dispatch.'),1.65,3)}
   if(i===this.inputMarker){
     this.clearGuidance()
     if(this.guided===1){
       this.guided=2
       this.guide(0,t('ตามด้วยปิ๊ป ให้ไวเลย!','Send Pip right behind him!'))
     }else if(this.guided===2||this.guided===4){
       this.guided=this.guided===2?3:0
       if(!g.auto)act(g,11)
       this.signal(t('ออโต้ช่วยส่งคน กางโล่ตอนแถบเขียว','Auto dispatch is on. Guard on green.'),3.2,3)
     }else this.guided=0
   }
   this.feed()
   if(this.plan)this.cuePlan()
   this.update(true)
 }
 feed(){
   const g=this.g,field=this.field
   for(const e of drain(g)){
    field.feed(e)
    const fx=(key,v=1)=>sound.fx(key,{pan:(e.x/1000-.5)*.87,volume:v})
    switch(e.type){
     case 'spawn':
      if(e.boss){
        fx('boss');sound.voice('boss-'+e.id)
        this.signal(tr(BOSSES[e.id].name)+' • '+sound.line('boss-'+e.id),2.3,3,'enemy')
      }else if(e.side===1){
        fx('deploy',.78)
        const u=g.team.find(r=>r.id===e.id)||g.helper
        if(u&&!this.barked.has(e.id)&&g.tick>=this.narration){
          this.barked.add(e.id);this.narration=g.tick+82
          const key=cueFor(u)
          sound.voice(key,{force:typeof u.id==='string'&&g.tick===0})
          if(g.tick>95&&!g.warning&&S.prefs.hints)this.signal(tr(u.name)+' · '+sound.line(key),1.75,0)
        }
      }
      break
     case 'phase':if(g.boss&&!g.stage.intro&&e.amount===2)sound.music('boss');fx('phase',.8);this.signal(tr(e.label),1.28,2,'enemy');break
     case 'hit':fx('hit',e.boss?.65:.42);if(e.amount>=130&&e.boss)this.stop=24;break
     case 'talent':{
       const performer=e.side===1&&typeof e.id==='string'&&(g.team.find(r=>r.id===e.id)||g.helper)
       if(!performer?.instrument||!sound.motif(performer.instrument))fx('skill',.33)
       break
     }
     case 'base':
      fx('tower');this.stop=38
      if(e.kind==='warning'&&g.stage.postmark){
        const tail=g.nextStamp?t(' · เก็บ',' · Save ')+words(g.nextStamp):t(' · รอสีเขียว',' · Wait for green')
        this.signal(t('ฐาน −','Home −')+e.amount+tail,2.35,7,'enemy')
      }
      break
     case 'skill':fx(['shield','gust','heal','burst'][e.code-7],.91);break
     case 'upgrade':fx('boost',.85);break
     case 'deliver':fx('post');if(e.side===1)this.signal(g.nextStamp&&!g.stage.postmark?.bonus&&g.delivered===g.target?
       t('ส่งครบแล้ว รอเก็บตรา','Mail delivered! Stamp with')+' '+words(g.nextStamp):
       t('ส่งถึงแล้ว! ','Delivered! ')+g.delivered+' / '+g.target,1.45,2,'praise');break
     case 'adapt':{
       const id='commander-'+(/speed|rush|runner/.test(e.category)?'rush':/stack|range/.test(e.category)?'stack':'counter')
       this.signal(tr(e.label),2.3,3,'enemy')
       sound.voice(id);break
     }
     case 'ko':if(e.boss&&g.outcome==='playing'){
       fx('post');this.signal(g.nextStamp&&g.delivered===g.target?t('หยุดบอสแล้ว! เก็บตราด้วย ','Boss stopped! Stamp with ')+words(g.nextStamp):t('หยุดบอสได้แล้ว! ส่งจดหมายต่อเลย','Boss stopped! Keep delivering.'),2.45,8,'praise')
     }break
     case 'warn':fx('warning');this.until=0;if(this.guided!==3)sound.voice('commander-boss');break
     case 'postmark':
     case 'perfect':{
      const stamped=t('ได้ตรา ','Stamped ')+g.stamps+'/'+(g.stage.postmark?.order.length||0)
      const extra=e.convoy?t(' · เร่งทีม!',' · Team rush!'):''
      fx('perfect');this.stop=64
      this.signal(e.stamped||e.type==='postmark'?stamped+(e.type==='perfect'?' +14':'')+extra:
       g.nextStamp?t('โล่ป้องกันได้! รอใช้','Blocked. Save')+' '+words(g.nextStamp):t('สะท้อนสำเร็จ! พลัง +14','Perfect!  +14 energy'),1.95,9,'praise')
      if(S.prefs.vibrate)navigator.vibrate?.(22)
      break
     }
     case 'end':sound.fx(e.amount?'win':'lose');if(e.amount&&g.stage.boss!==null)sound.voice('commander-win');break
    }
   }
 }
 step(){
   const g=this.g
   if(this.beat){this.beat.advance();this.feed();return}
   if(this.watch)while(this.index<this.watch.inputs.length&&this.watch.inputs[this.index][0]===g.tick){
      const code=this.watch.inputs[this.index++][1]
      act(g,code)
   }
   step(g)
   this.feed()
   if(this.plan)this.cuePlan()
   if(this.stampLesson&&g.warning?.ink&&!g.warning.perfect&&!g.warning.stamped&&g.tick===g.warning.perfectTick){
     this.signal(words(g.warning.ink)+t(' ตอนนี้ รับตราเลย!',' now for a stamp!'),.84,6,'tip')
   }
   if(g.warning&&!g.warning.perfect&&this.guided===3&&g.tick>=g.warning.perfectTick+2){
     if(controls(g)[7].ready)this.guide(7,t('ตอนนี้เลย! กางโล่สะท้อนกลับ','Now! Guard to reflect.'))
     else this.guided=0
   }
 }
 update(force=false){
   const g=this.g,field=this.field,s=g.stage
   if(g.tick===this.uiTick&&!force)return
   this.uiTick=g.tick
   const w=g.warning,guard=w&&!w.perfect&&!w.stamped&&g.tick<w.endTick,green=guard&&g.tick>=w.perfectTick
   const stamp=guard&&g.nextStamp,available=stamp&&w.ink===stamp&&g.wait[stamp]===0
   const prompt=stamp&&available?stamp:stamp?7:null
   if(s.postmark&&this.stampAt!==g.stamps){
     this.stampAt=g.stamps
     uiText($('stamp-count'),g.stamps+'/'+s.postmark.order.length)
     for(let j=0;j<s.postmark.order.length;j++){
       $('stamp-'+j).className='order-slot'+(j===g.stamps?' pending':j<g.stamps?' sealed':'')
     }
     $('stamp-guide').classList.toggle('signed',!g.nextStamp)
     if(g.nextStamp)uiText($('battle-title'),words(g.nextStamp)+' · '+tr(ROLES[s.counters[g.stamps]].name))
     else uiText($('battle-title'),(s.island+1)+'–'+(s.index+1)+'  '+tr(s.name))
   }
   if(g.nextStamp&&g.bossDead&&g.delivered===g.target&&s.postmark?.lesson&&!s.tier&&!w){
     const n=Math.max(1,Math.ceil((g.nextWarnTick-g.tick)/HZ))
     uiText($('battle-title'),words(g.nextStamp)+t(' ใน ',' in ')+n+t(' วิ','s'))
     this.waitingStamp=true
   }else if(this.waitingStamp&&g.nextStamp){
     uiText($('battle-title'),words(g.nextStamp)+' · '+tr(ROLES[s.counters[g.stamps]].name))
     this.waitingStamp=false
   }
   if(this.until<=g.tick){$('signal').hidden=true;this.priority=0}
   // Keep the outstanding objective in view between cues. A complete mail
   // counter alone can look like a frozen fight when a route stamp is missing.
   if(!this.watch&&g.nextStamp&&g.bossDead&&g.delivered===g.target&&!s.postmark?.bonus&&
      !w&&this.priority<9&&g.outcome==='playing'){
     const last=s.postmark.order.length-g.stamps===1
     this.signal(t('ส่งครบแล้ว · แตะ “','All delivered! Tap ')+words(g.nextStamp)+t('”','')+
       (last?t(' ตอนแถบเขียวเพื่อผ่าน',' on green to finish.'):t(' ตอนแถบเขียวเพื่อเก็บตรา',' on green for a stamp.')),s.limit,9,'tip')
   }
   const c=this.args.challenge
   if(this.plan){
     const next=this.plan[g.inputs.length]
     const text=this.inputMarker>=0?this.planHint:next?
       t('ปุ่มถัดไปใน ','Next tap in ')+Math.ceil((next[0]-g.tick)/HZ)+t(' วิ','s'):
       t('แตะครบแล้ว · ลุ้นผล','All tapped · Watch the finish')
     uiText($('battle-title'),text)
   }else if(c&&!g.nextStamp){
     const sent=c.splits.filter(tick=>tick<=g.tick).length
     const label=c.kind==='usage'&&!g.usedHelper?t('เรียกเพื่อนมาช่วย','Call helper'):c.label
     uiText($('battle-title'),label+(c.splits.length?' · '+t('เดิม ','Rival ')+sent+'/'+g.target:''))
   }
   $('alert').hidden=!guard
   if(guard){
     const left=w.endTick-g.tick,span=w.endTick-w.startTick
     const alt=w.counter>7&&g.wait[w.counter]===0?w.counter:null
     const choice=this.beat?words(this.beat.code):prompt?words(prompt):alt&&g.wait[7]===0&&!this.guided?words(7)+' / '+words(alt):words(alt&&g.wait[7]>0?alt:7)
     $('alert').classList.toggle('perfect',green)
     const hint=stamp?available?(w.nextCounter?t('โล่ก่อน รอบหน้าใช้ส่งด่วน','Guard first, Express next'):words(stamp)+t(' · รอสีเขียว',' · Wait for green')):g.wait[7]?t('โล่กำลังชาร์จ รอจังหวะถัดไป','Guard charging · Wait for next cue'):t('สกิลยังไม่พร้อม ใช้โล่ก่อน','Charging · Guard first'):w.nextCounter?t('โล่ก่อน รอบหน้าใช้ส่งด่วน','Guard first, Express next'):(w.boss===null&&!g.enemy?t('พายุ · ','Storm · '):'')+tr(w.name)+t(' • รอสีเขียว',' • Wait for green')
     const canUse=this.beat?this.beat.target&&g.wait[this.beat.code]===0:prompt?g.wait[prompt]===0:!!alt||g.wait[7]===0
     uiText($('alert-label'),this.plan?(this.inputMarker>=0?this.planHint:t('รอลูกศร','Wait for the arrow')):this.watch&&!this.watch.comparison?(green?t('ช่วงสะท้อน','Parry window'):tr(w.name)):
       green?(canUse?choice+t(' ตอนนี้!',' now!'):t('กำลังชาร์จสกิล','Skills charging')):this.beat?words(this.beat.code)+t(' · รอสีเขียว',' · Wait for green'):hint)
     uiText($('alert-time'),(Math.ceil(left*10/HZ)/10).toFixed(1))
     $('warn-tick').style.left=percent(1-left/span)
   }
   if(g.boss&&!g.bossDead&&g.boss.hp>0){
    $('boss').hidden=false
    uiText($('boss-name'),tr(g.boss.source.name))
    uiText($('boss-phase'),g.enraged?'!':g.boss.phase+'/3')
    measure($('boss-fill'),g.boss.hp/g.boss.maxHp)
   }else $('boss').hidden=true
   if(g.enemy){
     // Keep the player on the left in play, replay and results.
     uiText($('progress'),t('เรา ','Us ')+g.delivered+'/'+g.target)
     uiText($('rival-progress'),t('คู่แข่ง ','Rival ')+g.enemy.delivered+'/'+g.target)
     uiText($('hold-self'),bridgeClock(g.held))
     uiText($('hold-rival'),bridgeClock(g.enemy.held))
     $('hold-self').classList.toggle('holding',!!g.bridge)
     $('hold-rival').classList.toggle('holding',!!g.enemy.bridge)
   }else{
     uiText($('progress'),g.delivered+' / '+g.target)
     measure($('delivery'),g.delivered/g.target)
     uiText($('post-hp'),Math.ceil(g.hp)+' / '+g.maxHp)
     measure($('post-health'),g.hp/g.maxHp)
   }
   uiText($('clock'),tickText(Math.ceil(s.limit-g.tick/HZ)))
   uiText($('speed'),this.speed+'×')
   uiText($('energy'),Math.floor(g.energy));uiText($('capacity'),'/'+g.capacity)
   uiText($('income'),'Lv.'+g.income)
   uiText($('rate'),'+'+(g.rate*(g.bridge&&s.rule==='tide'?1.52:1)).toFixed(1)+t('/วิ','/s'))
   uiText($('drive-label'),g.enemy?(g.bridge?t('เราคุมกลาง','We hold mid'):g.enemy.bridge?t('คู่แข่งคุมกลาง','Rival holds mid'):t('ชิงสะพาน','Contest mid')):t('ระลอก ','Wave ')+g.wave+' / '+s.waves.length)
   measure($('energy-pip'),g.energy/g.capacity)
   this.weather()
   const list=controls(g)
   uiText($('boost-price'),g.income===MAX_INCOME?'MAX':list[6].cost)
   for(let i=0;i<this.refs.length;i++){
     const ref=this.refs[i]
     if(!ref)continue
     const {el,shade,num}=ref
     if(this.plan)el.disabled=i!==this.inputMarker
     if(i===11){
      el.classList.toggle('auto',g.auto);el.setAttribute('aria-pressed',g.auto?'true':'false')
      continue
     }
     const a=list[i],answer=guard&&(this.beat?i===this.beat.code&&this.beat.target:prompt?i===prompt:i===7||i===w.counter)
     const lit=!!green&&a.ready&&answer&&(!this.plan||this.inputMarker===i)
     el.classList.toggle('ready',a.ready)
     el.classList.toggle('lit-skill',lit)
     el.classList.toggle('armed',!!answer&&a.ready)
     if(i>=7)el.classList.toggle('stamp-next',g.nextStamp===i&&!guard)
     el.setAttribute('aria-disabled',el.disabled||!a.ready?'true':'false')
     const clock=a.wait>0
     const ratio=clock?a.wait/a.total:a.ready?0:1
     measureY(shade,ratio)
     uiText(num,clock?(a.wait<90?(Math.ceil(a.wait*10/HZ)/10).toFixed(1):Math.ceil(a.wait/HZ)):i===5&&g.usedHelper?'✓':'')
   }
   const xs=g.units.filter(u=>!u.sent&&u.hp>0)
   const front=Math.max(0,...xs.map(u=>u.side===1?u.x:0))
   const back=Math.min(1000,...xs.map(u=>u.side===-1?u.x:1000))
   $('ally-group').style.left=percent(front/1000)
   $('foe-group').style.left=percent(back/1000)
   this.scope()
 }
 weather(){
   const {stage:s,tick,bridge,enemy}=this.g
   const type=s.rule
   if(enemy||!['dawn','tide','wind','clock','shade','storm'].includes(type))return
   const at=tick%240,sec=tick%300
   const night=tick%600>=300,wind=at>=117,rush=tick>=240&&at<66
   const key=type==='dawn'?(night?'night':'day'):type==='wind'?(wind?'gust':'still'):type==='tide'?(bridge?'wave':'slow'):type==='clock'?(rush?'gear':'gear-off'):type
   const time=type==='dawn'?Math.ceil((300-sec)/HZ):type==='wind'?Math.ceil(((wind?240:117)-at)/HZ):type==='clock'?Math.ceil(((rush?66:240)-at)/HZ):0
   if(this.weatherKey===key&&this.weatherTime===time)return
   this.weatherKey=key;this.weatherTime=time
   const chip=$('rule-chip')
   const msg={
    night:t('กลางคืน ศัตรูวิ่งเร็ว','Night · fast foes'),day:t('กลางวัน ศัตรูมีเกราะ','Day · armor'),gust:t('ลมสวน','Headwind'),still:t('ลมสงบ','Calm'),
    wave:t('ยึดสะพาน เติมพลังเร็ว','Bridge held · energy boost'),slow:t('กลางสะพาน เดินช้า','High tide · slow bridge'),
    gear:t('ศัตรูเร่งฝีเท้า','Gear rush'), 'gear-off':t('เร่งใน','Rush in'),shade:t('อยู่ใกล้โล่เพื่อฝ่าหมอก','Hug a guard in fog'),storm:t('อย่าส่งชิดกัน พายุจะชิ่ง','Stagger to avoid lightning')
   }[key]
   $('weather').className='weather '+key
   chip.className='rule-chip '+key
   chip.hidden=false;uiText(chip,msg+(time?' · '+time+t(' วิ','s'):''))
 }
 scope(){
   const f=this.field
   if(!f.scale)return
   const r=f.width/2/f.scale
   const left=Math.max((f.focus-r)/1000,0),right=Math.min((f.focus+r)/1000,1)
   $('focus-window').style.left=percent(left);$('focus-window').style.width=percent(right-left)
   if(!S.prefs.calm)$('land').style.objectPosition=(20+f.focus*.06)+'% 58%'
 }
 tick(now){
  if(this.stopped)return
  const dt=Math.max(0,Math.min(100,now-this.last))
  this.last=now
  if(!this.pause&&!document.hidden){
    if(this.end){
     this.finalTime+=dt;this.field.draw(1,dt/1000)
     if(this.finalTime>(S.prefs.calm?130:this.g.outcome==='win'?1240:475)){
       this.finish();return
     }
    }else if(this.stop>0&&!S.prefs.calm){this.stop-=dt}
    else if(this.inputMarker===-1&&!this.raceReady){
     // Ease into the first green signals without changing a single simulation tick.
     const w=this.g.warning
     const teach=this.stampLesson&&w?.ink&&!w.perfect&&!w.stamped&&this.g.tick>=w.perfectTick-2
     this.at+=dt*HZ*.001*(teach?Math.min(this.speed,.48):this.speed)
     while(this.at>=1&&this.g.outcome==='playing'&&this.inputMarker===-1&&!this.beat?.finished){
      this.step();this.at--
     }
     this.at=Math.min(1,this.at)
     this.update()
     this.field.draw(this.at,dt/1000)
     if(this.beat?.finished){
       this.end=true;this.args.exercise.finish(this.beat);return
     }
     if(this.g.outcome!=='playing'){
       this.end=true;this.finalTime=0
       const won=this.g.outcome==='win'
       this.signal(won?t('ถึงมือผู้รับ!','Delivered!'):t('ลองแผนใหม่','Regroup'),5,11,won?'praise':'enemy')
       this.summary={g:this.g,res:result(this.g),tip:coach(this.g,this.args.challenge?.original?2:1),args:this.args}
       if(!this.watch&&!this.args.challenge&&!this.beat)handlers.get('settling')?.(this.summary)
     }
    }else{
      this.field.draw(1,dt/1000)
    }
  }
  this.raf=requestAnimationFrame(this.tick)
 }
 finish(){
   if(this.args.challenge?.report)return this.args.challenge.report(this.summary)
   if(this.args.challenge)return go('race-end',this.summary)
   if(this.watch){
    const ok=this.watch.result?.digest===result(this.g).digest
    dialog(this.watch.comparison?t('จบรอบซ้อม','Trial complete'):t('จบการเล่นซ้ำ','Replay complete'),html`<p>${ok?t('ผลตรงกับบันทึก','Match verified'):t('ผลต่างจากต้นฉบับ','Replay differs from original')} · ${result(this.g).digest}</p>${button('replay-back',t('กลับ','Back'),'gold','replay')}`,'',()=>execute('replay-back'))
   }else go('result',this.summary)
 }
 toggleSpeed(){
   const speeds=[1,1.5,2,.5]
   this.speed=speeds[(speeds.indexOf(this.speed)+1)%speeds.length]
   if(!S.leaveShow&&!this.beat){S.prefs[this.watch?'replaySpeed':'speed']=this.speed;save('settings',S.prefs)}
   this.update(true)
 }
 pauseGame(){
   if(this.pause||this.end)return
   this.pause=true
   sound.pause(true)
   const details=skillInfo()
   if(this.args.challenge?.express&&this.g.helper)details[0]=t('ผู้ช่วย USDT ฟรีหนึ่งครั้งต่อรอบ','One free USDT helper per round.')
   dialog(t('พักเที่ยวบิน','Paused'),html`<div class="row">${button('close',t('บินต่อ','Resume'),'gold grow','play')}${button('leave',t('ออก','Leave'),'','home')}</div>
    ${!this.watch?button('restart',t('เริ่มใหม่','Restart'),'frost','replay'):''}
    <p>${this.g.enemy?t('ใครส่งครบ 5 ฉบับก่อนชนะ หมดเวลาให้ดูจำนวนจดหมาย แล้วเทียบเวลาคุมสะพาน ถ้ายังเสมอ ฝ่ายรับชนะ','First to 5 wins. At timeout, compare letters, then time holding the bridge. Exact ties go to the defender.'):t('แตะผู้ส่งสารเพื่อส่งจดหมาย รักษาฐานไว้จนส่งครบ ถ้ามีบอสต้องหยุดบอสด้วย','Tap couriers to deliver mail. Protect home, deliver the target and stop any boss.')}</p>
    ${this.g.stage.postmark?html`<h3>${t('ตราผ่านทาง','Route stamps')} · ${this.g.stamps}/${this.g.stage.postmark.order.length}</h3>
    <b>${this.g.stage.postmark.order.map(words).join(' → ')}</b>
    <p>${t('เก็บสกิลไว้ให้พร้อมก่อนสัญญาณมา แล้วแตะตอนแถบเขียว ถ้าสกิลยังไม่พร้อม ใช้โล่ป้องกันแล้วรอรอบหน้า','Keep the named skill ready before the warning. Tap on green. If it is charging, Guard now and collect the stamp next time.')}</p>
    ${this.g.nextStamp?html`<p>${t('รอบนี้ถ้ามี','Keep a')} ${tr(ROLES[this.g.stage.counters[this.g.stamps]].name)} ${t('ในสนามตอนเก็บตรา ทีมจะวิ่งเร็วขึ้น 3 วิ','on the field for a 3s team speed boost.')}</p>`:''}`:''}
    ${toggle('muted',t('ปิดเสียง','Mute'))}${toggle('calm',t('ลดภาพเคลื่อนไหว','Reduce motion'))}
    ${line()}<h3>${tr(this.g.stage.ruleName)}</h3><p>${tr(this.g.stage.desc)}</p><p>${tr(this.g.stage.hint)}</p>
    ${line()}${details.map((v,i)=>i===0&&!this.g.helper?'':html`<div class="flex">${icon(marks[i])}<p><b>${words(i+5)} · ${keymap[i+5].toUpperCase()}</b> ${v}</p></div>`).join('')}
    <p class="small muted">1–5 · ${t('ส่งคน','Dispatch')} &nbsp; A · ${t('ออโต้','Auto')} &nbsp; X · ${t('ความเร็ว','Speed')} &nbsp; Esc · ${t('พัก','Pause')}</p>`,'',()=>{this.pause=false;this.last=performance.now();sound.pause(false)})
 }
}
function measureY(el,r){const value='scaleY('+r+')';if(el.style.transform!==value)el.style.transform=value}
view('flight',args=>{
 const f=S.flying=new Flight(args)
 if(args.spotlight&&S.leaveShow&&!f.watch){
   for(const key of [6,1,11])f.do(key)
   f.signal(t('ออโต้ส่งคนให้ คุณกดสกิลเอง','Auto deploys. You time skills.'),3.4,3)
   const lineup=document.createElement('small')
   lineup.className='learn-goal'
   lineup.textContent=t('12–15 · เปลี่ยนเป็นทีมตัวอย่าง','12–15 · Switched to a demo team')
   $('signal').prepend(lineup)
 }
 teardown(()=>f.dispose())
})
on('act',id=>S.flying?.do(+id))
on('pause',()=>S.flying?.pauseGame())
on('speed',()=>S.flying?.toggleSpeed())
on('zoom',()=>{
 const f=S.flying?.field
 if(!f)return
 f.goal=1-f.goal;f.locked=0
 uiText($('zoom-label'),f.goal?t('ตามทีม','Follow'):t('ทั้งเลน','Full lane'))
})
on('leave',()=>{
 const f=S.flying
 if(f?.watch)return execute('replay-back')
 if(f?.args.challenge)return go(...f.args.challenge.back)
 if(f?.args.exercise)return f.args.exercise.back()
 go(f?.g.stage.mode==='arena'?'arena':'home')
})
on('restart',()=>{
 const f=S.flying
 if(f&&!f.watch)go('flight',{...f.args,tutorial:false,forge:false})
})
on('key',e=>{
 if(S.view!=='flight'||!S.flying)return
 const key=e.key.toLowerCase()
 if(key==='escape'||(key===' '&&e.target.tagName!=='BUTTON')){e.preventDefault();S.flying.pauseGame();return true}
 if(key==='x'){e.preventDefault();S.flying.toggleSpeed();return true}
 if(key==='z'){e.preventDefault();execute('zoom');return true}
 const index=keymap.indexOf(key)
 if(index>=0){e.preventDefault();S.flying.do(index);return true}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.flying&&!popup.open)S.flying.pauseGame()})

