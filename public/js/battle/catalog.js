// The courier kit is shared by the renderer, forge validator, replayer and balance harness.
export const HZ = 30
export const text = (th, en) => ({ th, en })
const entry = (nameTH, nameEN, th, en) => ({name: text(nameTH, nameEN), desc: text(th, en)})
export const ROLES = {
  runner: entry('ลมกรด','Runner','วิ่งส่งจดหมายไว เร่งฝีเท้าเมื่อพ้นแนวศัตรู','Sprints after crossing the enemy line.'),
  guard: entry('โล่หน้า','Guard','รับแรงปะทะ ลดความเสียหายให้เพื่อนใกล้ตัว','Absorbs hits and protects nearby allies.'),
  medic: entry('หน่วยพยาบาล','Medic','รักษาเพื่อนที่บาดเจ็บหนักสุดในระยะ','Treats the most injured ally in reach.'),
  area: entry('กวาดกลุ่ม','Sweeper','โจมตีเป็นวง เหมาะกับฝูงศัตรู','Hits clustered enemies in an area.'),
  ace: entry('ตาเหยี่ยว','Ace','เล็งตัวบินก่อน ยิงไกลและแรง','Prioritizes flyers with long, powerful shots.'),
  trick: entry('นักพลิกเกม','Trickster','ทลายเกราะ ทำให้ศัตรูช้าลง','Shreds armor and slows enemies.')
}

