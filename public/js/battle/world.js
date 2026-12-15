import { text } from './catalog.js'

// Each route changes a physical part of the lane. Counters stay visible in the briefing.
export const ISLANDS = [
  ['ท่าตะวัน','Sunport','sun','ลมส่งท้าย','Tailwind','พอผ่านครึ่งทาง ลมจะช่วยพาคนส่งวิ่งเร็วขึ้น','A tailwind speeds couriers beyond halfway.','ส่งโล่นำ ตามด้วยลมกรด แล้วกางโล่ตอนแถบเขียว','Send a guard, then a runner. Guard on green.','runner','guard'],
  ['อ่าวโคมลอย','Lantern Bay','tide','คลื่นตลาดน้ำ','Market tide','น้ำหน่วงฝีเท้ากลางสะพาน ยึดสะพานไว้เพื่อเติมพลัง','The flooded crossing slows movement. Hold it for energy.','พาโล่ไปยืนกลางสะพาน ใช้ตัวกวาดกลุ่มเคลียร์เรือเล็ก','Hold the bridge with a guard. Sweep the small boats.','guard','area'],
  ['ทุ่งกังหัน','Highwind','wind','ลมสวน','Headwind','ลมสวนเป็นระยะ ตัวบินได้แรงส่ง ลมกรดฝ่าลมได้','Gusts favor flyers. Runners resist the headwind.','วางตาเหยี่ยวไว้หลังแนวหน้า ส่งลมกรดตอนลมเบา','Cover the front with an ace. Dash when the wind drops.','ace','runner'],
  ['ยอดจันทร์ดับ','Moonfall','shade','หมอกคลุมเขา','Mountain fog','หมอกลดระยะโจมตี เว้นแต่อยู่ใกล้เพื่อนที่ถือโล่','Fog cuts range unless a guard lights the way.','ให้โล่พาเพื่อนฝ่าหมอก ใช้นักพลิกเกมเปิดเกราะ','Keep close to a guard. Send a trickster to strip armor.','guard','trick'],
  ['สวนมะม่วง','Mango Grove','sap','ยางเหนียว','Sticky sap','คนที่พลังเหลือต่ำกว่าครึ่งจะวิ่งช้าลง','Injured couriers below half health get stuck in sap.','รักษาแนวหน้าไว้ แล้วกวาดศัตรูที่มารุม','Keep the front healthy and sweep crowds before they stick.','medic','area'],
  ['แนวปะการังแก้ว','Glass Reef','reef','ม่านฟองอากาศ','Bubble wall','ศัตรูทุกตัวได้เกราะฟองเมื่อผ่านครึ่งทาง','Enemies gain bubble armor at the midpoint.','ส่งนักพลิกเกมไปเจาะฟอง ให้ตาเหยี่ยวเล็งตัวบิน','Pop bubbles with a trickster. Leave flyers to the ace.','trick','ace'],
  ['เขาหิมะหวาน','Sugar Snow','frost','น้ำแข็งเกาะ','Frostbite','ถูกโจมตีครบ 3 ครั้งจะติดช้า การรักษาช่วยละลายน้ำแข็ง','Every third hit chills a courier. Healing clears the frost.','ให้หมอเดินคู่โล่ อย่าให้แนวหน้าถูกแช่แข็งนาน','Pair a medic with a guard to thaw the frontline.','medic','guard'],
  ['ชุมทางทองเหลือง','Brass Junction','clock','นาฬิกาเร่ง','Fast clock','ทุก 8 วินาทีศัตรูจะเร่งจังหวะ อัปพลังเพื่อเร่งทีมตอบโต้','Foes speed up every 8s. Upgrade income to haste your team.','เก็บพลังไว้อัปตอนเฟืองหมุน ยิงจากแถวหลัง','Upgrade during a gear rush. Cover the back line with an ace.','ace','area'],
  ['ท่ามังกรกระดาษ','Dragon Pier','parade','ลมงานแห่','Parade gust','ตัวบินเร็วขึ้น ตัวพื้นดินได้แรงส่งทุกครั้งที่ส่งจดหมาย','Flyers accelerate. Each delivery speeds up grounded couriers.','ยิงตัวบินก่อน ใช้ลมกรดเปิดทางให้ทั้งทีม','Stop flyers first. Chain a runner delivery into a team sprint.','ace','runner'],
  ['สวนมรสุม','Storm Garden','storm','ฝนสายฟ้า','Chain storm','พายุชิ่งใส่กลุ่มที่อยู่ชิดกัน ส่งทีมเว้นจังหวะ','Lightning chains through groups. Stagger dispatches.','ใช้โล่รับพายุ เว้นช่วงก่อนส่งคนถัดไปให้หมอรักษาทัน','Block storms and space your couriers so the medic can keep up.','guard','medic'],
  ['ท่าดาวตก','Star Wharf','orbit','แรงดึงดาว','Orbital pull','บริเวณกลางเลนดูดทุกคนเข้าหากัน ตัวบินลอยผ่านได้','Gravity pulls both sides to the center. Flyers slip through.','ดักกวาดตรงกลาง แล้วหยุดตัวบินที่หลุดไป','Sweep the gravity well and intercept escaping flyers.','area','ace'],
  ['ไปรษณีย์รุ่งอรุณ','First Light','dawn','เงาสลับแสง','Changing light','กลางวันศัตรูได้เกราะ กลางคืนวิ่งเร็วขึ้น สลับทุก 10 วินาที','Foes armor up by day and race at night. Light changes every 10s.','เจาะเกราะตอนสว่าง เก็บสกิลหยุดฝูงไว้ตอนมืด','Break armor in the light. Save control for the night rush.','trick','area']
].map(([th,en,rule,rt,re,dt,de,ht,he,...counters],id) => ({
  id, name:text(th,en), rule, ruleName:text(rt,re), desc:text(dt,de), hint:text(ht,he), counters
}))

