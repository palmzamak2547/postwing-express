// Shared simulation. No timers, DOM, wall clock, network or global random state.
import { stageHint } from './stages.js'
import { HZ, text, ROLES } from './battle/catalog.js'
import { COUNTER_NAMES } from './battle/world.js'
import { MAX_LOG, createBattle, checkOutcome, tickSide } from './battle/state.js'
import { lineState, updateActors } from './battle/combat.js'
import { act, think, waves, threats } from './battle/orders.js'
export { HZ, ROLES, TALENTS, LEADERS, BONDS, baseStats, bonuses } from './battle/catalog.js'
export { MAX_LOG, MAX_INCOME, createBattle, controls, drain } from './battle/state.js'
export { act, readHabits, warningFraction } from './battle/orders.js'

export function step(g,n=1) {
  if(!Number.isInteger(n)||n<0)throw new TypeError('whole simulation ticks required')
  while(n-->0&&g.outcome==='playing'){
    if(!g.enemy)waves(g)
    lineState(g)
    if(g.auto)think(g)
    if(g.enemy)think(g,g.enemy)
    threats(g)
    if(g.hp>0)updateActors(g)
    tickSide(g,g)
    if(g.enemy)tickSide(g,g.enemy)
    g.tick++
    checkOutcome(g)
  }
  return g
}

// FNV is a replay diagnostic only. Signed settlements must bind a cryptographic
// digest of the authoritative, immutable config, accepted log and computed result.
function checksum(g) {
  const s=g.stage
  let h=2166136261
  const add=x=>{
    const value=String(x)
    for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619)
    h=Math.imul(h^255,16777619)
  }
  for(const v of [s.id,s.mode,s.tier,s.variant,g.seed,g.tick,g.rng,g.hp,g.seal,g.outcome,g.practice,g.style,g.held,g.enemy?.held])add(v)
  for(const u of [...g.team,...(g.enemy?.team??[]),...(g.helper?[g.helper]:[])]) {
    for(const v of [u.id,u.role,u.skill,u.hp,u.atk,u.speed,u.range,u.period,u.cost,u.cd,u.rank,u.evolved])add(v)
  }
  for(const pair of g.inputs){add(pair[0]);add(pair[1])}
  if(s.postmark)for(const v of [s.postmark.v,g.stamps,g.nextStamp])add(v)
  for(const n of Object.values(g.stats))add(n)
  return (h>>>0).toString(16).padStart(8,'0')
}
export function scoreDetails(g){
  const s=g.stage,stats=g.stats,win=g.outcome==='win',hp=g.hp/g.maxHp
  const goals=[win,win&&g.tick<=s.par*HZ,win&&hp>=[.75,.88,.97][s.tier]&&(!s.postmark?.bonus||!g.nextStamp)]
  const stars=goals.filter(Boolean).length
  const parts={
    victory:win?1000:0,
    time:Math.max(0,s.limit-Math.ceil(g.tick/HZ))*5,
    home:hp*370,parries:stats.perfect*135,foes:stats.kills*16,
    mail:g.delivered*180,combo:stats.bestStreak*25,raid:s.mode==='raid'?stats.damage*.22:0,
    mastery:s.postmark&&win?(stars-1)*600:0
  }
  const score=Math.round(Object.values(parts).reduce((a,b)=>a+b,0))
  // Round once for the original receipt format. Allocate any fractional
  // raid damage against home so the displayed rows always add up.
  const raw=parts.home+parts.raid
  parts.raid=Math.round(parts.raid)
  parts.home=Math.round(raw)-parts.raid
  return {parts,score,stars,goals}
}
export function result(g) {
  const s=g.stage
  const stats=g.stats
  const {score,stars,goals}=scoreDetails(g)
  return {
    outcome:g.outcome,stars,goals,ticks:g.tick,hp:g.hp,seal:g.seal,delivered:g.delivered,
    kills:stats.kills,perfect:stats.perfect,score,reason:g.reason,digest:checksum(g),stats:{...stats},
    held:g.held,rivalHeld:g.enemy?.held??0,rivalDelivered:g.enemy?.delivered??0
  }
}
export function replay(config,inputs) {
  if(!Array.isArray(inputs)||inputs.length>MAX_LOG)throw new TypeError('invalid log size')
  const g=createBattle(config)
  g.silent=true
  const end=g.stage.limit*HZ
  for(const command of inputs) {
    if(!Array.isArray(command)||command.length!==2)throw new TypeError('expected tick and command')
    const [tick,code]=command
    if(!Number.isInteger(tick)||tick<g.tick||tick>=end)throw new RangeError('invalid input time')
    step(g,tick-g.tick)
    if(!act(g,code))throw new Error('impossible battle command')
  }
  return step(g,end-g.tick)
}

