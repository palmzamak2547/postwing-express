import { ISLANDS, ENEMIES, BOSSES, COUNTER_NAMES } from './battle/world.js'
import { LETTERS } from './battle/letters.js'
import { HZ, text, ARENA_ENGINE_VERSION } from './battle/catalog.js'
export { ISLANDS, ENEMIES, BOSSES } from './battle/world.js'

export const MODES = ['campaign','tower','raid','daily','weekly','event','arena']
export const ROUTES = LETTERS.length * 15
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
const positions = [
  [0, 6, 12, 19, 26, 35, 45],
  [0, 5.7, 11.8, 18, 24.7, 33, 41],
  [0, 4.9, 11.2, 17.4, 25, 32, 40],
  [0, 7.1, 13.5, 19.8, 27.3, 35, 44],
  [0, 5.4, 12.9, 20.2, 25.2, 31, 40]
]
// Relative weight per threat and per stage interval. Storm remixes carry more
// bodies and elites, so their individual weights do not simply stack multipliers.
const weights=[
  [1,1.24,1.33,1.32,1.37,1.36,1.40,1.20,1.51,1.54,1.40,1.12],
  [1,1.25,1.33,1.24,1.33,1.32,1.35,1.16,1.46,1.42,1.34,1.08],
  [1,1.25,1.30,1.17,1.22,1.18,1.24,1.09,1.35,1.32,1.22,1.01]
]
const routePar=[31,33,31,41,38,39,39,45,33,35,40,49]
// Last departures. Runners hand over two letters on these routes. Other roles
// can still meet the closing time by investing early and holding the crossing.
const departures={
  22:[45,51,57], 38:[40,47,53], 56:[43,47,53], 62:[51,58,67],
  80:[49,55,61], 95:[51,65,73], 107:[44,51,59], 112:[49,55,73],
  121:[45,56,63], 128:[44,57,69], 141:[52,57,67], 148:[54,62,71],
  161:[56,61,68], 176:[57,64,72]
}
const counterText = {
  guard:text('ส่งโล่รับมือพวกพุ่งชน','Lead with a guard against rushers.'),
  medic:text('เติมหมอคอยพยุงแนวหน้า','Use a medic to sustain the line.'),
  runner:text('เร่งลมกรดไปถึงตัวไกล','Rush ranged foes with a runner.'),
  ace:text('ส่งตาเหยี่ยวดักตัวบิน','Use an ace to intercept flyers.'),
  area:text('กวาดฝูงก่อนจะถึงฐาน','Sweep crowds before they reach home.'),
  trick:text('นักพลิกเกมช่วยเจาะเกราะ','Bring a trickster through armor.')
}
// Express tickets commit to the whole stage, including the original wording.
// Translate briefing copy at display time, keeping saved and signed stages intact.
const counterTips = {
  guard:'ส่งตัวละครสายโล่หน้าไปรับการโจมตี',
  medic:'ส่งหน่วยพยาบาลไปรักษาทีมแนวหน้า',
  runner:'ส่งสายลมกรดไปจัดการศัตรูที่ยิงไกล',
  ace:'ใช้ตาเหยี่ยวจัดการศัตรูที่บินได้',
  area:'ใช้ตัวละครสายกวาดกลุ่มโจมตีหลายตัวพร้อมกัน',
  trick:'ใช้นักพลิกเกมเจาะเกราะศัตรู'
}
const ruleDetails = {
  sun:'ตัวละครจะวิ่งเร็วขึ้นเมื่อผ่านครึ่งทาง',
  tide:'ทุกคนเดินช้าลงกลางสะพาน ยึดสะพานไว้เพื่อฟื้นพลังงานเร็วขึ้น',
  wind:'เมื่อลมแรง ศัตรูที่บินได้จะเร็วขึ้น สายลมกรดยังวิ่งฝ่าลมได้',
  shade:'หมอกลดระยะโจมตี อยู่ใกล้ตัวละครสายโล่หน้าเพื่อยิงได้ไกลเท่าเดิม',
  sap:'ตัวละครที่พลังชีวิตเหลือน้อยกว่าครึ่งจะวิ่งช้าลง',
  reef:'ศัตรูได้เกราะป้องกันเมื่อผ่านครึ่งทาง',
  frost:'โดนโจมตีครบ 3 ครั้งจะวิ่งช้าลง กดรักษาเพื่อละลายน้ำแข็ง',
  clock:'ศัตรูวิ่งเร็วขึ้นทุก 8 วินาที กดเร่งพลังเพื่อให้ทีมวิ่งเร็วขึ้น',
  parade:'ศัตรูที่บินได้จะเร็วขึ้น เมื่อส่งจดหมายสำเร็จ ทีมของเราจะวิ่งเร็วขึ้น',
  storm:'ฟ้าผ่าโดนตัวที่ยืนใกล้กันได้ เว้นจังหวะก่อนส่งตัวถัดไป',
  orbit:'ทุกตัวจะถูกดึงเข้ากลางสนาม ยกเว้นตัวที่บินได้',
  dawn:'กลางวันศัตรูมีเกราะ กลางคืนศัตรูวิ่งเร็วขึ้น สลับกันทุก 10 วินาที'
}
const ruleDetailsEN = {
  sun:'Couriers run faster after the halfway point.',
  tide:'The bridge slows movement. Hold it to refill Energy faster.',
  wind:'Headwinds speed up flying enemies. Runners resist the wind.',
  shade:'Fog shortens attack range. Stay near a Guard to see farther.',
  sap:'Couriers below half HP move more slowly.',
  reef:'Enemies gain a shield halfway across the bridge.',
  frost:'Every third hit slows a courier. Tap Heal to clear the frost.',
  clock:'Enemies speed up every 8s. Tap Boost to speed up your team.',
  parade:'Flying enemies move faster. Each delivery speeds up your team.',
  storm:'Lightning jumps between nearby couriers. Space out deployments.',
  orbit:'Gravity pulls everyone toward the middle except flying enemies.',
  dawn:'Light changes every 10s. Enemies gain armor by day and speed at night.'
}
const counterTipsEN = {
  guard:'Deploy a Guard to block the charge.',
  medic:'Deploy a Medic to heal your front line.',
  runner:'Use a Runner to reach ranged enemies.',
  ace:'Deploy an Ace to target flying enemies.',
  area:'Deploy a Sweeper to hit groups of enemies.',
  trick:'Use a Trickster to break through armor.'
}
export function stageDescription(s) {
  const rule=ISLANDS[s.weatherId]
  return rule&&rule.desc.th===s.desc.th&&ruleDetails[s.rule]?text(ruleDetails[s.rule],rule.desc.en===s.desc.en?ruleDetailsEN[s.rule]:s.desc.en):s.desc
}
export function stageHint(s) {
  const {hint}=s
  if(s.intro&&hint.th===ISLANDS[0].hint.th)
    return text('ให้ตัวถือโล่นำหน้า ตามด้วยตัววิ่งเร็ว กดกางโล่ตอนแถบเป็นสีเขียว','Deploy a Guard, then a Runner. Tap Guard when the bar turns green.')
  if(s.urgent)return text('ส่งให้ทัน '+s.limit+' วิ ตัวละครสายลมกรดส่งได้ครั้งละ 2 ฉบับ','Finish in '+s.limit+'s. Runners deliver two letters at once.')
  if(s.bossWard&&s.boss!=null){
    const skill=COUNTER_NAMES[BOSSES[s.boss].reply]
    if(hint.th.startsWith('ใช้'+skill.th+'ช่วงท้ายสัญญาณ'))
      return text('ทำลายเกราะบอสโดยกด “'+skill.th+'” ตอนแถบสีเขียว หรือกำจัดตัวคุ้มกัน','Break the boss shield by tapping '+skill.en+' when the bar turns green or defeating the escort.')
  }
  const role=s.counters?.[0],tip=counterText[role]
  if(tip&&hint.th.endsWith(' · '+tip.th))
    return text('เจอ'+hint.th.split(' · ')[0]+' ให้'+counterTips[role],hint.en.split(' · ')[0]+' ahead! '+counterTipsEN[role])
  return hint
}
const modeTitles = {
  tower: text('หอไปรษณีย์','Mail tower'), raid:text('บุกถิ่น','Raid'),
  daily:text('ส่งด่วนวันนี้','Daily express'),weekly:text('ภารกิจสัปดาห์นี้','Weekly route'),
  event:text('เทศกาล','Festival'),arena:text('ดวลทีม','Arena')
}
const danger = text('จังหวะสะท้อน','Counter window')
export const THREATS = [
  danger, text('คลื่นเรือยาว','Boat wake'), text('ลมกระแทก','Wind blast'),
  text('จันทร์มืด','Dark moon'), text('ฝนยางเหนียว','Sticky shower'), text('เสียงน้ำลึก','Deep call'),
  text('พายุหิมะ','Blizzard'), text('ฟันเฟืองขัดข้อง','Gear jam'), text('ขบวนมังกร','Dragon rush'),
  text('สายฟ้าต่อเนื่อง','Chain flash'), text('พายุแรงดึง','Gravity storm'), text('ลบตรา','Erase')
]