// Packed movement, power, cadence, attack style and trigger. Selectors use stable IDs.
const shapes = {
  swarm:  ['runner',54,13,103,40,1.07,'area'],
  rush:   ['runner',89,26,142,48,.86,'guard'],
  tank:   ['guard',276,29,58,56,1.32,'trick'],
  ranger: ['ace',97,37,74,210,1.54,'runner'],
  flyer:  ['ace',78,21,102,74,1.2,'ace'],
  healer: ['medic',130,16,72,138,1.52,'ace'],
  elite:  ['trick',172,39,86,70,1.32,'medic'],
  blast:  ['area',126,31,74,155,1.72,'guard']
}
const enemy = (th,en,kind,trait,dt,de,power=1,speedFactor=1,reach=0,fx='') => {
  const [role,hp,atk,speed,range,period,counter] = shapes[kind]
  return {name:text(th,en),desc:text(dt,de),kind,role,trait,fx:fx.split('+').filter(Boolean),
    hp:Math.round(hp*power),atk:Math.round(atk*power),speed:Math.round(speed*speedFactor),
    range:range+reach,period,fly:kind==='flyer',counter}
}
export const ENEMIES = [
  // Sunport. The opening five teach spacing, rushes, splash, armor and air cover.
  enemy('หยดหมึก','Inkdrop','swarm','drop','เดินตรงเข้าหาฐาน','Heads straight for the post.',.85,.86),
  enemy('ปูก้ามไว','Clip Crab','rush','claw','จู่โจมครั้งแรกแรงเป็นพิเศษ','Opens with a biting first hit.',.86,.9,0,'lunge'),
  enemy('ป้อมหอย','Shell Keep','tank','shell','กระดองรับแรงกระแทก','A hard shell absorbs hits.',.85,.95,0,'armor'),
  enemy('นกนางหมึก','Inkgull','flyer','glide','บินข้ามแนวหน้า','Glides over ground blockers.',.8,.93),
  enemy('ปลาปักป้าย','Pin Puffer','ranger','pin','ปักหนามให้วิ่งช้าลง','Slows targets with spines.',.85,1,-16,'slow'),
  // Lantern Bay
  enemy('เรือน้อย','Skiff','swarm','crew','แล่นเร็วขึ้นเมื่ออยู่เป็นกลุ่ม','Travels faster in a group.',1,1.15,0,'pack'),
  enemy('เรือเกราะ','Barge','tank','barge','พุ่งชนให้ถอยและมีเกราะหนา','Armored bow pushes the line back.',.94,.97,0,'armor+push'),
  enemy('แม่ค้าหมึก','Ink Vendor','healer','brew','รักษาเพื่อนที่อ่อนแรง','Heals weakened allies.',1,1,10,'mend'),
  enemy('ปลาตีน','Mudskipper','rush','skip','กระโดดข้ามคนแรกที่พบ','Leaps over its first blocker.',.88,1,0,'jump'),
  enemy('โคมลอย','Wisp Lantern','flyer','wisp','ทิ้งไฟใส่ฐาน','Scorches the post on contact.',1,.98,0,'burn'),
  // Highwind
  enemy('นกพับ','Folding Finch','flyer','fold','ออกตัวพุ่งแล้วร่อน','Launches fast, then glides.',.82,.96,0,'dash'),
  enemy('กุ้งกังหัน','Mill Shrimp','blast','pinwheel','พัดกลุ่มคนให้ถอย','Pushes clusters backward.',1,.98,8,'splash+push'),
  enemy('หมึกว่าว','Kite Ink','flyer','kite','มีเกราะบางคุ้มกัน','Flies behind a thin ward.',.86,.92,0,'barrier'),
  enemy('แกะปุยเมฆ','Cloud Ram','tank','ram','เร่งพุ่งชนแนวหน้า','Charges and shoves the front.',1,1.05,0,'dash+push'),
  enemy('เรือลม','Sail Skater','ranger','sail','โจมตีคนที่อยู่หลังตัวขวาง','Aims through the nearest blocker.',1,.95,35,'scope'),
  // Moonfall
  enemy('หนูเงา','Shade Mouse','rush','shade','ช่วงแรกพรางตัวและวิ่งไว','Briefly hides during its opening rush.',.9,1,0,'veil+dash'),
  enemy('อัศวินผนึก','Sealed Knight','tank','knight','คืนแรงกระแทกส่วนหนึ่ง','Returns part of each hit.',1,.9,0,'armor+thorn'),
  enemy('ค้างคาวฝัน','Dream Bat','flyer','bite','ฟื้นตัวเมื่อโจมตีโดน','Drinks back health with each strike.',1,.95,0,'drain'),
  enemy('พลุเงา','Shade Flare','blast','flare','โจมตีเป็นวงแล้วทิ้งรอยไหม้','Burns a group at range.',.95,1,20,'splash+burn'),
  enemy('คนเฝ้าระฆัง','Bell Keeper','healer','cover','มอบเกราะให้เพื่อนที่รักษา','Adds a barrier after healing.',.94,1,0,'mend+cover'),
  // Mango Grove
  enemy('แมลงหวาน','Sugar Bug','swarm','sticky','รุมแล้วทำให้ช้า','A sticky touch slows couriers.',1.05,1.04,0,'slow+pack'),
  enemy('เม่นมะม่วง','Mango Quill','elite','needle','สะท้อนแรงและตรึงขา','Roots and returns damage.',1,1,-12,'thorn+root'),
  enemy('ลิงเก็บผล','Fruit Monkey','rush','raid','ฉกพลังเมื่อปะทะ','Steals energy in a clash.',1,1.08,0,'steal'),
  enemy('ทุเรียนกลิ้ง','Rolling Durian','tank','roll','เกราะหนา พุ่งโจมตีครั้งแรกแรง','Armored, with a heavy opening impact.',1.04,1.05,0,'armor+lunge'),
  enemy('หมึกช่อ','Bloom Ink','healer','fruit','รักษาแล้วเร่งความเร็วให้เพื่อน','Heals and hastens an ally.',.92,.96,0,'mend+haste'),
  // Glass Reef
  enemy('ปลาแก้ว','Glass Darter','swarm','shard','ฟองแก้วรับการโจมตีครั้งแรก','A bubble buffers the first impact.',1.08,1.1,0,'barrier'),
  enemy('ปลากระเบนฟ้า','Sky Ray','flyer','ray','ร่อนเร็ว หลบการโจมตีช่วงแรก','Starts its flight veiled.',1.02,.99,0,'veil'),
  enemy('หอยไข่มุก','Pearl Shell','tank','pearl','มีทั้งกระดองและฟองคุ้มกัน','Stacks shell armor with a bubble.',.93,.93,0,'armor+barrier'),
  enemy('ปะการังเข็ม','Needle Coral','ranger','coral','ตรึงแถวหลังจากระยะไกล','Pins the back line from afar.',.93,1,38,'root+scope'),
  enemy('ม้าน้ำผนึก','Seal Horse','elite','seal','ดูดพลังชีวิตพร้อมผลักคนขวาง','Drains health and pushes blockers.',1.04,.96,5,'push+drain'),
  // Sugar Snow
  enemy('เกล็ดหวาน','Sugar Flake','swarm','snow','แตกเป็นหยดหมึกเมื่อถูกกำจัด','Splits into ink on defeat.',.84,.92,0,'split'),
  enemy('หมีไอศกรีม','Gelato Bear','tank','ice','รับแรงด้วยเกราะและแช่แข็งผู้ขวาง','Armored, chilling its blockers.',1,.91,8,'armor+slow'),
  enemy('เลื่อนหิมะ','Sled Fox','rush','sled','พุ่งไวและชนให้ถอย','Dashes and pushes foes aside.',.98,1.14,0,'dash+push'),
  enemy('ลูกเห็บ','Hail Pearl','blast','hail','โปรยน้ำแข็งใส่คนที่ยืนชิดกัน','Chills clustered targets.',.92,.98,16,'splash+slow'),
  enemy('เพนกวินหมอ','Snow Nurse','healer','snowmend','รักษาเพื่อนและค่อย ๆ ฟื้นตัว','Regenerates while healing friends.',1.04,.91,20,'mend+renew'),
  // Brass Junction
  enemy('เฟืองจิ๋ว','Coglet','swarm','cog','รวมกลุ่มแล้วโจมตีถี่ขึ้น','Attacks faster when grouped.',1.06,1.07,0,'frenzy'),
  enemy('โดรนเข็ม','Hand Drone','flyer','alarm','จิกแรงในครั้งแรก','Delivers a heavy first peck.',1,.95,0,'lunge'),
  enemy('ตู้เซฟเดินได้','Walking Safe','tank','safe','เกราะหนา ขโมยพลังทุกครั้งที่ปะทะ','Armor and energy theft.',1.08,.89,-4,'armor+steal'),
  enemy('ช่างไขลาน','Clock Winder','healer','windup','มอบทั้งเกราะและความเร็ว','Heals, shields and hastens an ally.',.94,1,12,'mend+haste+cover'),
  enemy('เข็มนาที','Minute Hand','ranger','minute','โจมตีเร็วขึ้นเมื่อใกล้หมดแรง','Fires faster when hurt.',.98,.95,25,'tempo'),
  // Dragon Pier
  enemy('สิงโตจิ๋ว','Lion Cub','rush','parade','วิ่งเป็นฝูง ปะทะเปิดแรง','Rushes in packs with a powerful first hit.',.92,.99,0,'pack+lunge'),
  enemy('มังกรโคม','Lantern Wyrm','flyer','torch','บินมาพร้อมเกราะและความร้อน','A burning flight behind a ward.',1.02,1,0,'barrier+burn'),
  enemy('กลองงานวัด','Fair Drum','blast','rollcall','โจมตีเป็นกลุ่ม เร่งจังหวะเมื่อเจ็บ','Strikes clusters faster when hurt.',1.03,1,8,'splash+tempo'),
  enemy('หน้ากากแดง','Red Mask','elite','mask','หลบช่วงแรกแล้วตรึงคนขวาง','Starts hidden, then roots a blocker.',.98,1.07,0,'veil+root'),
  enemy('โคมสายยาว','Lantern String','ranger','thread','ดึงพลังจากแถวหลัง','Steals energy from the back row.',.92,1,48,'scope+steal'),
  // Storm Garden
  enemy('หยดฝน','Raindrop','swarm','rain','พุ่งไวแล้วแตกเป็นหยดเล็ก','Dashes, then splits on defeat.',.89,1.02,0,'dash+split'),
  enemy('แมวฟ้าร้อง','Thunder Cat','elite','thunder','โจมตีรอบตัวแล้วขโมยพลัง','Steals energy on a sweeping hit.',.98,1,18,'splash+steal'),
  enemy('กบสายฝน','Rain Frog','rush','frog','กระโดดข้ามแนวหน้าแล้วตรึงขา','Leaps past guards and pins targets.',1,.93,0,'jump+root'),
  enemy('ร่มกลับด้าน','Inside-out Brolly','tank','brolly','สะท้อนพร้อมผลักกลับ','Returns blows and pushes back.',1.03,.97,0,'thorn+push'),
  enemy('ปลาเมฆ','Cloudfish','flyer','raincloud','ชะลอเป้าหมายและฟื้นตัวระหว่างบิน','Regenerates in flight and slows its target.',.99,.95,0,'renew+slow'),
  // Star Wharf
  enemy('ฝุ่นดาว','Star Dust','swarm','dust','ทิ้งรอยไหม้เมื่อเข้ารุม','Scorches targets with a group rush.',.99,1.08,0,'burn+pack'),
  enemy('แมงดวงจันทร์','Moon Mite','elite','moon','ฟื้นตัวพร้อมตรึงผู้ขวาง','Pins blockers and regenerates.',1.07,1.04,0,'renew+root'),
  enemy('ดาวหางน้อย','Little Comet','flyer','comet','พุ่งลงจากฟ้าด้วยแรงปะทะสูง','Dives with a heavy opening hit.',1.06,1,0,'dash+lunge'),
  enemy('กล้องดูดาว','Stargazer','ranger','lens','เล็งแถวหลังพร้อมเผาเป้าหมาย','Burns targets in the back row.',1,.99,40,'scope+burn'),
  enemy('ป้อมดาวตก','Meteor Keep','tank','meteor','ดูดพลังชีวิตหลังเกราะ','Drains health behind armor.',1.04,.89,8,'armor+drain'),
  // First Light
  enemy('ซองหลงทาง','Lost Letter','rush','lost','ข้ามแนวหน้าแล้วฉกพลัง','Leaps past a blocker and steals energy.',1.03,1.04,0,'jump+steal'),
  enemy('ตราราชสำนัก','Royal Seal','tank','royal','เกราะหลายชั้นและฟื้นตัวได้','Stacks armor and regenerates.',1.03,.94,0,'armor+barrier+renew'),
  enemy('ดาวรุ่ง','Morning Star','flyer','morning','บินเร็วพร้อมเกราะสะท้อน','Flies behind a reflecting ward.',1.05,.96,0,'thorn+barrier'),
  enemy('คนคัดจดหมาย','Sorter','healer','sorted','รักษาเพื่อนและฟื้นตัวใต้ม่านหมอก','Veiled healer with regeneration.',1.05,1.04,10,'mend+renew+veil'),
  enemy('นายตรวจหมึก','Ink Inspector','blast','control','ตรึงกลุ่มคนและผลักถอย','Pins and pushes clustered couriers.',1.06,1.04,22,'splash+root+push')
].map((m,id) => ({id,...m}))

