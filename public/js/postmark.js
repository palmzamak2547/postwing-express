// Province names adapted into display case. Office of the Royal Society, CC BY.
// https://data.go.th/th/dataset/item_a03fe520-889c-4742-96b0-427ea4950936
// A character can wear a fictional hometown stamp. Never infer a player's location.
const names=`กรุงเทพมหานคร|Bangkok
กระบี่|Krabi
กาญจนบุรี|Kanchanaburi
กาฬสินธุ์|Kalasin
กำแพงเพชร|Kamphaeng Phet
ขอนแก่น|Khon Kaen
จันทบุรี|Chanthaburi
ฉะเชิงเทรา|Chachoengsao
ชลบุรี|Chon Buri
ชัยนาท|Chai Nat
ชัยภูมิ|Chaiyaphum
ชุมพร|Chumphon
เชียงราย|Chiang Rai
เชียงใหม่|Chiang Mai
ตรัง|Trang
ตราด|Trat
ตาก|Tak
นครนายก|Nakhon Nayok
นครปฐม|Nakhon Pathom
นครพนม|Nakhon Phanom
นครราชสีมา|Nakhon Ratchasima
นครศรีธรรมราช|Nakhon Si Thammarat
นครสวรรค์|Nakhon Sawan
นนทบุรี|Nonthaburi
นราธิวาส|Narathiwat
น่าน|Nan
บึงกาฬ|Bueng Kan
บุรีรัมย์|Buri Ram
ปทุมธานี|Pathum Thani
ประจวบคีรีขันธ์|Prachuap Khiri Khan
ปราจีนบุรี|Prachin Buri
ปัตตานี|Pattani
พระนครศรีอยุธยา|Phra Nakhon Si Ayutthaya
พะเยา|Phayao
พังงา|Phangnga
พัทลุง|Phatthalung
พิจิตร|Phichit
พิษณุโลก|Phitsanulok
เพชรบุรี|Phetchaburi
เพชรบูรณ์|Phetchabun
แพร่|Phrae
ภูเก็ต|Phuket
มหาสารคาม|Maha Sarakham
มุกดาหาร|Mukdahan
แม่ฮ่องสอน|Mae Hong Son
ยโสธร|Yasothon
ยะลา|Yala
ร้อยเอ็ด|Roi Et
ระนอง|Ranong
ระยอง|Rayong
ราชบุรี|Ratchaburi
ลพบุรี|Lop Buri
ลำปาง|Lampang
ลำพูน|Lamphun
เลย|Loei
ศรีสะเกษ|Si Sa Ket
สกลนคร|Sakon Nakhon
สงขลา|Songkhla
สตูล|Satun
สมุทรปราการ|Samut Prakan
สมุทรสงคราม|Samut Songkhram
สมุทรสาคร|Samut Sakhon
สระแก้ว|Sa Kaeo
สระบุรี|Saraburi
สิงห์บุรี|Sing Buri
สุโขทัย|Sukhothai
สุพรรณบุรี|Suphan Buri
สุราษฎร์ธานี|Surat Thani
สุรินทร์|Surin
หนองคาย|Nong Khai
หนองบัวลำภู|Nong Bua Lam Phu
อ่างทอง|Ang Thong
อำนาจเจริญ|Amnat Charoen
อุดรธานี|Udon Thani
อุตรดิตถ์|Uttaradit
อุทัยธานี|Uthai Thani
อุบลราชธานี|Ubon Ratchathani`
export const places=names.split('\n').map(s=>s.split('|'))
// Imaginary stamp series for the game's post offices, not official seals.
// Keep the order of the public origin IDs above. Explicit fabric wins over a town pin.
const townArt=[
 'gate','shell','peak','silk','gate','silk','star','lotus','shell','sun', // 1–10
 'bloom','wave','peak','parasol','dugong','shell','peak','bloom','gate','sun',
 'silk','gate','sun','lotus','wave','peak','wave','gate','lotus','shell',
 'bloom','boat','gate','wave','boat','lotus','boat','gate','sun','peak',
 'silk','boat','silk','star','peak','bolt','peak','silk','shell','wave',
 'check','sun','gate','bloom','peak','silk','lotus','shell','dugong','wave',
 'boat','shell','star','sun','wave','gate','check','boat','elephant','boat',
 'lotus','star','bloom','lotus','peak','check','lotus'
]
// Nine enamel colors distinguish offices that share a motif. Keep the derived
// artwork out of the signed spec; only the original province number travels.
const enamel=['#115089','#267571','#692b79','#a63354','#436126','#395fb7','#90441c','#493b8e','#1d2a49']
const townInk=townArt.map((motif,i)=>enamel[townArt.slice(0,i).filter(x=>x===motif).length])
export const pinFor=u=>u.pattern||townArt[u.origin-1]||(u.mount?'boat':u.parasol?'parasol':null)
export const enamelFor=u=>u.pattern?undefined:townInk[u.origin-1]
const alias={
  1:['กรุงเทพ','กทม','บางกอก','krung thep','krung thep maha nakhon'],
  21:['โคราช','korat','khorat'],33:['อยุธยา','ayutthaya'],35:['phang nga'],77:['อุบล','ubon']
}
const words=places.flatMap(([thai,roman],i)=>[thai,roman,...alias[i+1]||[]].flatMap(word=>{
 const key=word.toLowerCase().normalize('NFKC')
 const all=key.includes(' ')?[key,key.replaceAll(' ','')]:[key]
 return all.map(value=>({value,id:i+1,latin:/^[a-z]/.test(value)}))
})).sort((a,b)=>b.value.length-a.value.length)
// Props are cosmetic. The pattern on a scarf stays independent of the sound.
export const instruments={
 lute:['ซึง','sueng',/ซึง|\b(?:sueng|seung|lanna lute|thai lute|lute)s?\b/u],
 flute:['ขลุ่ย','flute',/ขลุ่ย|\b(?:khlui|klui|flute)s?\b/u],
 drum:['กลองยาว','long drum',/กลอง(?:ยาว|เถิดเทิง)?(?!อ|ไ)|\b(?:klong yao|khlong yao|drum)s?\b/u],
 khaen:['แคน','khaen',/แคน(?!าดา|ตาลูป|ดี้|วาส|เซิล|ดิเด|ซัส|ยอน|เบอร์รา|นอน|ดา)|\b(?:khaen|khene|mouth organ)s?\b/u],
 ranat:['ระนาดเอก','ranat ek',/ระนาด|\b(?:ranat(?: ek)?|ranad|thai xylophone|xylophone)s?\b/u],
 chime:['ฉิ่ง','ching cymbals',/ฉิ่ง|\b(?:ching|finger cymbals?|thai cymbals?)\b/u]
}
export const designs={
 batik:['ผ้าบาติกลายทะเล','sea batik','บาติก|บาติกข์|ปาเต๊ะ|ปาเตะ|batik|batek'],
 tea:['ผ้าลายใบชา','tea leaves','ใบชา(?![งย])|ลายชา(?![งย])|ชาดอย|ไร่ชา|tea leaf|tea leaves|tea pattern|tea print|tea motif|tea-leaf'],
 silk:['ผ้าไหมลายมัดหมี่','ikat silk','มัดหมี่|ลายหมี่|ผ้าไหม|silk|ikat|mudmee|mat mi|mud mee'],
 check:['ผ้าลายตาราง','checks','ผ้าขาวม้า|ลายตาราง|plaid|checkered|gingham'],
 lotus:['ผ้าลายบัว','lotus silk','ดอกบัว|ลายบัว|lotus'],
 shell:['ตราเปลือกหอย','seashell pin','เปลือกหอย|หอยเชลล์|หอยพัด|หอยมุก|ลายหอย|seashell|sea shell|sea-shell|scallop|shell'],
 sun:['ตราดวงอาทิตย์','sun pin','แสงอาทิตย์|ดวงอาทิตย์|อาทิตย์ขึ้น|อาทิตย์ตก|แสงตะวัน|พระอาทิตย์|ตะวัน|แสงแดด|แสงอรุณ|รุ่งอรุณ|sun|sunlight|sunshine|sunset|sunrise|sunny|dawn'],
 wave:['ผ้าลายคลื่น','waves','ลายคลื่น|คลื่น|เกลียวสมุทร|ทะเล|มหาสมุทร|สมุทร|อันดามัน|wave|sea|ocean|surf|seaside|marine|oceanic'],
 sunwave:['ตราตะวันเหนือคลื่น','sun over waves','ตะวันเหนือคลื่น|sun over waves'],
 star:['ผ้าลายดาว','starlight','ดวงดาว|ลายดาว|หมู่ดาว|starlight|starry|star pattern'],
 paw:['ผ้าลายอุ้งเท้า','paw prints','ลายอุ้ง|รอยเท้าแมว|paw print|pawprint'],
 flame:['ผ้าลายเปลวไฟ','flames','ลายไฟ|เปลวไฟ|เพลิง|flame|blazing|fire pattern'],
 bolt:['ผ้าลายสายฟ้า','lightning','สายฟ้า|ลายฟ้าผ่า|ฟ้าแลบ|lightning|thunderbolt'],
 bloom:['ผ้าลายดอกไม้','flowers','ลายดอก|ดอกไม้|มะลิ|flower|floral|jasmine|blossom']
}
// A sea otter can carry a shell; "sea" by itself is the weakest clue.
const patterns=Object.entries(designs).map(([id,[,,tokens]])=>[
 id,new RegExp(tokens.normalize('NFKC').split('|').map(k=>/^[a-z]/.test(k)?'\\b'+k+'s?\\b':k).join('|'),'u')
])
export function postmark(input){
 const s=input.toLowerCase().normalize('NFKC'),badge={}
 let description=s
 for(const {value,id,latin} of words){
   let pos=s.indexOf(value)
   while(pos!==-1){
     const before=s.slice(0,pos),after=s.slice(pos+value.length)
     const explicit=/(?:จาก|จังหวัด|จ\.|บ้านเกิด|เมือง|อยู่ที่|ถิ่น|ชาว|มาจาก|^|^\s*)\s*$/u.test(before)
     const shortName=id===15
     const ok=latin?!/[a-z]$/.test(before)&&!/^([a-z])/.test(after):value.length>=5||explicit||shortName
     if(ok){badge.origin=id;description=before+' '+after;break}
     pos=s.indexOf(value,pos+1)
   }
   if(badge.origin)break
 }
 const prop=Object.keys(instruments).find(id=>instruments[id][2].test(description))
 if(prop)badge.instrument=prop
 const matches=patterns.filter(([,re])=>re.test(description)).map(([id])=>id)
 if(matches.length){
  const preferred=matches.find(id=>id!=='wave')
  badge.pattern=preferred==='sun'&&matches.includes('wave')?'sunwave':preferred||'wave'
 }
 if(/เรือ(?:หางยาว|หัวโทง)|\blong[- ]?tail(?:ed)? ?boats?\b/u.test(description))badge.mount='longtail'
 return {description,badge}
}
export function markAllowed(kit){
 return (kit.origin===undefined||(Number.isInteger(kit.origin)&&kit.origin>=1&&kit.origin<=places.length))&&
  (kit.mount===undefined||kit.mount==='longtail')&&
  (kit.instrument===undefined||(typeof kit.instrument==='string'&&Object.hasOwn(instruments,kit.instrument)))&&
  (kit.pattern===undefined||(typeof kit.pattern==='string'&&Object.hasOwn(designs,kit.pattern)))
}
export function hometown({origin,pattern}){
 const point=places[origin-1],motif=designs[pattern]
 return [point?'มาจาก'+point[0]:'',point?'From '+point[1]:''].map((label,i)=>[label,motif?.[i]].filter(Boolean).join(i===0?' ':', '))
}

