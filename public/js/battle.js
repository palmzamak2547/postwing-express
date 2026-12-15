// Shared simulation. No timers, DOM, wall clock, network or global random state.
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
  if(g.outcome==='playing')return g.stage.hint
  if(g.enemy&&g.reason==='bridge'){
    const heldLonger=g.held>g.enemy.held,draw=g.held===g.enemy.held
    if(draw&&!runner)return text(
      'เสมอทั้งจดหมายและเวลาคุมสะพาน ฝ่ายรับชนะ ลองเปิดด้วย'+unit(dash,'th'),
      'An exact tie goes to the defense. Open with '+unit(dash,'en')+'.')
    if(!draw&&!heldLonger&&!guard)return text(
      'ส่งได้เท่ากัน คู่แข่งยึดกลางนานกว่า ลองเพิ่มโล่หน้าในทีมเพื่อยึดสะพานแต่ต้น',
      'Level on letters. Add a guard to your squad and take the bridge early.')
    return draw?text('ส่งได้เท่ากัน คุมสะพานเท่ากัน ฝ่ายรับจึงชนะ ลองส่งลมกรดออกนำ','Letters and hold time tied. The defense wins the tie. Open with a runner.'):heldLonger?
      text('ส่งเท่ากัน แต่ทีมเราคุมกลางสะพานได้นานกว่า รักษาแนวไว้ได้ดีมาก','Tied on letters. Your team held the bridge longer and won.'):
      text('ส่งได้เท่ากัน แต่คู่แข่งยึดกลางได้นานกว่า ส่งโล่ไปคุมทางไว้','Tied on letters. The rival held the bridge longer. Send a guard to hold the middle.')
  }
  if(g.outcome==='win'){
    if(g.stage.postmark?.bonus&&g.nextStamp){
      const skill=COUNTER_NAMES[g.nextStamp]??text('กางโล่','Guard')
      return text('ส่งถึงแล้ว! รอบหน้าลองเก็บ “'+skill.th+'” ไว้แตะตอนแถบเขียว รับตราเพื่อลุ้นดาวดวงที่สาม',
        'Delivered! Save '+skill.en+' for green next time. A stamp helps earn the third star.')
    }
    if(!g.enemy&&g.tick>g.stage.par*HZ&&(!runner||!guard))return text(
      'ถึงใน '+seconds+' วิ พอแนวเปิด ส่ง'+unit(dash,'th')+' ให้ทัน '+g.stage.par+' วิ',
      'Delivered in '+seconds+'s. Send '+unit(dash,'en')+' through the gap to beat '+g.stage.par+'s.')
    if(!g.enemy&&g.tick>g.stage.par*HZ)return text(
      'ถึงใน '+seconds+' วิ ลองส่งลมกรดแทรกหลังแนวโล่ให้ทัน '+g.stage.par+' วิ',
      'Delivered in '+seconds+'s. Slip a runner behind a guard to beat '+g.stage.par+'s.')
    if(a.perfect>0)return text(
      'สะท้อนได้ '+a.perfect+' ครั้ง! ใช้พลังที่ได้คืนส่งคนต่อทันที',
      a.perfect+' perfect block'+(a.perfect===1?'':'s')+'! Spend the recovered energy on a follow-up.')
    if(g.stage.id===0&&g.stage.mode==='campaign'&&a.missed>0)return text(
      'ส่งครบแล้ว! รอบหน้าลองสะท้อนให้ได้ 1 ครั้ง แตะโล่ตอนแถบเป็นสีเขียว',
      'All delivered! Try one perfect block next time. Tap Guard when the bar turns green.')
    if(g.hp<g.maxHp*.75)return text(
      'ฐานโดนไป '+a.baseDamage+' หน่วย เก็บสกิลรักษาไว้ซ่อมก่อนส่งฉบับสุดท้าย',
      'Home took '+a.baseDamage+' damage. Save a heal before the final delivery.')
    return text('ส่งสำเร็จ '+g.delivered+' ฉบับ ใน '+seconds+' วิ ลองทุบสถิติอีกครั้ง!',
      g.delivered+' letters in '+seconds+'s. Can you trim another second?')
  }
  const danger=a.warningHits>0&&a.missed>0&&a.warningHits>=Math.max(g.maxHp*.22,a.baseDamage-a.warningHits)
  if(danger&&g.nextStamp){
    const key=COUNTER_NAMES[g.nextStamp]??text('กางโล่','Guard')
    return text('พลาด '+a.missed+' จังหวะ ฐานเสีย '+a.warningHits+' หน่วย เก็บ “'+key.th+'” ไว้แตะตอนแถบเขียวเพื่อรับตรา',
      'Missed '+a.missed+'. Warnings cost '+a.warningHits+' HP. Save '+key.en+' for green to get the next stamp.')
  }
  if(!a.deploys||a.firstDeploy>6*HZ){
    // Even a custom squad with no runner or no guard gets a playable opener.
    const options=[a.air>0&&ace,runner,pick('medic'),area,ace,pick('trick'),...team]
    const second=options.find(u=>u&&u!==lead)
    const late=a.deploys?Math.floor(a.firstDeploy/HZ):0
    return text((late?'ส่งตัวแรกตอน '+late+' วิ ช้าไปนิด':'ยังไม่ได้ส่งใคร')+' ลองเปิดด้วย'+unit(lead,'th')+' แล้วส่ง'+unit(second,'th')+' ตาม',
      (late?'First dispatch at '+late+'s.':'No couriers deployed.')+' Open with '+unit(lead,'en')+', then '+unit(second,'en')+'.')
  }
  if(g.nextStamp&&(g.delivered===g.target||g.reason==='clock'&&g.stats.missed||g.stats.perfect>0&&g.stats.perfect>g.stamps)){
    const skill=COUNTER_NAMES[g.nextStamp]??text('กางโล่','Guard')
    const count=g.stamps+'/'+g.stage.postmark.order.length
    return text('เก็บตราได้ '+count+' ดวง รอแถบเขียวแล้วแตะ “'+skill.th+'” เก็บสกิลนี้ไว้ก่อน',
      count+' stamps. Save '+skill.en+' for the green signal to earn the next one.')
  }
  if(a.air>g.maxHp*.16&&a.air>=a.warningHits){
    const sky=ace||team.find(u=>u.skill==='dive')
    return sky?text(
      'ตัวบินตีฐานไป '+a.air+' หน่วย ส่ง'+unit(sky,'th')+' ดัก หรือเก็บส่งด่วนไว้รับมือ',
      'Flyers dealt '+a.air+' to home. Send '+unit(sky,'en')+' or save Express.'):text(
      'ตัวบินตีฐานไป '+a.air+' หน่วย ลองเพิ่มตาเหยี่ยวในทีม หรือเก็บส่งด่วนไว้รับมือ',
      'Flyers dealt '+a.air+' to home. Add an ace to your squad or save Express.')
  }
  if(a.missed>0&&a.warningHits>g.maxHp*.22)return text(
    'พลาดไป '+a.missed+' ครั้ง แตะโล่หรือสกิลที่สว่างตอนแถบเขียวเพื่อสะท้อนกลับ',
    a.missed+' missed. Tap Guard or the lit counter on green to reflect.')
  if(g.enemy&&g.enemy.delivered>g.delivered&&(!guard||!area))return text(
    'อีกทีมส่งได้ '+g.enemy.delivered+' ฉบับ ส่ง'+unit(lead,'th')+' ยึดสะพานก่อนเร่งส่ง',
    'They delivered '+g.enemy.delivered+'. Hold the bridge with '+unit(lead,'en')+' before rushing.')
  if(g.enemy && g.enemy.delivered>g.delivered)return text(
    'อีกทีมส่งได้ '+g.enemy.delivered+' ฉบับ ลองวางโล่หน้าตัวกวาดกลุ่มก่อนเร่งส่ง',
    'They delivered '+g.enemy.delivered+'. Set up a guard and a sweeper before rushing.')
  if(g.stage.mode==='campaign'&&!g.nextStamp&&a.perfect&&a.breaches&&a.baseDamage>a.warningHits*2&&g.held<.24*g.tick){
    const time=(g.held/HZ).toFixed(1)
    const th='สะท้อน '+a.perfect+' ครั้ง แต่คุมสะพานได้ '+time+' วิ '
    const en=a.perfect+' parries. Bridge held for '+time+'s. '
    const role=k=>g.team.some(u=>u.role===k)
    if(!role('guard'))return text(th+'ลองเพิ่มโล่หน้ามายืนรับแรงปะทะ',en+'Add a guard to anchor the front line.')
    if(!role('medic'))return text(th+'ลองเพิ่มหน่วยพยาบาล โล่หน้าจะรับการรักษาเพิ่ม 35%',en+'Pair your guard with a medic for 35% more healing.')
    if(g.team[0].role!=='guard')return text(th+'ลองให้โล่หน้านำทีม เพิ่มพลังชีวิต 12%',en+'Move your guard to slot 1 for 12% more team health.')
    if(!role('trick'))return text(th+'ลองเพิ่มนักพลิกเกมในทีมเพื่อทลายเกราะ',en+'Add a trickster to pierce armor behind your guard.')
    if(!role('area'))return text(th+'ลองเพิ่มสายกวาดกลุ่มคู่กับนักพลิกเกมเพื่อชะลอศัตรู',en+'Add a sweeper alongside your trickster to slow the crowd.')
    return text(th+'รอให้โล่รับแรงก่อน ส่งกวาดกลุ่มแล้วเสริมพยาบาล',en+'Let the guard take point. Follow with a sweeper and a medic.')
  }
  if(g.reason==='clock'&&g.stage.urgent)return text(
    'ตกเที่ยวสุดท้าย ขาด '+g.seal+' ฉบับ '+(runner?'ส่ง'+unit(runner,'th')+' ตอนแนวเปิด':'ลองเพิ่มลมกรดในทีม')+' เพื่อส่งครั้งละ 2 ฉบับ',
    'Missed by '+g.seal+' letters. '+(runner?'Send '+unit(runner,'en')+' through a gap':'Add a runner to your squad')+' to deliver two at a time.')
  if(a.capped>5*HZ)return text(
    'พลังเต็มค้าง '+Math.floor(a.capped/HZ)+' วิ ลงคนหรืออัปพลังทันทีที่พร้อม',
    'Energy sat full for '+Math.floor(a.capped/HZ)+'s. Dispatch or upgrade income.')
  if(g.reason==='clock')return text(
    'เหลืออีก '+g.seal+' ฉบับ อัปพลังช่วงต้น แล้วส่ง'+unit(dash,'th')+' ตอนแนวเปิด',
    g.seal+' letters short. Invest early, then send '+unit(dash,'en')+' through the opening.')
  if(first>=0&&first<10)return text(
    'ฐานโดนตั้งแต่วินาทีที่ '+first+' ลองส่ง'+unit(lead,'th')+' ก่อนอัปพลัง',
    'First breach at '+first+'s. Send '+unit(lead,'en')+' before investing.')
  return text('เสียคนส่งไป '+a.lost+' คน '+g.stage.hint.th,
    a.lost+' couriers fell. '+g.stage.hint.en)
}
