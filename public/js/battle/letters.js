// One line per letter. Each space is a timed wave and equal letters form a staggered pack.
// A–E: locals. a–e: travelers from the previous island. Symbols are posture presets,
// e.g. ! reinforce, ? commander, # boss. Old route scripts remain replayable by ID.
export const LETTERS = [
`จดหมายฉบับแรก|First delivery|A # A
ทางเดินไม้|Boardwalk|AA B A AA
ก่อนเรือออก|Last ferry|B AA B AB
ตู้แดงปลายสะพาน|Red postbox|C A BB A
ขนปีกสีเทา|Grey feather|A B# AA A
ข้าวเช้าริมอ่าว|Breakfast by the bay|AAA C AA BB
เงาบนผิวน้ำ|A shadow afloat|D A BD C
ลมเปลี่ยนทิศ|Turning wind|B D AC BA
รอยเข็มบนซอง|Pinpricks|E C AB DE
พัสดุหาย|Missing parcel|C B# EA AB
ไฟหน้าท่า|Harbor light|BB CE DA CB
ไปรษณีย์ทางฟ้า|Air mail|D AD CA DE
กระเป๋าสุดท้าย|Last satchel|A CEE AA BC
ปลายรุ้ง|Rainbow's end|BA CD AE DA
เสียงจากประภาคาร|Lighthouse call|CA D# EA BB DE`,
`แสงโคมแรก|First lantern|BA AC BAA DE AC! 
เรือหางยาว|Longtail boat|DA BCA dA AEA ?B
ตั๋วสองใบ|Two tickets|AAB EEC AB? AD BC
จดหมายเปียกน้ำ|Rain-soaked letter|BD ACc DE DB ?A
ตราประทับใต้ท้องเรือ|Below deck|BA #C AE BD CA
แผงขนม|Sweet stall|AAA CBA AEd C! BA
ลัดคลอง|Canal shortcut|DDB BA DA CBB! DE
เรือมารับ|A boat awaits|EC BcA ED AAB ?A
ฝูงปลาใต้แสงโคม|Lantern fish|AE EdA BC EE BA
แสงเทียนกลางน้ำ|Floating candle|AB AC# ED DD B!
เสียงแจวเรือ|Sound of oars|BCA EDE CA D! BA
สะพานข้ามโค้ง|Canal bend|DAB ADd EC CAA ?B
ฝากให้แม่ค้า|To the vendor|BE CCa DA BE A!A
ก่อนโคมดับ|Before lights out|AAC EDB AAE DB ?C
โคมดวงสุดท้าย|Last lantern|BB A# B!Aa DD ?C B!`,
`ปีกกระดาษ|Paper wings|DA AB CC BAE Ae
ลมจากทิศเหนือ|North wind|AA Bd DCE Aa BC
ทางชัน|Uphill|DE CcA DD Eb ACA
หมวกปลิว|Lost cap|Be AA BDC CB ?D
หลังใบพัด|Behind the blades|DAC #a BE CC D!
รวงข้าวเอน|Bent grain|AB ACD Ed B! AC
เชือกขาด|Broken string|CAD AAB Ec DA ?C
ไปรษณีย์ว่าว|Kite mail|CC BAE AC EA D!
กระจกหอสูง|High window|DB EAc CA BC ?E
เนินแกะเมฆ|Cloud hill|DCb A#E BDa AAD CB b!DB
ใบพัดหมุนย้อน|Backspin|BaD AC DEE cA ?B
เส้นด้ายสีส้ม|Orange thread|CAE CAe BBA EC D!
เนินสุดท้าย|Last climb|AD BEB DC CcE ?A
บ้านหลังทุ่ง|Over the field|CD EBd BAA CE ?D
ก่อนลมเปลี่ยน|Before the turn|DAB #CD! ECa BD ?A DC!`,
`จันทร์เสี้ยว|Crescent|BA DAc EBB Cc AB
หมอกหน้าผา|Cliff fog|CC BAE Bd DA ?E
แผนที่ดาว|Star map|DE AAc CE BB EA
ถนนไร้ไฟ|Dark road|AAB EdC BA DE ?B
เสียงระฆัง|The bell tolls|BA D#C CE DA B!
ลายมือที่หายไป|Vanishing ink|CE EBA Dc AD ?B
ค้างคาวคืนฝน|Rain bats|CCC DBa AE EB C!
หมึกสีเงิน|Silver ink|BD EEc CC DA ?B
ใต้หอระฆัง|Belfry|AE CCB AB Dd EE
เงาที่สอง|Second shadow|DBC #E BAaD CD ?A
ห้องเก็บดาว|Star vault|ABd EB CDE BA ?C
ส่งก่อนจันทร์ตก|Before moonset|DAA DC BEc C! EE
กุญแจหิน|Stone key|BE BdD EC AB ?C
ตรากลางความมืด|Midnight seal|BCA ECD ABd EE ?D
จดหมายไร้แสง|Lightless letter|BC #DE AAc CB ?E DA!`,
`ผลแรกของฤดู|First fruit|DA AEc BB CCA ?E
ทางลื่น|Slippery trail|CCC DBa AE DC B!
เรือนแพกลางสวน|Orchard raft|BA DEb AC EEB ?C
รอยเท้าจิ๋ว|Small tracks|AAB AAE Cd DC AB!
เมล็ดในจดหมาย|A seed inside|CDB #EA AAB DbB ?C
รถผลไม้|Fruit cart|DCE DAa BB DE ?A
นกขโมยผล|Fruit thieves|CeC DAA BC EE ?D
บนยอดมะม่วง|Treetops|ACA BEc CC EB DB
กลิ่นข้าวเหนียว|Sticky rice|AB DDE Aa BC ?C
แผงขายเงาะ|Rambutan stall|DB E#C CAA BD EA!
บ่ายฝนพรำ|Afternoon rain|AAD BEA CE Dd ?B
สวนใครสวนมัน|Dividing line|BAA DCE EE CA ?D
กล่องข้าวที่หก|Spilled lunch|EC DaD CAC Bb EE
ทางข้ามคลอง|Stepping stones|DAC EEb DC BAA ?D
มะม่วงลูกสุดท้าย|The last mango|ABD #EE CAa DC ?B BD!`,
`ยามน้ำลง|Low tide|CA BDd AA EC CB
หินปะการัง|Coral stone|BB CEA DE CC ?B
แก้วแตก|Broken glass|ACA EBa AB DC B!
ลอยขึ้นมา|Surface|DCC AAb EE CA ?B
จดหมายในขวด|Bottle post|CE #BD AA CA ?E
ทุ่นกระดิ่ง|Bell buoy|BA DAe CC BB ?D
ทางลงวิหาร|Sunken steps|ECD CBd BA E! AA
ระลอกคลื่น|Ripples|AAE BCC AD EEd ?B
ตู้ปลาหาย|Lost aquarium|DB ACC EEd DB ?C
ผนึกมุก|Pearl seal|CAB #EC Bd AA E!
แสงจากเบื้องล่าง|Light below|CCB DEA BDa AB ?C
ฝูงม้าน้ำ|Seahorse shoal|EE CdE BD AA ?B
ท่าเรือใต้น้ำ|Sunken quay|DCB BAa ECE BA ?D
บันทึกนักดำน้ำ|Diver's note|AB CDC AEb CC ?E
เสียงในหอย|Song in a shell|CED #BB AAE DC ?C EB!`,
`เกล็ดแรก|First flake|ACB DBa EA CC ?B
รองเท้าหิมะ|Snow boots|CCC AEb BD DA C!
ของหวานเย็น|Frozen treat|BAe AED DC BE ?A
เส้นทางน้ำแข็ง|Ice road|BDC CAa BE DA ?E
ใบสั่งโกโก้|Hot cocoa order|ABA #EC Bd CB ?D
เลื่อนบรรทุก|Freight sled|CE ADC BBb EC DA
ขนมละลาย|Meltdown|DAA BCE Ae CA ?B
ผ้าพันคอ|Long scarf|BEA DCb CE BB ?A
อุโมงค์เย็น|Cold tunnel|ACD CEB DBe AA ?C
ทางกลับของเพนกวิน|Penguin trail|CBB D#A EC CA B!
เขตลูกเห็บ|Hail zone|DD CAE BBb CD ?A
จดหมายแช่แข็ง|Frozen mail|BEC ADd EE CB ?B
หิมะลวงตา|Whiteout|AAC BDB EAe CC ?D
ตรงขอบฟ้า|The ridgeline|DCA BEb CEA DB ?B
รอยเท้ายักษ์|Giant footprints|BBC A#D ECa DD ?E AC!`,
`ไขลานตอนเช้า|Morning winding|ACB EDc BA CB ?D
กริ่งส่งของ|Doorbell|BBC AAD CE BA ?E
ตั๋วเที่ยวเดียว|One-way ticket|EDC BBA De AA ?C
รางสลับ|Switchback|CAB DBc EE CB ?D
พัสดุตรงเวลา|On the dot|ACD #EA BC Aa ?E
เข็มนาทีหาย|Missing minute|CEA BBd AD EC ?B
หลังตู้เซฟ|Behind the safe|CCD ABb DE BA ?A
สถานีช่าง|Workshop stop|ADA CDE BBe EC ?C
รอบดึก|Night shift|BEC CAa DB EA ?D
เสียงระฆังบอกเวลา|Chiming hour|CBA #EC DD AE B!
สกรูตัวเล็ก|Tiny screw|AAB DCA EBd CD ?E
ทางรถไฟสายเก่า|Old railway|DBC EBa CC AE ?D
แสตมป์ผิดเวลา|Wrong postmark|ACE BBb CEA DD ?B
ชานชาลาสุดท้าย|Last platform|CDE BAa EDB CC ?A
หนึ่งนาทีก่อนออก|One minute left|CAB D#E ECb AD ?B CE!`,
`กระดาษสีชาด|Scarlet paper|DAA BCb AE CC ?B
หัวขบวน|Leading float|BBD CAe DA EA ?C
ปลายหางมังกร|Dragon tail|cAB EDC Bab CAA ?D
ซุ้มโคม|Lantern arch|ECB BAa CD EE ?A
คำอวยพร|Good wishes|ADC B#E BA CC D!
กลองใบใหญ่|Big drum|CCA EDb BC AA ?D
ปมเชือกแดง|Red knot|DEB ABc CD BB ?E
เถ้าธูป|Incense ash|BCA DEA BAd CC ?B
เรือมังกร|Dragon boat|AAB BDE EC Da ?B
หน้ากากกระดาษ|Paper mask|DBC #EA BC AA ?E
เต้นตามจังหวะ|Dance step|CBB DAc CE AA ?B
ลานประลอง|Festival ring|DAE BCa DE CB ?C
บนหลังคา|Rooftops|BBD EBA CDe AA ?D
คำขอสุดท้าย|One last wish|ECA DBb EEB CD ?A
ส่งมังกรกลับบ้าน|Homeward dragon|BAC #DE ABa CC ?B DE!`,
`เมฆแรก|First cloud|DAC BEb CA EA ?C
ท่อระบายน้ำ|Rain channel|AAD CEB BAe DE ?A
ในเงาร่ม|Under the brolly|DDB AAc EE BC ?A
เสียงฟ้าร้อง|Thunder roll|BCC EDA ACb DB ?C
สายล่อฟ้า|Lightning rod|ADE #BC EA DA ?B
ฝนพัดย้อน|Cross rain|EEC BDA CC AE ?D
หยดน้ำบนซอง|Wet envelope|AAC BEb DCA EB ?D
สวนฝน|Rain garden|CAB EDd BC EA ?C
ตึกหลบฝน|Shelter|DEB CAA DBb EC ?B
สะพานเมฆ|Cloud bridge|CAC #BD EE Da B!
ใต้รางน้ำ|By the gutter|AED DBA ACc BE ?D
ทางแยกฟ้าผ่า|Flash fork|BCC DAb EEC BA ?A
จดหมายไม่เปียก|Dry mail|DAE BBE CAc CD ?A
ก่อนฟ้าสาง|Before sunrise|EAD CCb DDE BA ?C
ดวงตาพายุ|Storm eye|DEC A#B ECb DA ?B BE!`,
`ตั๋วขึ้นดาว|Star ticket|ABC EDd BA CE ?B
ท่าเรือลอยฟ้า|Sky wharf|CCD BAE ACb EB ?A
รหัสกลุ่มดาว|Constellation code|EDB ACc CE AA ?B
ลานแรงดึง|Gravity yard|BAA EDC BBa CD ?E
ซองจดหมายแสง|Light mail|CEA #DB AC EB ?D
หินกลางอากาศ|Floating rock|EEC DAb CB AC ?D
ดาวหลงทาง|Wandering star|ABD CCA EBe DA ?C
หอนาฬิกาดาว|Astral clock|DCE BAc EE BB ?C
สมุดเดินเรือ|Ship's log|BAC DDd AC EB ?E
รอยฝุ่นดาว|Stardust trail|CBA E#D AC BE C!
ทางช้างเผือก|Milky Way|AAB DEC ECa DE ?B
ข้ามวงโคจร|Orbit crossing|ECB BAb CCD DA ?E
ศูนย์กลางฟ้า|Celestial center|DDC EAB CBb AC ?E
ตู้จดหมายวงแหวน|Ring post|BAD CCE DBe AB ?C
ปลายหางดาว|Comet's end|EBC D#A CCa EB ?D DE!`,
`ประตูทิศตะวันออก|East gate|BAC EDc BA CE ?D
ห้องคัดแยก|Sorting hall|DDD BAE AEc CB ?A
ตราสีทอง|Gold stamp|BCE DAb CAB ED ?C
เส้นทางลับ|Hidden route|AAC EDB CCd BA ?E
ผู้ส่งนิรนาม|Unknown sender|DCB A#E EC BB ?C
เงาไปรษณีย์|Postal shadow|EAB DdC ACB EE ?A
ห้องจดหมายหาย|Dead letter office|CBE BDA ECb CA ?D
ลายมือคุ้นตา|Familiar hand|AAD EBC CBa EE ?B
ทางกลับบ้าน|Way home|DCA BBe EAC CD ?B
เรื่องที่ยังไม่ได้เล่า|Untold story|EBD #CA DA BE C!
ชื่อบนซอง|Name on the envelope|CAD EBb BCA EE ?D
ก่อนระฆังดัง|Before the bell|BEC DCA EAd CB ?B
หมึกหยดสุดท้าย|Last drop of ink|DBB CEA ACc DB ?E
หน้าต่างบานแรก|First window|ECA BDb CDA BE ?A
ถึงคนส่งจดหมาย|To the courier|BDE #AC CDb EA ?C DE! AB!`
].map(island => island.split('\n').map(line => {
  const [th,en,raw] = line.trim().split('|')
  return {name:{th,en},groups:raw.split(' ')}
}))