export const TALENTS = {
  pip: entry('ไปรษณีย์สายฟ้า','Lightning post','ออกวิ่งเร็วขึ้น 40% ใน 4 วินาทีแรก','Runs 40% faster for the first 4s.'),
  moss: entry('กระดองซ้อน','Double shell','รับความเสียหายเบาลง 30%','Takes 30% less damage.'),
  lumi: entry('ประคบอุ่น','Warm compress','ฟื้นพลังให้เพื่อนที่บาดเจ็บได้มากขึ้น','Stronger healing for injured friends.'),
  gale: entry('ลมวน','Whirlwind','ขยายวงโจมตีให้โดนได้ถึง 4 ตัว','Wider sweep hits up to four targets.'),
  fenn: entry('ประกายแรก','First spark','โจมตีครั้งแรกแรง 3 เท่า','Triple damage on the first hit.'),
  bao: entry('ข้าวกล่อง','Packed lunch','ฟื้นพลังตัวเองทุกครั้งที่โจมตีโดน','Recovers health on every strike.'),
  drip: entry('หยาดฝน','Drizzle','ฟื้นพลังให้เพื่อนรอบตัวเป็นระยะ','Steady healing for nearby allies.'),
  vesper: entry('เสียงสะท้อน','Night echo','โจมตีครั้งที่ 3 ของแต่ละชุดแรงสองเท่า','Every third strike deals double damage.'),
  taiko: entry('จังหวะกลอง','Marching beat','เมื่อลงสนาม เพื่อนในเลนวิ่งเร็วขึ้น 3 วินาที','On arrival, speeds up allies for 3s.'),
  floe: entry('เกล็ดน้ำแข็ง','Frost flakes','ลดความเร็วเป้าหมายครึ่งหนึ่ง 2 วินาที','Halves movement speed for 2s.'),
  rivet: entry('ชุดซ่อม','Repair kit','ซ่อมฐานทันทีที่ลงสนาม','Repairs the home post on arrival.'),
  nimbus: entry('ฟ้าผ่า','Thunderclap','โจมตีบอสแรงขึ้น 55%','Hits bosses 55% harder.'),
  kibo: entry('ทางลัด','Shortcut','ส่งจดหมายสำเร็จ ได้พลังคืน 12 หน่วย','Returns 12 energy on delivery.'),
  clover: entry('ร่มใบไม้','Leaf canopy','ลดความเสียหายให้เพื่อนในระยะ 190 ก้าว','Shields allies within 190 paces.'),
  zip: entry('ชาร์จด่วน','Quick charge','เมื่อลงสนาม สกิลผู้เล่นพร้อมใช้เร็วขึ้น','Arrival shortens active skill cooldowns.'),
  sol: entry('ราชันรุ่งอรุณ','Dawn king','โจมตีแรงขึ้น 45% เมื่อศัตรูเหลือพลังต่ำกว่าครึ่ง','Deals 45% more below half enemy health.'),
  pierce: entry('แสตมป์คม','Seal cutter','โจมตีทะลุเกราะและโล่ได้บางส่วน','Partially ignores armor and barriers.'),
  dive: entry('โฉบกลางฟ้า','Sky dive','โจมตีตัวบินได้และสร้างความเสียหายเพิ่ม','Can strike flyers for bonus damage.'),
  mark: entry('หมึกนำทาง','Ink trail','ทำเครื่องหมายให้เพื่อนโจมตีเป้าหมายแรงขึ้น','Marks targets to increase team damage.'),
  echo: entry('จดหมายลูกโซ่','Chain mail','ทุกการโจมตีครั้งที่ 4 กระทบศัตรูใกล้เคียง','Every fourth strike echoes to nearby foes.'),
  pulse: entry('ส่งสะเทือน','Shock post','ลงสนามแล้วดันแนวศัตรูถอย','Knocks enemies back on arrival.'),
  ward: entry('ตราผนึก','Wax ward','ลงสนามพร้อมเกราะชั่วคราว','Starts with a protective barrier.'),
  harvest: entry('เก็บตก','Salvage','ได้พลังคืนทุกครั้งที่ล้มศัตรู','Recovers energy after a knockout.'),
  dash: entry('วิ่งฉิว','Slipstream','เร่งฝีเท้าเมื่อออกวิ่งหลังปะทะ','Accelerates after leaving a clash.'),
  thorn: entry('หนามกันชน','Thorn mail','สะท้อนความเสียหายบางส่วนกลับไป','Returns a portion of incoming damage.'),
  renew: entry('พักหายใจ','Second wind','ค่อย ๆ ฟื้นพลังให้ตัวเอง','Regenerates health over time.'),
  gravity: entry('ตรึงเงา','Gravity stamp','ทุก 3 ครั้งที่โจมตี ตรึงศัตรูไว้ชั่วครู่','Pins the target every third hit.'),
  relay: entry('ไม้ผลัด','Relay','ส่งจดหมายสำเร็จ เพื่อนเร่งฝีเท้า','Speeds the team up on delivery.'),
  beacon: entry('แสงนำส่ง','Beacon','ฉบับแรกของทีมทำลายผนึกได้อีกหนึ่งชั้น','First team delivery breaks one extra seal.'),
  flurry: entry('รัวตรา','Stamp rush','โจมตีซ้ำต่อเนื่องทุกครั้งที่ 3','Follows up every third attack.'),
  mender: entry('ฝากใจ','Parting gift','เมื่อหมดแรง ฟื้นพลังให้ทีม','Heals teammates when knocked out.'),
  gust: entry('ลมผลัก','Tailwind','โจมตีครั้งแรกผลักเป้าหมายถอยหลัง','First impact pushes the target back.'),
  tempo: entry('ใจสู้','Last stand','ยิ่งพลังน้อย ยิ่งโจมตีเร็ว','Attacks faster as health falls.'),
  bell: entry('กระดิ่งใส','Clear chime','ลงสนามแล้วล้างสถานะช้าและตรึงให้เพื่อน','Clears slows and roots on arrival.'),
  rally: entry('ใจถึงใจ','Rally cry','เมื่อเพื่อนใกล้ตัวหมดแรง การโจมตีแรงขึ้น','Gains power when a nearby ally falls.'),
  blaze: entry('ไปรษณีย์ร้อน','Hot mail','โจมตีแล้วทิ้งรอยไหม้ สร้างความเสียหายต่อเนื่อง','Scorches enemies for lingering damage.'),
  vow: entry('คำสัญญา','Last promise','ทนการโจมตีถึงตายได้หนึ่งครั้ง','Survives one otherwise fatal hit.'),
  parcel: entry('พัสดุกันกระแทก','Padded parcel','ส่งจดหมายสำเร็จ มอบเกราะให้เพื่อน','Grants allies a barrier on delivery.'),
  surge: entry('เติมไฟ','Charge mail','ส่งจดหมายสำเร็จ เร่งสกิลผู้เล่น','Delivery shortens active skill cooldowns.'),
  scope: entry('ตาไกล','Long sight','ยิงไกลครั้งแรกถึงแนวหลัง','First ranged attack reaches the back row.')
}