export function coach(g,places=1) {
  const a=g.stats
  const seconds=(g.tick/HZ).toFixed(places)
  const first=Math.floor(a.firstHit/HZ)
  const team=g.team||[],pick=role=>team.find(u=>u.role===role)
  const guard=pick('guard'),runner=pick('runner'),ace=pick('ace'),area=pick('area')
  const unit=(u,lang)=>(u.name?.[lang]||ROLES[u.role].name[lang])+(lang==='th'?' ช่อง ':' in slot ')+(team.indexOf(u)+1)
  const lead=guard||team.slice().sort((a,b)=>b.hp-a.hp)[0]
  const dash=runner||team.slice().sort((a,b)=>b.speed-a.speed)[0]
  if(g.outcome==='playing')return stageHint(g.stage)
  if(g.enemy&&g.reason==='bridge'){
    const heldLonger=g.held>g.enemy.held,draw=g.held===g.enemy.held
    if(draw&&!runner)return text(
      'ส่งได้เท่ากันและยึดสะพานนานเท่ากัน ฝ่ายรับจึงชนะ ลองส่ง'+unit(dash,'th'),
      'The defender wins an exact tie. Deploy '+unit(dash,'en')+'.')
    if(!draw&&!heldLonger&&!guard)return text(
      'ส่งได้เท่ากัน แต่คู่แข่งยึดสะพานนานกว่า ลองเพิ่มโล่หน้าแล้วส่งลงสนามก่อน',
      'You tied on letters but lost the bridge. Add a guard to hold it longer.')
    return draw?text('ส่งได้เท่ากันและยึดสะพานนานเท่ากัน ฝ่ายรับจึงชนะ ลองส่งสายลมกรดก่อน','The defender wins an exact tie. Deploy a runner first.'):heldLonger?
      text('ส่งเท่ากัน แต่ทีมเราคุมกลางสะพานได้นานกว่า รักษาแนวไว้ได้ดีมาก','Tied on letters. Your team held the bridge longer and won.'):
      text('คู่แข่งยึดสะพานนานกว่า รอบหน้าลองส่งสายโล่หน้าไปยึดสะพาน','Your rival held the bridge longer. Deploy a guard to hold the middle.')
  }
  if(g.outcome==='win'){
    if(g.stage.postmark?.bonus&&g.nextStamp){
      const skill=COUNTER_NAMES[g.nextStamp]??text('กางโล่','Guard')
      return text('ส่งครบแล้ว! รอบหน้าลองเก็บสกิล “'+skill.th+'” ไว้กดตอนแถบเขียว เพื่อเก็บตราให้ได้ดาวดวงที่สาม',
        'Next time, tap '+skill.en+' when the bar turns green to earn a stamp for your third star.')
    }
    if(!g.enemy&&g.tick>g.stage.par*HZ&&(!runner||!guard))return text(
      'ใช้เวลา '+seconds+' วิ พอทางโล่งให้ส่ง'+unit(dash,'th')+' ให้ทัน '+g.stage.par+' วิ',
      'Delivered in '+seconds+'s. Send '+unit(dash,'en')+' through the gap to beat '+g.stage.par+'s.')
    if(!g.enemy&&g.tick>g.stage.par*HZ)return text(
      'ใช้เวลา '+seconds+' วิ ลองส่งสายลมกรดตามหลังโล่หน้าให้ทัน '+g.stage.par+' วิ',
      'Delivered in '+seconds+'s. Deploy a runner behind a guard to finish in '+g.stage.par+'s.')
    if(a.perfect>0)return text(
      'สะท้อนได้ '+a.perfect+' ครั้ง! ใช้พลังงานที่ได้คืนส่งตัวละครต่อได้เลย',
      a.perfect+' perfect block'+(a.perfect===1?'':'s')+'! Use the extra Energy to deploy another courier.')
    if(g.stage.id===0&&g.stage.mode==='campaign'&&a.missed>0)return text(
      'ส่งครบแล้ว! รอบหน้าลองกดกางโล่ตอนแถบเป็นสีเขียว เพื่อสะท้อนการโจมตี',
      'All delivered! Next time, tap Guard when the bar turns green to reflect the attack.')
    if(g.hp<g.maxHp*.75)return text(
      'ฐานเสียพลังไป '+a.baseDamage+' หน่วย กดรักษาเพื่อซ่อมฐานก่อนส่งฉบับสุดท้าย',
      'Your base lost '+a.baseDamage+' HP. Tap Heal before the final delivery.')
    return text('ส่งสำเร็จ '+g.delivered+' ฉบับ ใน '+seconds+' วิ ลองทุบสถิติอีกครั้ง!',
      g.delivered+' letters in '+seconds+'s. Can you trim another second?')
  }
  const danger=a.warningHits>0&&a.missed>0&&a.warningHits>=Math.max(g.maxHp*.22,a.baseDamage-a.warningHits)
  if(danger&&g.nextStamp){
    const key=COUNTER_NAMES[g.nextStamp]??text('กางโล่','Guard')
    return text('พลาด '+a.missed+' จังหวะ ฐานเสียพลัง '+a.warningHits+' หน่วย เก็บ “'+key.th+'” ไว้กดตอนแถบสีเขียวเพื่อเก็บตรา',
      'Your base lost '+a.warningHits+' HP to missed blocks. Tap '+key.en+' when the bar turns green for the next stamp.')
  }
  if(!a.deploys||a.firstDeploy>6*HZ){
    // Even a custom squad with no runner or no guard gets a playable opener.
    const options=[a.air>0&&ace,runner,pick('medic'),area,ace,pick('trick'),...team]
    const second=options.find(u=>u&&u!==lead)
    const late=a.deploys?Math.floor(a.firstDeploy/HZ):0
    return text((late?'ส่งตัวแรกตอน '+late+' วิ ช้าไปนิด':'ยังไม่ได้ส่งตัวละครลงสนาม')+' ลองเริ่มด้วย'+unit(lead,'th')+' แล้วส่ง'+unit(second,'th')+' ตาม',
      (late?'First deployment at '+late+'s.':'No couriers deployed.')+' Deploy '+unit(lead,'en')+', then '+unit(second,'en')+'.')
  }
  if(g.nextStamp&&(g.delivered===g.target||g.reason==='clock'&&g.stats.missed||g.stats.perfect>0&&g.stats.perfect>g.stamps)){
    const skill=COUNTER_NAMES[g.nextStamp]??text('กางโล่','Guard')
    const count=g.stamps+'/'+g.stage.postmark.order.length
    return text('เก็บตราได้ '+count+' ดวง คราวหน้าเก็บสกิล “'+skill.th+'” ไว้กดตอนแถบสีเขียว',
      count+' stamps. Tap '+skill.en+' when the bar turns green to earn the next stamp.')
  }
  if(a.air>g.maxHp*.16&&a.air>=a.warningHits){
    const sky=ace||team.find(u=>u.skill==='dive')
    return sky?text(
      'ศัตรูที่บินได้ทำให้ฐานเสียพลัง '+a.air+' หน่วย ส่ง'+unit(sky,'th')+' ดักไว้ หรือใช้สกิลส่งด่วน',
      'Flying enemies cost your base '+a.air+' HP. Send '+unit(sky,'en')+' or save Express.'):text(
      'ศัตรูที่บินได้ทำให้ฐานเสียพลัง '+a.air+' หน่วย ลองเพิ่มตาเหยี่ยวในทีม หรือใช้สกิลส่งด่วน',
      'Flying enemies cost your base '+a.air+' HP. Add an ace to your team or use Express.')
  }
  if(a.missed>0&&a.warningHits>g.maxHp*.22)return text(
    'พลาดไป '+a.missed+' ครั้ง พอแถบเป็นสีเขียว ให้กดกางโล่หรือสกิลที่สว่างเพื่อสะท้อนกลับ',
    a.missed+' missed. Tap Guard or the glowing skill when the bar turns green.')
  if(g.enemy&&g.enemy.delivered>g.delivered&&(!guard||!area))return text(
    'อีกทีมส่งได้ '+g.enemy.delivered+' ฉบับ ส่ง'+unit(lead,'th')+' ไปยึดสะพานก่อน',
    'They delivered '+g.enemy.delivered+'. Hold the bridge with '+unit(lead,'en')+' before rushing.')
  if(g.enemy && g.enemy.delivered>g.delivered)return text(
    'อีกทีมส่งได้ '+g.enemy.delivered+' ฉบับ ลองส่งสายโล่หน้าก่อน ตามด้วยสายกวาดกลุ่ม',
    'They delivered '+g.enemy.delivered+'. Deploy a guard, then a sweeper.')
  if(g.stage.mode==='campaign'&&!g.nextStamp&&a.perfect&&a.breaches&&a.baseDamage>a.warningHits*2&&g.held<.24*g.tick){
    const time=(g.held/HZ).toFixed(1)
    const th='สะท้อน '+a.perfect+' ครั้ง แต่คุมสะพานได้ '+time+' วิ '
    const en=a.perfect+' perfect block'+(a.perfect===1?'':'s')+'. Bridge held for '+time+'s. '
    const role=k=>g.team.some(u=>u.role===k)
    if(!role('guard'))return text(th+'ลองเพิ่มโล่หน้ามายืนรับแรงปะทะ',en+'Add a guard to protect the team.')
    if(!role('medic'))return text(th+'เพิ่มหน่วยพยาบาลเพื่อให้โล่หน้าได้รับการรักษาเพิ่ม 35%',en+'Pair your guard with a medic for 35% more healing.')
    if(g.team[0].role!=='guard')return text(th+'วางโล่หน้าไว้ช่องแรกเพื่อเพิ่มพลังชีวิตทั้งทีม 12%',en+'Move your guard to slot 1 for 12% more team health.')
    if(!role('trick'))return text(th+'ลองเพิ่มนักพลิกเกมในทีมเพื่อทลายเกราะ',en+'Add a trickster to pierce armor behind your guard.')
    if(!role('area'))return text(th+'เพิ่มสายกวาดกลุ่มเพื่อโจมตีศัตรูที่ติดสถานะช้าได้แรงขึ้น 25%',en+'Add a sweeper to deal 25% more damage to slowed enemies.')
    return text(th+'ส่งโล่หน้าก่อน ตามด้วยสายกวาดกลุ่มและหน่วยพยาบาล',en+'Deploy a guard first, then a sweeper and a medic.')
  }
  if(g.reason==='clock'&&g.stage.urgent)return text(
    'หมดเวลา ขาดอีก '+g.seal+' ฉบับ '+(runner?'ส่ง'+unit(runner,'th')+' ตอนทางโล่ง':'ลองเพิ่มสายลมกรดในทีม')+' เพื่อส่งครั้งละ 2 ฉบับ',
    'You needed '+g.seal+' more letter'+(g.seal===1?'':'s')+'. '+(runner?'Send '+unit(runner,'en')+' through a gap':'Add a runner to your team')+' to deliver two at a time.')
  if(a.capped>5*HZ)return text(
    'พลังงานเต็มอยู่ '+Math.floor(a.capped/HZ)+' วิ ลองส่งตัวละครหรือกดเร่งพลังก่อนพลังงานเต็ม',
    'Energy was full for '+Math.floor(a.capped/HZ)+'s. Deploy a courier or tap Boost.')
  if(g.reason==='clock')return text(
    'เหลืออีก '+g.seal+' ฉบับ กดเร่งพลังตั้งแต่ต้นเกม แล้วส่ง'+unit(dash,'th')+' ตอนทางโล่ง',
    g.seal+' letter'+(g.seal===1?'':'s')+' short. Tap Boost early, then deploy '+unit(dash,'en')+' through the opening.')
  if(first>=0&&first<10)return text(
    'ฐานถูกโจมตีตั้งแต่วินาทีที่ '+first+' ลองส่ง'+unit(lead,'th')+' ก่อนกดเร่งพลัง',
    'Your base took a hit at '+first+'s. Deploy '+unit(lead,'en')+' before using Boost.')
  return text('ตัวละครหมดแรง '+a.lost+' ตัว '+stageHint(g.stage).th,
    a.lost+' courier'+(a.lost===1?'':'s')+' fell. '+stageHint(g.stage).en)
}