// Each captain calls a particular escort at two-thirds health, then changes stance.
// Stance changes are support or movement, never an untelegraphed direct strike.
const phaseKit=[
  [3,'เร่งบิน','Wing sprint'],[5,'เรือหนุน','Skiff support'],[33,'เกราะเกล็ดน้ำแข็ง','Ice armor'],
  [15,'ม่านเงา','Shadow veil'],[20,'เปลือกเหนียว','Sticky coat'],[26,'ประสานเสียง','Reef choir'],
  [32,'เลื่อนเร่งเครื่อง','Sled rush'],[35,'นาฬิกาเดินเร็ว','Quick clock'],[41,'ปล่อยโคม','Lantern flight'],
  [49,'เมฆตั้งเค้า','Gathering clouds'],[50,'โคจรรอบใหม่','New orbit'],[57,'ผนึกชั้นใน','Inner seal'],
  [8,'ซ่อนสมบัติ','Stashed loot'],[24,'ดอกบัวบาน','Lotus bloom'],[14,'ฝาแฝดเสียง','Twin echo'],
  [43,'หน้ากากเกราะ','Shell mask'],[52,'ลอยขึ้นฟ้า','Weightless'],[55,'จำท่าล่าสุด','Echo reply']
]
const replies=[8,8,9,10,9,8,8,10,10,9,8,10,10,9,8,10,10,9]
export const COUNTER_NAMES={
  8:text('ลมผลัก','Gust'),9:text('รักษา','Heal'),10:text('ส่งด่วน','Express')
}
export const BOSSES = [
  ['ดุ๊ก','Duke','ปีกพายุ','Gale wings','กางโล่กันลมก่อนทีมถูกพัดกลับ','Guard before the wind blows your line back.','guard',1,75,91,'push'],
  ['คราเคน','Kraken','หนวดใต้สะพาน','Undertow','กันคลื่นแล้วกวาดฝูงเรือเล็ก','Block the tide and sweep the skiffs.','area',1.08,52,124,'root'],
  ['เพิร์ล','Pearl','ลมหายใจเย็น','Cold front','กันลมน้ำแข็งแล้วรักษาแนวหน้า','Block the frost, then heal your line.','medic',.94,68,184,'slow'],
  ['อีคลิปส์','Eclipse','คืนไร้แสง','Blackout','ตั้งโล่ป้องกันฐานจากเงามืด','Shield the post from the darkness.','guard',1,60,202,'burn'],
  ['เหนียวหนึบ','Sticky','ยางล้นสวน','Sticky flood','รักษาทีมให้ฝ่าทางเหนียวได้','Heal to keep moving through the sap.','medic',1.16,88,60,'drain'],
  ['ไซเรน','Siren','เสียงเรียกทะเล','Siren song','กั้นเสียงร้องก่อนศัตรูจะฟื้นตัว','Stop the song before it heals foes.','trick',.96,62,174,'mend'],
  ['ชิลลี','Chilly','ไถหิมะ','Avalanche','ผลักช้างให้ห่างฐานก่อนพุ่งชน','Push the mammoth back before its charge.','guard',1.22,48,69,'push'],
  ['ต๊อก','Tock','ยืมเวลา','Borrowed time','กางโล่กันการยืดเวลารอส่งคน','Guard against a dispatch delay.','runner',1.05,80,114,'steal'],
  ['หลงโคม','Lantern','มังกรบิน','Kite flight','เตรียมตาเหยี่ยวหยุดฝูงมังกร','Bring an ace for the flying brood.','ace',.97,72,151,'burn'],
  ['มรสุม','Monsoon','โซ่สายฟ้า','Lightning chain','เว้นระยะส่งคน อย่ายืนชิดกัน','Stagger arrivals to limit chain lightning.','medic',1.03,86,97,'splash'],
  ['โนวา','Nova','แรงดึงดาวตก','Comet pull','กันแรงดึงแล้วกวาดศัตรูกลางเลน','Guard the pull, then sweep the middle.','area',1.15,48,194,'root'],
  ['นัลล์','Null','ลบตราประทับ','Blank stamp','ป้องกันตราลบก่อนเกราะและพลังจะหายไป','Guard before the stamp erases barriers and energy.','trick',1.22,68,164,'scope'],
  ['บารอน','Baron','ปล้นกระเป๋า','Bag snatch','ใช้พลังให้ทันก่อนถูกขโมยไปเสริมเกราะ','Spend energy before it becomes enemy armor.','trick',.96,93,69,'steal'],
  ['บัวหมึก','Lotus','บัวพิษ','Ink bloom','กั้นหมึกพิษหรือรักษาหลังถูกโจมตี','Guard the venom or heal afterward.','medic',1.03,64,128,'burn'],
  ['เอคโค','Echo','เสียงซ้อน','Double toll','สะท้อนเสียงแรกเพื่อหยุดเสียงที่สอง','Reflect the first toll to cancel its echo.','guard',.98,72,163,'splash'],
  ['หน้าเชิด','Parade','สลับหน้ากาก','Mask switch','เจาะเกราะเมื่อหน้ากากเปลี่ยนสี','Break the barrier when the mask changes.','trick',1.1,70,95,'armor'],
  ['กราวิตี','Gravity','ยกตัวลอย','Liftoff','ใช้ตาเหยี่ยวหยุดบอสตอนลอยตัว','Aim an ace while the boss floats.','ace',1,60,174,'slow'],
  ['เมโมรี','Memory','เงาจดจำ','Paper echo','สลับสายที่ส่ง บอสจำการลงสนามซ้ำได้','Rotate roles. The fox echoes repeated dispatches.','area',1.04,81,96,'drain']
].map(([th,en,wt,we,dt,de,counter,power,speed,range,trait],id) => ({
  id, name:text(th,en), warning:text(wt,we), desc:text(dt,de), counter,
  escort:phaseKit[id][0],stance:text(phaseKit[id][1],phaseKit[id][2]),reply:replies[id],
  kind:'boss',role:'elite',hp:Math.round(1000*power),atk:52,speed,range,period:1.7,trait,fx:[trait],fly:false
}))