const STATS = {
  runner: [102,24,128,46,.79,16,2.4],
  guard: [345,18,66,53,1.08,26,4.7],
  medic: [115,15,80,152,1.36,23,4.5],
  area: [101,34,78,185,1.61,32,5.6],
  ace: [99,49,88,232,1.48,29,4.8],
  trick: [137,24,95,130,1.19,22,3.7]
}
// Different weights for speed, endurance, cost and attack cadence, not a rarity tax.
const variants = [
  [1,1,1,1,1,0,1], [1.19,.88,.97,.98,.94,1,1.03], [.86,1.21,.95,.96,1.04,1,1.04],
  [.92,.93,1.17,1,.97,0,.97], [.89,.84,1.05,1.06,.95,-3,.92],
  [1.11,1.15,.85,1.1,1.11,3,1.05], [1.03,.82,1,1.04,.83,0,.99],
  [.95,1.29,.91,1.18,1.24,2,1.04], [1.38,1.09,.8,.94,1.08,4,1.12],
  [.8,.91,1.08,1.18,1.03,-2,.93], [.99,1.04,1.06,.95,.93,2,1.01],
  [.93,1.09,1.08,1.04,1.07,1,.9]
]
export function baseStats(role, variant = 0) {
  const r = STATS[role]
  if (!r) throw new TypeError('unknown role')
  const v = variants[Math.abs(variant|0) % variants.length]
  const [hp,atk,speed,range] = [0,1,2,3].map(i => Math.round(r[i]*v[i]))
  return { hp, atk, speed, range, period: Math.round(100*r[4]*v[4])/100, cost: r[5]+v[5], cd: Math.round(10*r[6]*v[6])/10 }
}

// The first production arena used this timing before tickets carried a marker.
export const ARENA_ENGINE_VERSION = 2

export const LEADERS = {
  runner: text('หัวหน้าลมกรด · ทุกคนวิ่งเร็วขึ้น 10%','Runner lead · team speed +10%'),
  guard: text('หัวหน้าโล่ · ทีมทนขึ้น 12%','Guard lead · team health +12%'),
  medic: text('หัวหน้าพยาบาล · ฟื้นพลังทีมทุก 5 วินาที','Medic lead · heal the team every 5s'),
  area: text('หัวหน้ากวาดกลุ่ม · โจมตีแรงขึ้น 10%','Sweeper lead · team damage +10%'),
  ace: text('หัวหน้าตาเหยี่ยว · ระยะโจมตีเพิ่ม 12%','Ace lead · team range +12%'),
  trick: text('หัวหน้านักพลิกเกม · ได้พลังเร็วขึ้น 12%','Trickster lead · income +12%')
}
export const BONDS = [
  { roles:['guard','medic'], name:text('อุ่นใจ · โล่รับการรักษาเพิ่ม 35%','Safe hands · guards receive 35% more healing') },
  { roles:['runner','ace'], name:text('ส่งด่วน · ลมกรดผ่านครึ่งทาง ได้เกราะ 20%','Air mail · runners gain a 20% barrier at halfway') },
  { roles:['area','trick'], name:text('พายุหมึก · กวาดกลุ่มใส่ศัตรูติดช้าแรงขึ้น 25%','Ink storm · sweeps hit slowed targets 25% harder') },
  { roles:[], name:text('ครบเครื่อง · มี 5 สาย สกิลพร้อมเร็วขึ้น 10%','Five roles · active cooldowns −10%') }
]
export function links(team) {
  const roles = new Set(team.map(u => u.role))
  return BONDS.map(b => b.roles.length ? b.roles.every(r => roles.has(r)) : roles.size>=5)
}
export function bonuses(team) {
  const selected = links(team)
  return [LEADERS[team[0]?.role],...BONDS.filter((_,i) => selected[i]).map(b => b.name)].filter(Boolean)
}
