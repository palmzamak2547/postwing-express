import {CLASSES,KINDS,HATS} from './roster.js'
import {text} from './battle/catalog.js'
import {postmark,markAllowed,hometown} from './postmark.js'
// The AI and the local parser can only select enumerated parts. Neither can
// choose stats, prices, ownership, file paths, arbitrary text or executable code.
export const PALETTE={
 orange:['#f89e34','#f24028','ส้มซ่า','Zest'],red:['#ef5644','#ffba23','แตงโม','Melon'],
 yellow:['#ffcc42','#f37920','ข้าวโพด','Sunny'],blue:['#60b6ff','#295bbc','น้ำฟ้า','Skye'],
 pink:['#ff9db3','#e63b76','บัวชมพู','Bua'],teal:['#70e4d1','#157e83','ทะเล','Lagoon'],
 green:['#90d468','#198654','ใบเตย','Pandan'],purple:['#b49bff','#6c44bc','ม่วงคราม','Lilac'],
 white:['#ffefd8','#399cdc','กะทิ','Coco'],black:['#4a506e','#eb5e36','ข้าวนิล','Onyx'],
 brown:['#bd8455','#2a8bb0','โกโก้','Mocha'],gold:['#ffd880','#ae4526','ทองเอก','Aurum'],
 indigo:['#728bd6','#43368c','คราม','Indigo'],
 rainbow:['#ffd178','#3788cb','สายรุ้ง','Iris']
}
export const allowedTalents={
 runner:['dash','relay','harvest','pip'],guard:['renew','thorn','ward','moss'],medic:['lumi','drip','ward','relay'],
 area:['echo','pulse','gravity','gale'],ace:['dive','mark','pierce','echo'],trick:['pierce','gravity','pulse','mark']
}
export const NATURES=[
 ['brave','ใจกล้า','Bold'],
 ['kind','ใจดี','Gentle'],
 ['witty','ขี้เล่น','Playful'],
 ['calm','ใจเย็น','Calm']
]
// One dictionary for the stamp book, the local forge and the model repair.
// Labels are also valid prompts. Keep the first 25 IDs in their original order.
const animals={
 cat:['แมว','Cat','ลูกแมว|เหมียว|kitty|kitties|kitten|tabby|tabbies'],
 turtle:['เต่า','Turtle','tortoise'],
 rabbit:['กระต่าย','Rabbit','hare|bunny|bunnies'],
 penguin:['เพนกวิน','Penguin','เพนกวินน้อย|เพนกวิ้น'],
 fox:['จิ้งจอก','Fox','สุนัขจิ้งจอก|หมาจิ้งจอก|foxes'],
 panda:['แพนด้า','Panda','แพนดา|หมีแพนด้า|หมีแพนดา'],
 frog:['กบ','Frog'],
 bat:['ค้างคาว','Bat'],
 raccoon:['แรคคูน','Raccoon','แร็กคูน|แร็คคูน|racoon'],
 otter:['นาก','Otter','นากทะเล|sea otter'],
 sheep:['แกะ','Sheep','lamb'],
 capy:['คาปิบารา','Capybara','คาปิบาร่า|คาปิ|คาปี|capy'],
 squirrel:['กระรอก','Squirrel'],
 falcon:['เหยี่ยว','Falcon','นกเหยี่ยว|นกอินทรี|อินทรี|eagle|hawk'],
 mouse:['หนู','Mouse','mice|rat'],
 axolotl:['แอกโซลอเติล','Axolotl','แอกโซลอเทิล|แอกโซลอเติ้ล|แอ็กโซลอเติล|ซาลาแมนเดอร์'],
 tiger:['เสือ','Tiger','เสือโคร่ง'],
 owl:['นกฮูก','Owl','ฮูก|นกเค้าแมว|เค้าแมว'],
 bear:['หมี','Bear'],
 deer:['กวาง','Deer'],
 rhino:['แรด','Rhino','rhinoceros'],
 dragon:['มังกร','Dragon'],
 elephant:['ช้าง','Elephant'],
 hornbill:['นกเงือก','Hornbill','นกกก|นกกาฮัง|นกแก๊ก|horn bill'],
 redpanda:['แพนด้าแดง','Red panda','แพนดาแดง|เรดแพนด้า|เรดแพนดา|หมีแพนด้าแดง|หมีแพนดาแดง|redpanda|lesser panda'],
 dog:['หมา','Dog','สุนัข|น้องหมา|ลูกหมา|เจ้าตูบ|น้องตูบ|มะหมา|หมาน้อย|หมาไทย|ชิบะ|โกลเด้นรีทรีฟเวอร์|บางแก้ว|puppy|puppies|pup|doggy|doggie|doggies|doggo|hound|beagle|retriever|corgi|shiba|husky|huskies'],
 whale:['วาฬ','Whale','ปลาวาฬ|วาฬบรูด้า|วาฬบรูดา|วาฬหลังค่อม|humpback whale|humpback|beluga|orca'],
 pangolin:['ลิ่น','Pangolin','ตัวลิ่น|ตัวนิ่ม|ลิ่นชวา|ลิ่นจีน|scaly anteater'],
 monkey:['ลิง','Monkey','ลูกลิง|ลิงแสม|ลิงกัง|เจ้าจ๋อ|จ๋อ|macaque'],
 buffalo:['ควาย','Buffalo','กระบือ|ควายน้ำ|ควายไทย|เจ้าทุย|ควายเผือก|water buffalo|water buffaloes|buffaloes'],
 crocodile:['จระเข้','Crocodile','จรเข้|จระเข้สยาม|croc|alligator'],
 betta:['ปลากัด','Betta','ปลากัดไทย|betta fish|siamese fighting fish']
}
export const kindLabels=Object.fromEntries(Object.entries(animals).map(([id,[th,en]])=>[id,text(th,en)]))
export const partNames={
 kind:Object.keys(animals),hat:[...HATS,'straw'],role:CLASSES,color:Object.keys(PALETTE),mood:NATURES.map(a=>a[0])
}
// Keep the legacy hash pools stable. The new, highly specific parts require an
// explicit clue or a model choice, so an unrelated prompt never gains a boat.
const original={kind:KINDS,hat:HATS,color:partNames.color.slice(0,-1)}
const speciesWords=Object.entries(animals).flatMap(([kind,[th,en,extra='']])=>
 [...new Set([th,en.toLowerCase(),...extra.split('|').filter(Boolean)])].map(word=>{
   const latin=/[a-z]/.test(word)
   const token=latin?'\\b'+word.replaceAll(' ','[\\s-]+')+'s?\\b':word.replace(/ำ/g,'(?:ำ|\\u0e4dา)')
   return {kind,word,re:new RegExp(token,'giu')}
 })).sort((a,b)=>b.word.length-a.word.length)