function checkOverride(pack) {
  if (!pack) return
  if (typeof pack!=='object'||Array.isArray(pack))throw new TypeError('invalid route pack')
  if (pack.rule !== undefined && !ISLANDS.some(i=>i.rule===pack.rule)) throw new TypeError('invalid route rule')
  if (pack.boss !== undefined && pack.boss !== null && (!Number.isInteger(pack.boss)||!BOSSES[pack.boss])) throw new TypeError('invalid boss id')
  if (pack.groups !== undefined) {
    if (!Array.isArray(pack.groups) || pack.groups.length<2 || pack.groups.length>12 ||
      pack.groups.some(row=>typeof row!=='string'||!/^(?:[A-Ea-e]!?|[?#]){1,6}$/.test(row)) ||
      (pack.groups.join('').match(/#/g)||[]).length>1) throw new TypeError('invalid route waves')
  }
  for (const key of ['name','hint']) if (pack[key] !== undefined && ['th','en'].some(lang =>
    typeof pack[key]?.[lang]!=='string' || !pack[key][lang].length || pack[key][lang].length>180 || /[<>]/.test(pack[key][lang])))
    throw new TypeError('invalid route label')
  if (pack.limit !== undefined && (!Number.isInteger(pack.limit)||pack.limit<30||pack.limit>155)) throw new TypeError('invalid time')
  if (pack.target !== undefined && (!Number.isInteger(pack.target)||pack.target<2||pack.target>18)) throw new TypeError('invalid target')
}

// Rank changes position, counters and composition. An escort joins the rear in
// hard, while the storm tier adds a flanker, splits lines, and calls the captain.
export function remix(groups, index, tier, variant) {
  const rotated = (index + variant % 15) % 5
  const key = 'ABCDE'
  const travelers='abcde'
  const waves=groups.slice()
  if (tier>0) {
    for(let w=0;w<waves.length;w++){
      const token=key[(w+rotated+2)%5]
      if(w%2===0) waves[w]=token+waves[w]
      else waves[w]+=travelers[(rotated+w)%5]
    }
    const reserve = waves[2]
    if(reserve && !reserve.includes('#') && !waves[1].includes('#')) {
      waves[2]=waves[1]
      waves[1]=reserve
    }
  }
  if(tier===2){
    for(let w=0;w<waves.length;w++){
      if(w%3===0) waves[w]=travelers[(w+rotated+1)%5]+'!'+waves[w]
      if(w%3===1) waves[w]+='?'
    }
    waves.push(key[(rotated+1)%5]+'!'+key[(rotated+4)%5]+'?')
  }
  return waves
}

export function compileWaves(groups,island,index,tier,boss,mode,variant){
  const intro = mode==='campaign' && tier===0 && island===0 && index===0
  const times = positions[(index+island+variant%5)%5]
  const pace = (tier===2 ? .91 : tier===1 ? .96 : 1)*(mode==='raid'?1.12:1)
  const gap = [17,14,12][tier]
  const local = island*5
  const remote = (island===0 ? 0 : island-1)*5
  let seenBoss=false
  const waves=groups.map((letters,i)=>{
    const when= intro&&i<3?[0,3.8,9][i] : (times[i]??times[6]+(i-6)*9)*pace
    const at=Math.round(when*HZ)
    const spawns=[]
    for(const key of letters){
      if (key==='!') {
        if(spawns.length) spawns.at(-1).elite=true
        continue
      }
      const record={at:at+gap*spawns.length,id:-1,elite:false,boss:false,adapt:false}
      if(key==='#'){
        if(boss===null || seenBoss) continue
        seenBoss=true
        record.id=boss
        record.boss=true
      } else if(key==='?') record.adapt=true
      else {
        const code=key.charCodeAt(0)
        record.id=code<97?local+code-65:remote+code-97
      }
      spawns.push(record)
    }
    return {at,index:i,spawns}
  })
  if(!seenBoss && boss!==null) {
    const w=waves[mode==='raid'?0:1]??waves[0]
    w.spawns.unshift({at:w.at,id:boss,boss:true,adapt:false,elite:false})
  }
  return waves
}

// A two-colour postmark, printed on the departure board and visible throughout
// the flight. The opening never calls for Express before it can charge. The
// closing stroke follows the main threat. Boss rushes can still interrupt it.
const openingStrokes=[
 '778979878797879','787987978979789','978979878787897','778997879798789',
 '897887979897987','989787979878798','879798789787989','787997898797877',
 '889797879878977','979788789797878','787897978978779'
]
const beatsByRoute=[
 [0,42,-14,22],[24,-21,40,0],[-27,31,0,20],[45,-7,-24,32],
 [-21,38,-10,14],[17,0,29,-19],[31,-24,33,0],[-10,44,5,27]
]
// In the harbor, introduce a single stamp for a bonus star before making
// stamps part of delivery. Four longer crossings teach two-step orders.
const harborOrders=[null,null,[8],[9],[7],[8],[9],[7],[8],[7,9],[9],[9,10],[8],[8,10],[7,10]]
function postmark(island,index,tier,boss,primary){
  if(!island){
    const order=harborOrders[index].slice()
    const bonus=tier===0&&[2,3,5,7,10,12].includes(index)
    return {v:2,lesson:true,bonus,order,beats:[-29+(index%3)*9,-76,-43,-12]}
  }
  const route=(island+index+tier*3)%beatsByRoute.length
  const first=index===14||index===4||index===9||island===1&&index===0?7:
    Number(openingStrokes[island-1][(index+5*tier)%15])
  let last=boss!==null?BOSSES[boss].reply:({area:8,guard:8,medic:9,runner:9,ace:10,trick:10})[primary]
  if(last===first)last=index%2?10:17-first
  const order=[first,last]
  if(tier===2&&island>=3&&index!==14){
    order.push([9,8,10].find(n=>!order.includes(n)))
  }
  // Final-island opening uses Guard before Express for the weather cue.
  if(island===11&&index===14)order.splice(0,2,7,10)
  return {v:1,order,beats:beatsByRoute[route].slice()}
}
export function stage(id=0,tier=0,mode='campaign',variant=0,pack=null) {
  if (!Number.isInteger(id)||id<0||id>=ROUTES || ![0,1,2].includes(tier) ||
      !MODES.includes(mode) || !Number.isSafeInteger(variant) || variant<0 || variant>2**31-1)
    throw new RangeError('invalid route')
  checkOverride(pack)
  if(mode==='tower'&&variant===0)variant=1
  const island=Math.floor(id/15), index=id%15
  const intro=mode==='campaign' && id===0 && tier===0
  const local=ISLANDS[island], route=LETTERS[island][index]
  const weather=pack?.rule ? ISLANDS.find(r=>r.rule===pack.rule) : local
  const extraBoss=12 + ((island + (index>=9?3:0)) % 6)
  let boss=id===0||index===14?island:index%5===4?extraBoss:null
  let groups=route.groups.slice()
  let target=id<5?3:4+Math.floor(island/4)+(index>=10?1:0)
  let level=1+Math.floor(id*39/(ROUTES-1))
  let strain=mode==='campaign'?weights[tier][island]+(boss!==null&&island>0?.045:0):1
  if(mode==='tower'){
    // Once crews reach their level cap, rotate threats each circuit. This keeps
    // growing floor numbers from eventually creating unbeatable health pools.
    const circuit=Math.max(0,Math.floor((variant-1)/ROUTES))
    boss=variant%5===0?(Math.floor(variant/5)-1+BOSSES.length+circuit)%BOSSES.length:null
    level=1+Math.floor(variant*.6)
    const ceiling=Math.min(1.38,weights[tier][island]+.02)
    strain=Math.min(ceiling,.92+variant*.0036)
    target=3+variant%4
    const escort=['AC','Bb','DE','EA','BA','CD'][(variant+circuit)%6]
    const flank=circuit?'abcde'[(variant+circuit)%5]+'C'+'abcde'[(circuit*3+1)%5]:'bCd'
    groups=[escort+'A', 'DB'+escort[0], 'EC?', escort+'!', flank, 'A?E']
    if(variant%4===1) groups[0]+='A'
    if(variant%4===2) groups[2]='BB!C'
    if(variant%4===3) groups[3]='A?a!'
  } else if(mode==='raid'){
    boss=variant%BOSSES.length
    target=2
    level=Math.max(level,6)
    groups=['#A','EC','D?','BC!','ACE','?B','e?A','BC','D?B','EA!']
    strain=1.07
  } else if(['daily','weekly','event'].includes(mode)){
    boss=mode==='weekly'?variant%BOSSES.length:null
    const offset=variant%5
    groups=groups.map((r,i)=>r.replace('#','')||'A')
    groups[1]=(mode==='daily'?'a':'b')+'ABCDE'[offset]+groups[1][0]
    groups[2]+='?'
    if(mode==='weekly')groups.push('DE!B')
    if(mode==='event')groups.unshift('ABCDE'[offset]+'abcde'[(offset+2)%5])
  } else if(mode==='arena'){
    boss=null
    target=5
    level=1
    groups=[]
  }
  if(pack?.groups) groups=pack.groups
  if(pack?.boss!==undefined)boss=pack.boss
  if(mode==='raid'&&boss===null)throw new TypeError('missing raid boss')
  if(pack?.groups?.join('').includes('#') && boss===null)boss=island
  if(mode!=='arena')groups=remix(groups,index,tier,variant)
  const waves=compileWaves(groups,island,index,tier,boss,mode,variant)
  const threats=[...new Set(waves.flatMap(w=>w.spawns.filter(s=>!s.boss&&!s.adapt).map(s=>s.id)))]
  if(!intro&&boss!==null&&!threats.includes(BOSSES[boss].escort))threats.push(BOSSES[boss].escort)
  const counts={}
  for(const w of waves) for(const spawn of w.spawns){
    if(spawn.adapt||spawn.boss)continue
    const key=ENEMIES[spawn.id].counter
    counts[key]=(counts[key]??0)+(spawn.elite?2:1)
  }
  const byFrequency=Object.keys(counts).sort((a,b)=>counts[b]-counts[a])
  const combos= boss!==null?[BOSSES[boss].counter,...byFrequency]:byFrequency
  const counters=[...new Set([...combos,...weather.counters])].slice(0,3)
  if(intro)counters.splice(0,3,'guard','runner','area')
  const deadline=mode==='campaign'&&!pack?departures[id]?.[tier]:0
  const urgent=!!deadline
  if(urgent){
    counters.splice(0,3,'runner',...counters.filter(c=>c!=='runner').slice(0,2))
    target+=island<=2?4:island<=4?5:7
  }
  const floor=mode==='tower'?variant:0
  level=clamp(level+([0,10,20][tier]),1,60)
  const power=Math.round((1+(level-1)*.026+(level>=20?.23:0)+Math.min(12,Math.floor(level/4))*.016)*1000)/1000
  const pressure= Math.round(strain*(.92+.012*island+.008*index)*1000)/1000
  const sprint=mode==='tower'&&floor%4===0&&boss===null
  const limit=deadline || (pack?.limit ?? (intro?85:mode==='raid'?126:mode==='arena'?105:sprint?72:90+(boss!==null?20:0)+tier*10))
  if(pack&&waves.some(w=>w.spawns.some(spawn=>spawn.at>=limit*HZ)))
    throw new RangeError('wave starts after the route closes')
  const par=Math.min(limit-4,intro?32:mode==='raid'?65:Math.max(urgent?limit-11:0,routePar[island]+(boss!==null?13:0)+tier*8))
  const name=pack?.name?? (mode==='campaign'?route.name: mode==='tower'?text('ชั้น '+floor,'Floor '+floor):mode==='raid'?text('บุกถิ่น'+BOSSES[boss].name.th,'Raid · '+BOSSES[boss].name.en):modeTitles[mode])
  const mainThreat=ENEMIES[threats.find(n=>ENEMIES[n].counter===counters[0])]
  const hint=urgent?text('เที่ยวสุดท้ายใน '+limit+' วิ · ลมกรดส่งได้ครั้งละ 2 ฉบับ',
    'Last departure in '+limit+'s. Runners deliver two letters per trip.'):
    mainThreat?text(mainThreat.name.th+' · '+counterText[counters[0]].th,
    mainThreat.name.en+' · '+counterText[counters[0]].en):weather.hint
  const bossWard=boss!==null&&island>=3&&['campaign','tower','raid'].includes(mode)?
    Math.round((.18+(island-3)*.028+(index===14?.12:0)+tier*.028)*1000)/1000:0
  const specialist=boss!==null?COUNTER_NAMES[BOSSES[boss].reply]:null
  const bossHint=bossWard?text('ใช้'+specialist.th+'ช่วงท้ายสัญญาณเพื่อทลายเกราะ หรือปราบตัวคุ้มกัน',
    'Time '+specialist.en+' to break the ward, or defeat the escort.'):BOSSES[boss]?.desc
  return {
    id,index,island,tier,mode,variant,name,desc:weather.desc,
    ...(mode==='arena'?{engineVersion:ARENA_ENGINE_VERSION}:{}),
    ...(mode==='campaign'&&id>=2?{postmark:postmark(island,index,tier,boss,counters[0])}:{}),
    hint:pack?.hint??(mode==='arena'?text('ส่งครบ 5 ฉบับก่อน ถ้าหมดเวลาแล้วเสมอ ฝ่ายที่ยึดกลางเลนนานกว่าชนะ','First to five. On a timed tie, hold the center longer to win.'):intro?local.hint:boss!==null?bossHint:hint),
    rule:weather.rule,weatherId:weather.id,ruleName:weather.ruleName,ruleHint:weather.hint,warning:THREATS[weather.id],
    boss,bossWard,threats,counters,waves,limit,par,level,power,pressure,
    target:pack?.target ?? (target+tier),intro,urgent,
    rage:urgent?limit-8:Math.min(limit-5,Math.max(33,Math.round(limit*.69)-tier*6)),
    active:mode!=='arena'&&(island>0||tier>0||mode!=='campaign'),
    floor
  }
}