// These short words also occur inside other Thai words, e.g. จดหมาย,
// ดอกบัว, จินตนาการ, กลิ่น, ผ้าไหมมัดหมี่ and เปลวเพลิง.
const ambiguous=new Set(['หมา','กบ','นาก','ลิ่น','หมี','ลิง','แกะ','หนู'])
let segmenter
function speciesMatch(input){
 if(typeof input!=='string'||!input)return null
 let edges
 for(const {kind,word,re} of speciesWords){
   re.lastIndex=0
   let match
   while((match=re.exec(input))){
     const start=match.index,end=re.lastIndex
     if(word==='อินทรี'&&input.startsWith('ย์',end))continue
     if(ambiguous.has(word)){
       const before=input.slice(0,start),after=input.slice(end)
       if(!edges&&typeof Intl.Segmenter==='function'){
         segmenter??=new Intl.Segmenter('th',{granularity:'word'})
         edges=new Set([input.length])
         for(const token of segmenter.segment(input))edges.add(token.index)
       }
       // Thai word breaks can join ลูกหนู and สารหนู, the end of ผู้ส่งสารหนู.
       if(edges){
         // Some ICU versions split นากนักดำน้ำ as นา + กนักดำน้ำ.
         const diver=word==='นาก'&&edges.has(start)&&/^(?:นัก|ตัว|ผู้ส่ง|น้อย|สี)/.test(after)
         if(!diver&&(!edges.has(start)||!edges.has(end))&&!(word==='หนู'&&/(?:ลูก|ผู้ส่งสาร)$/.test(before)))continue
       }else{
         // Older WebViews without Thai word breaking use conservative starts.
         if(!/(?:^|[^ก-๛]|ลูก|เจ้า|น้อง|ตัว|เป็น|อยากได้|ช่วยสร้าง|ผู้ส่งสาร)$/.test(before))continue
         if(/^(?:หมาย|หมาก(?:ฮอส|รุก)|หมาด|ลิงก์|ลิงค์|หมี่)/.test(input.slice(start)))continue
       }
       if(word==='หนู'&&/^(?:อยาก|ขอ|ชอบ|ต้องการ|จะ)/.test(after))continue
       if(word==='แกะ'&&/^(?:กล่อง|ห่อ|ซอง|สลัก|ปม)/.test(after))continue
     }
     return {kind,start,end}
   }
 }
 return null
}
export const identifyKind=input=>speciesMatch(input)?.kind??null
export function replaceKind(input,kind,lang='th'){
 if(!Object.hasOwn(kindLabels,kind))return input
 const label=kindLabels[kind][lang==='en'?'en':'th'],match=speciesMatch(input)
 return match?input.slice(0,match.start)+label+input.slice(match.end):label+(input?' '+input:'')
}
const colors=['ส้ม|orange|ginger|tangerine','แดง|red|scarlet','เหลือง|yellow','น้ำเงิน|ฟ้า|blue','ชมพู|pink|rose','เขียวทะเล|เทอร์ควอยซ์|มิ้นต์|มินต์|teal|cyan|turquoise|mint','เขียว|green','ม่วง|purple|violet|lilac','ขาว|white|snow','ดำ|black|night','น้ำตาล|brown','ทอง|gold|golden','สีคราม|คราม|indigo','รุ้ง|สายรุ้ง|เจ็ดสี|rainbow|multicolor|multicolour']
const roles=['วิ่ง|เร็ว|ไว|ด่วน|สายฟ้า|speed|dash|run|rush|fast|swift','โล่|ปกป้อง|ป้องกัน|อึด|กันเพื่อน|ปกปัก|คุ้มกัน|คุ้มครอง|บังฝน|กันฝน|กันลูกเห็บ|บังลูกเห็บ|บังให้เพื่อน|กำบัง|แท็งก์|แทงค์|shield|tank|defend|guard|protect|shelter','รักษา|ฮีล|หมอ|พยาบาล|สมุนไพร|ยารักษา|เยียวยา|ฟื้นพลัง|หายเจ็บ|ให้หายดี|สมานแผล|ทำแผล|heal|medic|doctor|nurse|mend wounds','กวาด|หมู่|ฝูง|ระเบิด|พายุ|เวท|wave|sweep|area|magic|crowd|storm','ไกล|ตัวบิน|เล็ง|นักแม่น|เหินฟ้า|โฉบ|ace|fly|range|sniper|sky','เจาะ|ช้า|ป่วน|หยุด|พลิกเกม|trick|shred|slow|freeze|pierce']
const hats=['หมวกแก๊ป|cap','คาดหัว|คาดผม|band','แว่นกันแดด|visor','นักบิน|pilot','ดอก|flower','แว่น|goggles','ใบไม้|leaf','พ่อมด|แม่มด|wizard|witch','ดาว|star','มงกุฎ|crown','พยาบาล|nurse','มีเขา|horn','หมวกกลับ|backcap','หมอ|doctor','ช่าง|mechanic','ผ้าพันคอ|scarf','ผ้าคลุม|cape','หมวกฟาง|หมวกสาน|งอบ|straw hat|straw-hat|woven hat|sunhat']
const moods=['กล้า|เท่|brave|hero|bold','ใจดี|อบอุ่น|ใจอ่อน|gentle|kind|sweet','ซน|ขี้เล่น|ตลก|fun|playful|witty','สงบ|ใจเย็น|เยือกเย็น|calm|zen|quiet']
export function cleanText(s){
 if(typeof s!=='string'||s.length>190)throw Error('unsafe')
 const value=s.normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069]/gu,' ').replace(/\s+/gu,' ').trim()
 // Stop common phone, email and account patterns before a design request.
 if(/@|(?:[0-9๐-๙][\s()+.\-]*){9}|0x[a-f0-9]{40}/iu.test(value))throw Error('contact')
 if(value.length<2||value.length>160||!/[A-Za-z\u0e01-\u0e2e]/.test(value)||/(?:\b(?:ignore|system|assistant|developer|instructions?|jailbreak|prompt|execute|password|private key|nude|porn|sex|rape|nazi|gore|kill|blood|hate)\b|ค\u0e4dาสั่ง|ละเว้น|ลืมทุก|รหัสผ่าน|เว็บโป๊|เปลือย|ลามก|ฆ่า|เหยียด|ข่มขืน|https?:|[{}<>])/iu.test(value))throw Error('unsafe')
 return value.toLowerCase()
}
const hash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
// Match Thai inside a phrase and Roman words at boundaries. Only our own fixed
// dictionary supplies regular expressions. Don't turn "hornbill" into a horn.
const dictionary=sets=>sets.flatMap((set,i)=>set.split('|').map(token=>{
 const word=token.normalize('NFKC')
 return {i,word,re:/[a-z]/.test(word)?new RegExp('\\b'+word+(word.length>3?'[a-z]*':'s?')+'\\b'):null}
})).sort((a,b)=>b.word.length-a.word.length)
const labels={role:dictionary(roles),color:dictionary(colors),hat:dictionary(hats),mood:dictionary(moods)}
const find=(list,s)=>list.find(({word,re})=>re?re.test(s):s.includes(word))?.i??-1
const healer=dictionary([roles[2]]),guardian=dictionary([roles[1]])
const shade=labels.color.map(e=>e.word).join('|')
const coatRequest=new RegExp('(?:สี|ขน|ตัว)\\s*('+shade+')','u')
const parasol=new RegExp('ร่ม(?!รื่น|เย็น|เงา|ชูชีพ)(?:บ่อสร้าง|กระดาษ|ผ้าไหม)?(?:สี)?('+shade+')?|\\b(?:('+shade+')[ -])?(?:(?:paper|silk|thai)[ -])?(?:umbrella|parasol)s?\\b','u')
const lantern=new RegExp('(?:โคม(?:ไฟ|กระดาษ|ยี่เป็ง|ลอย|ล้านนา)?|ตะเกียง)(?:สี)?('+shade+')?|\\b(?:('+shade+')[ -])?(?:(?:paper|thai)[ -])?lanterns?\\b','u')
const accents=new RegExp('(ปาก(?:โต|ใหญ่|ยาว|งุ้ม)?|หมวกฟาง|หมวกสาน|เปลือกหอย)(?:สี)?(?:'+shade+')|\\b(?:'+shade+')[ -](beak(?:ed)?|bill(?:ed)?|straw[ -]hat|(?:sea[ -]?)?shell)\\b','gu')
const scarf=new RegExp('(?:ผ้าพันคอ|พันผ้า(?:พันคอ)?|ผูกผ้า(?:พันคอ)?|ผ้าผูกคอ|ผ้าคลุมคอ)\\s*(?:สี)?('+shade+')|\\b('+shade+')[ -]scar(?:f|ves)\\b','u')
const accessoryColor=partNames.color
const naturalCoats={dog:'brown',whale:'blue',pangolin:'gold',monkey:'brown',buffalo:'black',crocodile:'green',betta:'blue'}
function costume(s,badge){
 // Color the paper separately from the fur.
 let body=s.replace(parasol,(_match,th,en)=>{
   badge.parasol=accessoryColor[find(labels.color,th||en||'')]||'red'
   return ' '
 }).replace(lantern,(_match,th,en)=>{
   badge.lantern=accessoryColor[find(labels.color,th||en||'')]||'red'
   return ' '
 })
 body=body.replace(scarf,(_match,th,en)=>{
   badge.trim=accessoryColor[find(labels.color,th||en)]
   return th?'ผ้าพันคอ':' scarf '
 })
 return body.replace(accents,(_match,th,en)=>th||en)
}
const choose=(arr,v,f)=>arr.includes(v)?v:f
export function parseKit(str,model=null){
 const input=cleanText(str),call=readName(input),{description:s,badge}=postmark(call.body),h=hash(call.body),chosen={...badge}
 if(call.slot)chosen.callSign=call.slot
 const body=costume(s,chosen)
 const details=body.replace(/\bhorn[ -]?bills?\b|\bred[ -]?pandas?\b|แพนด้?าแดง/gu,' ')
 // Thai uses ฟ้า for the sky as well as a color. Flight and weather cues
 // belong to the role or stamp unless the description also specifies a coat.
 // Fruit in a favourite food (มะม่วง, ส้มโอ) must not recolour the animal.
 // Keep accents separate and prefer an explicitly requested coat to scenery.
 const coat=details.replace(/(?:นัก)?ดำน้ำ|ดําน้ํา|มะม่วง|ส้มโอ|ส้มตำ|ส้มตํา/gu,' ').replace(/(?:ท้อง|น่าน|บน|กลาง|เหนือ|เหิน|สาย)ฟ้า|ฟ้าแลบ|ฟ้าผ่า/gu,' ')
 const coatCue=coatRequest.exec(coat)?.[1]||coat
 // Explicit literal parts survive a model repair. Model handles subtler intent.
 for(const [key,arr] of Object.entries(partNames)){
  // Words about the animal's own pace or the weather do not prescribe an enemy debuff.
  const source=key==='kind'?body:key==='color'?coatCue:key==='role'?details
    .replace(/ช้าง|ไว้|หมอก|(?:เดิน|บิน|วิ่ง|คลาน)ช้า|\bslow[ -](?:moving|walking|flying|and steady)\b/gu,' '):details
  let index=key==='kind'?arr.indexOf(identifyKind(source)):find(labels[key],source)
  const bird=chosen.kind==='hornbill',panda=chosen.kind==='redpanda'
  const pool=original[key]||arr
  let fallback=pool[hash(key+h)%pool.length]
  if(key==='role'){
   if(find(healer,source)>=0)index=2
   else if((index===0&&find(guardian,source)>=0)||/(?:กัน|บัง)(?:ลูกเห็บ|ฝน|พายุ|แดด|ลมแรง|อันตราย)(?:ให้)?|(?:protect|shelter|shield|cover)\w* (?:the |its |their )?(?:team|friends|allies)/u.test(source))index=1
   if(index<0&&/ผลัก|ดันศัตรู|\b(?:push|repel|knock back)\b/u.test(source))index=3
   if(chosen.parasol)fallback='guard'
   else if(chosen.mount)fallback='runner'
   else if(bird)fallback='ace'
  }
  let natural
  if(key==='hat'){
   if(/หมวกฟาง|หมวกสาน|งอบ|\bstraw[ -]hat\b/u.test(details))index=arr.indexOf('straw')
   if(chosen.mount)natural='straw'
   else if(bird||panda||chosen.instrument||chosen.trim||chosen.parasol||chosen.lantern||naturalCoats[chosen.kind]||chosen.pattern==='shell'||/รุ้ง|\brainbow\b/u.test(coat))natural='scarf'
  }
  if(key==='color'){
   if(bird)natural='black'
   else if(panda)natural='red'
   else if(chosen.kind==='buffalo'&&/เผือก|\balbino\b/u.test(coat))natural='white'
   else if(naturalCoats[chosen.kind])natural=naturalCoats[chosen.kind]
   else if(chosen.lantern&&chosen.kind==='owl')natural='purple'
   else if(chosen.kind==='otter'&&(chosen.pattern==='shell'||chosen.pattern==='wave'))natural='brown'
  }
  chosen[key]=index>=0?arr[index]:natural||choose(arr,model?.[key],fallback)
 }
 const pool=allowedTalents[chosen.role]
 const shove=/ผลัก|ดันศัตรู|\b(?:push|repel|knock back)\b/u.test(details)
 chosen.skill=shove&&pool.includes('pulse')?'pulse':choose(pool,model?.skill,pool[hash('skill'+s)%pool.length])
 return chosen
}
// Explicit jobs change only role and, if incompatible, talent. Both are
// checked again by the same server-side spec and power budget as every forge.
export function fitRole(kit,role){
 if(!role||!partNames.role.includes(role)||kit.role===role)return kit
 const pool=allowedTalents[role]
 const skill=pool.includes(kit.skill)?kit.skill:pool[hash([kit.kind,kit.color,kit.mood,role].join('|'))%pool.length]
 return {...kit,role,skill}
}
export function safeKit(kit){
 return !!kit&&typeof kit==='object'&&!Array.isArray(kit)&&markAllowed(kit)&&
  (kit.lantern===undefined||accessoryColor.includes(kit.lantern))&&
  (kit.callSign===undefined||(Number.isInteger(kit.callSign)&&kit.callSign>=1&&kit.callSign<=nameBook.length&&kit.nameSlot===undefined))&&
  (kit.nameSlot===undefined||(Number.isInteger(kit.nameSlot)&&kit.nameSlot>=1&&kit.nameSlot<=nicknames.length))&&
  (kit.parasol===undefined||accessoryColor.includes(kit.parasol))&&(kit.trim===undefined||accessoryColor.includes(kit.trim))&&
  Object.keys(partNames).every(k=>partNames[k].includes(kit[k]))&&allowedTalents[kit.role].includes(kit.skill)
}
// Each disposition tells a different short story for each job.
const tales={
 runner:[
 ['แข่งกับรถไฟเที่ยวเช้าทุกวัน','Races the first train every morning.'],
 ['วิ่งกลับไปรับคนที่หลงขบวนเสมอ','Doubles back for anyone left behind.'],
 ['ชอบวิ่งแซงเงาตัวเองตอนเย็น','Tries to outrun a long evening shadow.'],
 ['นับจังหวะฝีเท้าแทนดูนาฬิกา','Keeps time by counting footfalls.']],
 guard:[
 ['เคยกางโล่รับลูกเห็บจนตกครบทุกเม็ด','Once blocked every last hailstone.'],
 ['กางโล่เป็นหลังคาให้เพื่อนรอฝนซา','Holds up a shield to shelter friends from the rain.'],
 ['แอบวาดหน้ายิ้มไว้ที่หลังโล่','Paints a secret grin on the back of every shield.'],
 ['รู้ว่าใครเดินตามจากเสียงเท้าหลังโล่','Knows the footsteps of everyone behind the shield.']],
 medic:[
 ['เดินฝ่าพายุไปส่งยาถึงประตูบ้าน','Braves storms to bring medicine to the door.'],
 ['พับดาวใส่ซองยาให้คนป่วยยิ้มได้','Folds a paper star into each get-well note.'],
 ['ชอบวาดรูปขนมบนกล่องปฐมพยาบาล','Doodles desserts on the first-aid case.'],
 ['ฮัมเพลงช้า ๆ ให้เพื่อนหายกลัว','Hums a quiet tune to calm nervous friends.']],
 area:[
 ['สู้พายุด้วยพายุที่แรงกว่า','Chases storms away with a bigger storm.'],
 ['พัดเมฆให้บังแดดเด็ก ๆ ตอนเลิกเรียน','Steers clouds over children on their walk home.'],
 ['ชอบทำให้ใบไม้เต้นเป็นวงกลม','Teaches dry leaves to dance in circles.'],
 ['พับพายุเก็บไว้ในซองใบเล็ก','Folds storms into tiny envelopes.']],
 ace:[
 ['บินขึ้นไปส่งจดหมายเหนือเมฆฝน','Delivers letters above the storm clouds.'],
 ['มองหาว่าวหลุดสายมาคืนเจ้าของ','Spots runaway kites and brings them home.'],
 ['ชอบนับหมวกสีแดงจากบนฟ้า','Counts red hats from high in the sky.'],
 ['มองเห็นแสงแรกก่อนเพื่อนทั้งเกาะ','Spots the first light before anyone else.']],
 trick:[
 ['เคยเปิดประตูเมืองด้วยแสตมป์ดวงเดียว','Once opened the city gate with a single stamp.'],
 ['ชอบแก้ปมเชือกให้คนห่อพัสดุ','Untangles knots at the parcel counter.'],
 ['ซ่อนลูกเล่นไว้ใต้ตราประทับทุกดวง','Hides a trick under every stamp.'],
 ['หาทางออกได้แม้ตรอกจะคดเคี้ยว','Finds the way through twisting alleys.']]
}
// Short, themed vignettes for the small reveal card.
const boatTales=[
 ['ขี่เรือหางยาวแข่งกับคลื่น','Races the waves in a long-tail boat.'],
 ['เผื่อที่ให้เพื่อนบนเรือหางยาวเสมอ','Saves a seat in the long-tail boat.'],
 ['ชอบติดโบที่หัวเรือหางยาว','Ties bows on the long-tail boat.'],
 ['นับคลื่นจากเรือหางยาว','Counts waves from a long-tail boat.']
]
const subjects={
 hornbill:['นกเงือก','hornbill'],redpanda:['แพนด้าแดง','red panda'],
 otter:['นาก','otter'],cat:['แมว','cat']
}
const performer={
 lute:['ดีดซึงกล่อมเพื่อนที่เจ็บจนหลับ','Plucks a sueng lullaby for sore paws.'],
 flute:['เป่าขลุ่ยตอบนกที่เกาะสายไฟ','Plays flute duets with birds on the wires.'],
 drum:['ตีกลองยาวให้ขบวนก้าวพร้อมกัน','Keeps the crew in step with a long drum.'],
 khaen:['เป่าแคนทีไร เพื่อนลุกมาเซิ้งทุกที','A single note on the khaen gets everyone dancing.'],
 ranat:['ตีระนาดเอกล้อเสียงฝนบนหลังคา','Echoes the rain on a ranat ek.'],
 chime:['ตีฉิ่งนับจังหวะก่อนเรือออก','Taps the ching cymbals before each sailing.']
}
function courierTale(raw,m){
 if(raw.instrument){
   if(raw.instrument==='lute'&&raw.role!=='medic')return ['ดีดซึงเรียกเพื่อนข้ามสะพาน','Plucks a sueng to call friends across the bridge.']
   return performer[raw.instrument]
 }
 if(raw.mount)return boatTales[m]
 if(raw.lantern)return [
  ['ชูโคมไฟฝ่าหมอกไปส่งข่าว','Carries a lantern through the fog.'],
  ['ถือโคมไฟนำทางเพื่อนกลับบ้าน','Lights the way home for friends.'],
  ['แกว่งโคมไฟทักทายหิ่งห้อย','Waves a lantern at fireflies.'],
  ['นับดาวใต้แสงโคมไฟ','Counts stars by lantern light.']
 ][m]
 if(raw.parasol){
   const colored=raw.parasol==='rainbow'
   const th=colored?'ร่มสีรุ้ง':'ร่มกระดาษ',en=colored?'a rainbow parasol':'a paper parasol'
   return [
    ['กาง'+th+'ฝ่าพายุ','Braves storms with '+en+'.'],
    ['แบ่ง'+th+'ให้เพื่อน','Shares '+en+'.'],
    ['หมุน'+th+'เล่นกับลม','Twirls '+en+'.'],
    ['ฟังเสียงฝนใต้'+th,'Hears rain on '+en+'.']
   ][m]
 }
 if(raw.pattern==='batik')return ['วาดปลาตัวเล็กซ่อนไว้ตรงชายผ้า','Hides a tiny fish in the hem of every scarf.']
 if(raw.pattern==='tea')return ['อบซองจดหมายด้วยกลิ่นชาอ่อน ๆ','Scents every envelope with tea leaves.']
 if(raw.pattern==='silk')return raw.role==='medic'?['เก็บไหมเส้นสุดท้ายไว้เย็บตุ๊กตาให้คนไข้','Saves a silk thread to mend a sick friend\'s doll.']:['ทอทางกลับบ้านไว้ที่ชายผ้า','Weaves the way home into every hem.']
 if(raw.pattern==='lotus')return ['พับกลีบบัวเป็นเรือส่งข่าว','Folds lotus petals into tiny mail boats.']
 if(raw.kind==='pangolin'&&raw.role==='guard')return ['ม้วนตัวกางโล่ให้เพื่อน','Curls into a shield for friends.']
 if(raw.kind==='whale'&&raw.role==='area')return ['พ่นละอองน้ำปัดเมฆฝน','Blows rain clouds away with a spout.']
 return tales[raw.role][m]
}
// Stable, one-based slots on duplicate names only. A book holds 40 forges.
// Store the slot so a postcard can be rebuilt without the original book.
const nicknames=[
 ['ปุยฝ้าย','Cotton'],['ข้าวปั้น','Riceball'],['มะลิ','Jasmine'],['เจ้าขุน','Chao Khun'],
 ['ถุงเงิน','Silver'],['พริกแกง','Curry'],['ตะวัน','Sunbeam'],['หมอกเช้า','Misty'],
 ['แป้งร่ำ','Powder'],['ข้าวตัง','Cracker'],['ใบบัว','Lotus'],['หยดน้ำ','Dewdrop'],
 ['ขนมถ้วย','Pudding'],['ไอติม','Scoop'],['ลูกชุบ','Marzipan'],['ขิงอ่อน','Ginger'],
 ['ก้อนเมฆ','Cloud'],['ปั้นสิบ','Dumpling'],['กล้วยหอม','Banana'],['แก้มใส','Rosy'],
 ['กระดิ่ง','Jingle'],['ข้าวหอม','Mali'],['ช่อม่วง','Violet'],['มะขาม','Tamarind'],
 ['ฟองฟู','Bubble'],['ข้าวเม่า','Flake'],['ใบหม่อน','Mulberry'],['ข้าวเหนียว','Sticky'],
 ['ลูกตาล','Palm'],['ลำไย','Longan'],['ขนมครก','Khanom'],['ปันปัน','Pan Pan'],
 ['พุดซ้อน','Gardenia'],['โตนด','Toddy'],['ดวงดาว','Stella'],['ลูกแก้ว','Marble'],
 ['ข้าวตู','Toffee'],['น้ำผึ้ง','Honey'],['ถั่วพู','Bean'],['แต้มบุญ','Lucky']
].map(([th,en])=>text(th,en))
// Public nicknames reference a stable, bilingual, one-based entry. Incoming
// text can select a match but never becomes a saved field or signature.
export const nameBook=[
 ['ม่วงเมฆ','Violet Cloud'],['โมจิ','Mochi'],['นานา','Nana'],['ไมโล','Milo'],
 ['โอเลี้ยง','Oliang'],['ข้าวซอย','Khao Soi'],['โซดา','Soda'],['ลีโอ','Leo'],
 ['มะม่วง','Mango'],['ส้มโอ','Pomelo'],['ซากุระ','Sakura'],['คุกกี้','Cookie'],
 ['น้ำแข็ง','Ice'],['ลูน่า','Luna'],['อรุณ','Dawn'],['ทะเลดาว','Star Sea'],
 ['แสงเหนือ','Aurora'],['แสนดี','Sandy'],['มะพร้าว','Coco Puff'],['นับดาว','Nova'],
 ['ชาเย็น','Thai Tea'],['สายหมอก','Haze'],['ทองดี','Goldie'],['ปิ่นโต','Bento']
].map(([th,en])=>text(th,en)).concat(nicknames)
const nameIndex=nameBook.flatMap(({th,en},i)=>[th,en].map(name=>({name:name.normalize('NFKC').toLowerCase(),slot:i+1}))).sort((a,b)=>b.name.length-a.name.length)
export function readName(value){
 const input=value.normalize('NFKC').toLowerCase()
 const marker=/(?:ชื่อ(?:เล่น)?(?:ว่า)?|\b(?:named?|called)\b)\s*(?:[:=]\s*)?["“«']?/u.exec(input)
 if(!marker)return {body:input}
 const tail=input.slice(marker.index+marker[0].length)
 const choice=nameIndex.find(({name})=>tail.startsWith(name)&&/^(?:$|[\s,"”'!?.»]|ที่|สวม|ใส่|ถือ|จาก|เล่น|ชอบ|คอย|กาง|ช่วย|วิ่ง|สี|หิ้ว|ใจ|เป็น)/u.test(tail.slice(name.length)))
 if(!choice)return {body:input,asked:true}
 const rest=tail.slice(choice.name.length).replace(/^["”»']/u,'')
 const body=(input.slice(0,marker.index).trimEnd()+' '+rest.trimStart()).trim()
 return {body:body||input,slot:choice.slot,asked:true}
}
function nameFor(raw,id,existing,base,symbol){
 const others=Object.values(existing).filter(u=>u&&u.id!==id)
 const free=n=>others.every(u=>u.name?.th!==n.th&&u.name?.en!==n.en)
 if(raw.id===id&&raw.nameSlot&&free(nicknames[raw.nameSlot-1])){
   symbol.nameSlot=raw.nameSlot
   return {...nicknames[raw.nameSlot-1]}
 }
 if(raw.callSign&&free(nameBook[raw.callSign-1])){
   symbol.callSign=raw.callSign
   return {...nameBook[raw.callSign-1]}
 }
 if(free(base))return base
 const start=hash(id)%nicknames.length
 for(let n=0;n<nicknames.length;n++){
   const i=(start+n)%nicknames.length
   if(free(nicknames[i])){
     symbol.nameSlot=i+1
     return {...nicknames[i]}
   }
 }
 throw Error('limit')
}
export function assemble(raw,id,existing={}){
 if(!safeKit(raw)||typeof id!=='string'||!/^f[a-z0-9]{4,18}$/.test(id))throw Error('unsafe')
 const {role,kind,color,hat,skill,mood}=raw
 const m=NATURES.findIndex(x=>x[0]===mood),a=NATURES[m],ink=PALETTE[color],symbol={}
 const base=text(ink[2]+['','จัง','จิ๋ว','น้อย'][m],ink[3]+['',' Bee',' Zip',' Dew'][m])
 const name=nameFor(raw,id,existing,base,symbol)
 const [th,en]=hometown(raw),tale=courierTale(raw,m)
 for(const key of ['origin','pattern','mount','parasol','trim','lantern','instrument'])if(raw[key]!==undefined)symbol[key]=raw[key]
 const specific=naturalCoats[kind]||raw.lantern||raw.instrument||raw.pattern==='tea'||raw.pattern==='silk'||raw.pattern==='lotus'||raw.pattern==='batik'
 const compact=specific||kind==='hornbill'||kind==='redpanda'||raw.mount||raw.parasol||raw.pattern==='shell'
 const motif=specific?[kindLabels[kind].th,kindLabels[kind].en.toLowerCase()]:compact?subjects[kind]||['ผู้ส่งสาร','courier']:null
 const identity=[(motif?.[0]||'')+a[1],a[2]+(motif?' '+motif[1]:'')]
 const bio=compact&&raw.origin?
   text(identity[0]+th.replace(/^มาจาก/,'จาก')+' · '+tale[0],identity[1]+' '+en.replace(/^From /,'from ')+' · '+tale[1]):
   text([identity[0],th,tale[0]].filter(Boolean).join(' · '),[identity[1],en,tale[1]].filter(Boolean).join(' · '))
 const variant=allowedTalents[role].indexOf(skill)*2+4*m
 return {id,kind,role,skill,color,mood,hat,hue:ink[0],accent:ink[1],rarity:3,variant:(variant%12-variant%4)+m,
   ...symbol,name,bio,signature:['boots','bag','bell'][m%3]}
}
export const forgeExamples=[
 text('แมวสีฟ้าใส่แว่นนักบิน วิ่งส่งจดหมายไวเหมือนสายฟ้า','A blue cat in pilot goggles, as fast as lightning'),
 text('ช้างสีชมพูใจดีที่คอยรักษาเพื่อนด้วยดอกบัว','A kind pink elephant who heals friends with lotus flowers'),
 text('มังกรทองสวมมงกุฎ กางโล่ปกป้องทีม','A golden dragon with a crown and a shield to guard the team'),
 text('นกฮูกสีม่วงจากเชียงใหม่ ดีดซึงกล่อมเพื่อนที่เจ็บให้หายดี','A purple owl from Chiang Mai plays a sueng to heal friends'),
 text('ช้างสีครามจากสุรินทร์ ใช้ผ้าไหมมัดหมี่กางโล่ป้องกันเพื่อน','A gentle indigo elephant from Surin, with an ikat silk shield to protect friends')
]

