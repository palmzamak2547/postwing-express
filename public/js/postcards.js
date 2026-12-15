// Postcards follow the flattened LETTERS order. The reply opens after delivery.
function note(senderTH, senderEN, requestTH, requestEN, replyTH, replyEN) {
  return {
    from: { th: senderTH, en: senderEN },
    before: { th: requestTH, en: requestEN },
    after: { th: replyTH, en: replyEN }
  }
}

export const POSTCARDS = [
  // 01  ท่าตะวัน / Sunport
  // 1-1  จดหมายฉบับแรก / First delivery
  note("ปั้น", "Pan",
    "ฝากรูปท่าเรือให้พ่อที หนูวาดร้านข้าวต้มของเราไว้ใหญ่เท่าภูเขา", "Give Dad this drawing. I made our soup shop as big as a mountain.",
    "พ่อวงเก้าอี้ว่างในรูปแล้วเขียนกลับมาคำเดียวว่า “จอง”", "Dad circled the empty stool and wrote just one word. “Reserved.”"),
  // 1-2  ทางเดินไม้ / Boardwalk
  note("ลุงช่างไม้", "The carpenter",
    "บอกปั้นด้วยว่าลุงเปลี่ยนไม้แผ่นที่เอี๊ยดแล้ว เดินไปส่งรูปได้เลย", "Tell Pan I replaced the squeaky plank. The boardwalk is ready for her.",
    "ปั้นขอไม้แผ่นเก่ามาวางหน้าร้าน จะได้รู้เวลามีลูกค้า", "Pan put the old plank by the shop door to announce each customer."),
  // 1-3  ก่อนเรือออก / Last ferry
  note("พ่อของปั้น", "Pan’s dad",
    "ฝากแผนที่ฉบับนี้ลงเรือเที่ยวสุดท้าย ใครที่ท่าเก่าเห็นก็รู้ว่าใครวาด", "Catch the last ferry with this map. Someone at the old pier will know my pen.",
    "แม่ของปั้นจำลายเส้นคลื่นหยิก ๆ ของพ่อได้ตั้งแต่ยังคลี่แผนที่ไม่สุด", "Mum knew Dad’s curly waves before she’d even unfolded the map."),
  // 1-4  ตู้แดงปลายสะพาน / Red postbox
  note("พี่โพสต์", "Postmaster",
    "ตู้แดงปลายสะพานมีเสียงกุกกัก ช่วยเอากุญแจไปให้คนเปิดตู้หน่อย", "The red postbox is rattling. Take this key to the clerk at the pier.",
    "มีลูกปูหนีบใบลาพักร้อนของตัวเองไว้แน่น ปลายทางเขียนว่า “ทะเล”", "A tiny crab held tight to a holiday request. Destination, the sea."),
  // 1-5  ขนปีกสีเทา / Grey feather
  note("ปิ๊ป", "Pip",
    "ใบอนุญาตบินผมหาย เหลือแต่ขนสีเทา ฝากถามดุ๊กให้หน่อยครับ", "My flight permit’s gone. All I found was a grey feather. Could you ask Duke?",
    "ดุ๊กคืนใบอนุญาตให้ปิ๊ป มุมกระดาษมีรอยซ้อมเซ็นชื่อเต็มไปหมด", "Duke returned the permit. He’d practiced his signature all over one corner."),
  // 1-6  ข้าวเช้าริมอ่าว / Breakfast by the bay
  note("แม่ของปั้น", "Pan’s mum",
    "ข้าวต้มหม้อนี้เผื่อคนบนเรือด้วย ส่งรายการกับข้าวไปให้เขาเลือกที", "There’s rice soup for the crew. Take them the menu so they can pick their sides.",
    "ทุกคนสั่งไข่เค็ม ยกเว้นพ่อที่เขียนว่า “อะไรก็ได้ที่ได้กินด้วยกัน”", "Salted eggs for everyone. Dad wrote, “Anything, if we eat together.”"),
  // 1-7  เงาบนผิวน้ำ / A shadow afloat
  note("คนพายเรือ", "The rower",
    "เงาดำ ๆ หน้าอ่าวลอยตามเรือผมมาสามวัน ฝากรูปให้คนเฝ้าประภาคารดูที", "That shadow has followed my boat for three days. Show the keeper this sketch.",
    "คนเฝ้าหัวเราะ เงานั้นคือว่าวรูปวาฬของปั้นที่ติดอยู่บนเสากระโดง", "The keeper laughed. Pan’s whale kite was caught up on the mast."),
  // 1-8  ลมเปลี่ยนทิศ / Turning wind
  note("เกล", "Gale",
    "ลมกลับทิศแล้ว ฝากธงผืนนี้ให้พ่อของปั้น จะได้เห็นทางเข้าอ่าวใหม่", "Wind’s turned. Take Pan’s dad this flag so he can mark the new way into the bay.",
    "ธงกางเต็มลม ด้านหลังมีลูกศรที่ปั้นวาดชี้ไปทางร้านข้าวต้ม", "The flag opened to reveal Pan’s arrow pointing straight to the soup shop."),
  // 1-9  รอยเข็มบนซอง / Pinpricks
  note("ช่างเย็บใบเรือ", "The sailmaker",
    "อย่าเพิ่งทิ้งซองที่มีรูเล็ก ๆ นะ ลองให้ปั้นยกขึ้นส่องกับแดดดู", "Keep the envelope with the pinpricks. Have Pan hold it up to the sun.",
    "แสงลอดเป็นรูปประภาคาร มีจุดสว่างสองจุดอยู่ตรงยอด", "Light drew a lighthouse on the table, with two bright dots at the top."),
  // 1-10  พัสดุหาย / Missing parcel
  note("ปั้น", "Pan",
    "กล่องของพ่อยังมาไม่ถึงเลยค่ะ หนูจำได้ว่าผูกเชือกสีส้มไว้สองทบ", "Dad’s parcel hasn’t come. Look for two turns of orange string.",
    "ลูกปูลากกล่องมาถึงตู้แดงพอดี มันขอยืมเชือกไปผูกป้ายวันลา", "The crab dragged the box in. It had borrowed the string for its holiday sign."),
  // 1-11  ไฟหน้าท่า / Harbor light
  note("คนเฝ้าไฟ", "The lightkeeper",
    "ในกล่องมีเลนส์ดวงใหม่ ส่งมาที่ประภาคารก่อนเรือใหญ่เทียบท่านะ", "There’s a new lens in that box. Bring it before the big boat comes in.",
    "พอไฟหน้าท่าสว่าง เรือสามลำก็เปิดไฟตอบทีละลำเหมือนเรียกชื่อกัน", "Three boats flashed back, one by one, as if answering a roll call."),
  // 1-12  ไปรษณีย์ทางฟ้า / Air mail
  note("ปิ๊ป", "Pip",
    "นี่เป็นเที่ยวบินแรกของครอบครัวผม ช่วยติดแสตมป์ให้ตรงหน่อยนะ", "First mail flight in my family! Could you line up my stamp just right?",
    "แสตมป์เอียงนิดเดียว แต่ปิ๊ปบินตรงไปถึงเรือของพ่อโดยไม่หลงเลย", "The stamp tilted a little. Pip flew straight to Dad’s boat anyway."),
  // 1-13  กระเป๋าสุดท้าย / Last satchel
  note("พ่อของปั้น", "Pan’s dad",
    "ฝากกระเป๋าใบสุดท้ายขึ้นฝั่งก่อนนะ ข้างในมีของที่รอมาทั้งปี", "Send my last satchel ashore. There’s a whole year of waiting in there.",
    "ปั้นนับโปสการ์ดได้สิบสองใบ พ่อวาดทะเลให้เดือนละสี", "Twelve postcards. Dad painted the sea a different color every month."),
  // 1-14  ปลายรุ้ง / Rainbow's end
  note("แม่ของปั้น", "Pan’s mum",
    "ปั้นบอกว่าสีทะเลขาดไปสีหนึ่ง ฝากดินสอกล่องนี้ไปให้พ่อเติมด้วย", "Pan says the sea is missing a color. Take Dad these pencils to finish it.",
    "พ่อระบายสีส้มตรงปลายรุ้งให้เหมือนหลังคาร้านของเรา", "Dad shaded the rainbow’s end the exact orange of the shop roof."),
  // 1-15  เสียงจากประภาคาร / Lighthouse call
  note("ปั้น", "Pan",
    "พ่อบอกว่าใกล้ถึงฝั่งจะให้ประภาคารกะพริบสองที คืนนี้ช่วยหนูนับนะ", "Dad promised two flashes as he sailed in. Count with me tonight.",
    "หนึ่ง สอง แล้วไม้หน้าร้านก็ดังเอี๊ยด พ่อมานั่งเก้าอี้ที่จองไว้แล้ว", "One. Two. The plank squeaked. Dad took his reserved seat."),

  // 02  อ่าวโคมลอย / Lantern Bay
  // 2-1  แสงโคมแรก / First lantern
  note("น้องตาล", "Tan",
    "โคมแรกของปี หนูวาดรูปป้าขายขนมครกไว้ ฝากไปแขวนให้แกเห็นนะ", "I drew the coconut pancake lady on my first lantern. Hang it where she can see.",
    "ป้าเงยหน้าจากเตา ยิ้มจนขนมครกคู่แรกประกบกันผิดฝา", "She smiled so wide she put the first two pancakes together upside down."),
  // 2-2  เรือหางยาว / Longtail boat
  note("ลุงเรือยาว", "The boatman",
    "เรือหางยาวผมว่างสองที่ ฝากถามตาลหน่อยว่าจะชวนใครไปงานวัด", "Two seats left on my longtail. Ask Tan who’s coming to the fair.",
    "ตาลชี้ไปที่ป้า ทุกปีป้าได้ดูพลุแค่เงาในกระทะเท่านั้น", "Tan pointed at her aunt. Every year she saw the fireworks reflected in her pan."),
  // 2-3  ตั๋วสองใบ / Two tickets
  note("น้องตาล", "Tan",
    "ช่วยส่งตั๋วชิงช้าสวรรค์สองใบนี้ให้ป้าก่อนพลุลูกสุดท้ายจะขึ้นที", "Get Auntie these two Ferris wheel tickets before the last firework.",
    "ป้าเก็บตั๋วไว้ใต้ถาดแล้วถามเบา ๆ ว่า “แล้วใครจะดูเตาล่ะ”", "Auntie tucked them under a tray. “Who’ll mind the stove?” she whispered."),
  // 2-4  จดหมายเปียกน้ำ / Rain-soaked letter
  note("แม่ค้าดอกไม้", "The florist",
    "ฝนทำชื่อบนซองเลือนไปหมด เหลือแต่รอยแป้งวงเล็ก ๆ ตรงมุม", "Rain washed away the name. All that’s left is a ring of batter in one corner.",
    "พอถึงแผงขนม ป้าจำได้ทันทีว่าเป็นใบสั่งขนมของคนทั้งท่า", "At the stall, Auntie recognized the order for the whole pier."),
  // 2-5  ตราประทับใต้ท้องเรือ / Below deck
  note("มอส", "Moss",
    "ใต้ท้องเรือมีตรารูปโคม ฝากรอยพิมพ์นี้ไปถามเจ้าของตลาดด้วย", "I found a lantern seal under the boat. Take this rubbing to the market chief.",
    "เรือลำนี้เคยเป็นร้านขนมลอยน้ำ มีเตาสำรองอยู่หลังห้องคนขับ", "It used to be a floating bakery. A spare stove sat behind the cabin."),
  // 2-6  แผงขนม / Sweet stall
  note("เปา", "Bao",
    "ขอยืมสูตรขนมครกของป้าหนึ่งชั่วโมงนะ ผมจะลองขายแทนดู", "Could I borrow Auntie’s pancake recipe for an hour? I’ll try running the stall.",
    "ขนมชุดแรกของเปากลมสวยมาก พอแคะออกมาถึงรู้ว่าลืมใส่หน้า", "Bao’s first batch came out perfectly round. He’d forgotten every topping."),
  // 2-7  ลัดคลอง / Canal shortcut
  note("พี่มะลิ", "Mali",
    "ต้นหอมอยู่คลองโน้น ข้าวโพดอยู่อีกคลอง เอาแผนที่ลัดนี่ไปให้เปา", "Scallions up one canal, corn down the other. Bao needs my shortcut map.",
    "เรือขนผักมาถึงพร้อมกันพอดี ตาลได้เป็นคนโรยหน้าขนมเอง", "Both boats arrived together. Tan got to sprinkle on the toppings."),
  // 2-8  เรือมารับ / A boat awaits
  note("ลุงเรือยาว", "The boatman",
    "ไปรับป้าที่ร้านให้ที ผมจอดรอข้างสะพานที่มีโคมรูปเต่า", "Fetch Auntie. I’m moored by the bridge with the turtle lantern.",
    "ป้าก้าวขึ้นเรือแล้วยังถือทัพพีอยู่ ตาลเอาตั๋วไปแลกมาจนได้", "Auntie boarded still clutching her ladle. Tan traded a ticket for it."),
  // 2-9  ฝูงปลาใต้แสงโคม / Lantern fish
  note("ดริป", "Drip",
    "ฝนซาแล้ว ฝากบอกตาลให้ก้มมองน้ำตรงใต้โคมสีเหลืองด้วย", "The rain’s letting up. Tell Tan to look under the yellow lantern.",
    "ฝูงปลาว่ายตามเงาโคม ป้าชี้ให้ดูตัวที่มีจุดเหมือนเม็ดข้าวโพด", "Fish chased the lantern light. Auntie picked out one with a corn-kernel spot."),
  // 2-10  แสงเทียนกลางน้ำ / Floating candle
  note("คนทำเทียน", "The candlemaker",
    "เทียนเล่มเล็กในซองนี้เป็นของตาล อย่าให้คลาดกับเรือนะ", "This little candle belongs to Tan. Catch her boat for me.",
    "ตาลวางเทียนลงในกระทงใบตองแล้วขอให้คืนนี้ป้าไม่ต้องรีบกลับ", "Tan set it in a banana-leaf float and wished Auntie could stay out late."),
  // 2-11  เสียงแจวเรือ / Sound of oars
  note("น้องตาล", "Tan",
    "เสียงแจวเรือดังกลบเพลงงานวัดเลย ฝากโน้ตเพลงนี้ให้ลุงคนแจวที", "The oars drown out the fair music. Pass this tune to the rower.",
    "คราวนี้ลุงแจวตรงจังหวะ ป้าร้องท่อนต่อได้ก่อนใครบนเรือ", "He rowed to the beat. Auntie was first on the boat to sing the next line."),
  // 2-12  สะพานข้ามโค้ง / Canal bend
  note("มอส", "Moss",
    "หมอกลงตรงโค้งน้ำ ช่วยเอาโคมสิบใบนี้ไปให้คนเฝ้าสะพานหน่อย", "Fog at the bend. Get these ten lanterns to the bridge keeper.",
    "มอสผูกโคมไว้ทุกสิบก้าว จนแสงพาเรือไปถึงท่างานวัด", "Moss hung one every ten paces. The little lights led the boat to the fair."),
  // 2-13  ฝากให้แม่ค้า / To the vendor
  note("เปา", "Bao",
    "ฝากขนมครกกล่องนี้ให้ป้าชิมด้วย ผมแอบทำหน้าใหม่ให้หนึ่งคู่", "Take Auntie a box. I slipped in two pancakes with a new topping.",
    "ป้ากัดไปคำเดียวก็หัวเราะ ขนมครกหน้าข้าวกล่องมีอยู่จริงด้วย", "One bite and she laughed. Bao really had put a whole picnic on a pancake."),
  // 2-14  ก่อนโคมดับ / Before lights out
  note("น้องตาล", "Tan",
    "ชิงช้าจะปิดแล้ว ฝากตามป้ากลับมาที แกกำลังเลือกของฝากให้เปา", "The wheel’s closing. Find Auntie at the souvenir stalls, picking a gift for Bao.",
    "สองคนนั่งกระเช้าสุดท้ายพอดี คราวนี้พลุเต็มฟ้ากว้างกว่ากระทะมาก", "They caught the last car. Fireworks looked much bigger outside a frying pan."),
  // 2-15  โคมดวงสุดท้าย / Last lantern
  note("ป้าขนมครก", "Auntie",
    "คราเคนเก็บโคมของตาลได้ใต้สะพาน ช่วยนำกลับมาที่เรือหน่อยนะ", "Kraken found Tan’s lantern under the bridge. Bring it back to our boat.",
    "น้องเต่าเขียนชื่อคุณข้างรูปป้า แสงโคมสุดท้ายลอยตามคุณไปจนพ้นอ่าว", "Tan wrote your name beside Auntie’s face. The glow followed you out to sea."),

  // 03  ทุ่งกังหัน / Highwind
  // 3-1  ปีกกระดาษ / Paper wings
  note("ตาเพิ่ม", "Grandpa Phoem",
    "ตาวาดกังหันหลังบ้านไว้ให้ไหม ฝากไปให้หลานพับเล่นหน่อย", "I sketched our windmill. Take the drawing to Mai. She’ll know how to fold it.",
    "ไหมพับเป็นกังหันจิ๋ว เขียนข้างปีกว่า “ปิดเทอมนี้หนูจะกลับไป”", "Mai folded a pinwheel. One blade read, “I’m coming home for the holidays.”"),
  // 3-2  ลมจากทิศเหนือ / North wind
  note("ยายอุ่น", "Grandma Oun",
    "ลมเหนือมาเร็วกว่าทุกปี ฝากถุงมือคู่นี้ไปให้ไหมก่อนขึ้นเขา", "The north wind’s early. Take Mai these mittens before she heads uphill.",
    "ในนิ้วโป้งข้างซ้ายมีลูกอมมะขามซ่อนอยู่เหมือนตอนเด็ก ๆ", "A tamarind sweet was tucked in the left thumb, just like old times."),
  // 3-3  ทางชัน / Uphill
  note("ลูมิ", "Lumi",
    "ทางชันจนจักรยานขึ้นไม่ไหว ฝากตะกร้ายาไปบ้านตาเพิ่มก่อนนะ", "My bike can’t make this slope. Take my medicine basket ahead to Grandpa Phoem.",
    "ยาไปถึงทันเวลา ขากลับลูมิได้กระดิ่งจักรยานอันใหม่จากคุณตา", "The basket arrived on time. Grandpa gave Lumi a new bicycle bell."),
  // 3-4  หมวกปลิว / Lost cap
  note("ไหม", "Mai",
    "ลมพัดหมวกของหนูไปแล้ว ฝากรูปนี้ให้คนเจอบนเนินถัดไปดูนะ", "My cap blew away. Show this sketch to anyone on the next hill.",
    "คิโบะเจอหมวกติดกังหันเล็ก ๆ ข้างทาง มันหมุนไปด้วยทุกครั้งที่ลมมา", "Kibo found it riding a little roadside windmill, turning with every gust."),
  // 3-5  หลังใบพัด / Behind the blades
  note("ตาเพิ่ม", "Grandpa Phoem",
    "หลังกังหันมีช่องใส่จดหมาย ฝากลูกกุญแจเก่าดอกนี้ให้ไหม", "There’s a letter slot behind the windmill. Mai will need this old key.",
    "ในช่องมีรูปสองตาหลานยืนข้างว่าวที่สูงกว่าตัวไหมสองเท่า", "Inside was a photo of the two of them with a kite twice Mai’s height."),
  // 3-6  รวงข้าวเอน / Bent grain
  note("ชาวนาแป้น", "Farmer Paen",
    "ถ้าเห็นข้าวเอนไปทางเดียวกันทั้งทุ่ง ช่วยบอกไหมให้เอาว่าวออกมา", "When all the rice leans the same way, tell Mai to bring her kite.",
    "ไหมคลี่ว่าวผืนเดิม รวงข้าวแห้งจากเมื่อหลายปีก่อนยังติดอยู่ที่หาง", "Mai unfolded the old kite. A few grains from years ago still clung to its tail."),
  // 3-7  เชือกขาด / Broken string
  note("ไคต์", "Kite",
    "เชือกขาดตรงปมเดิมอีกแล้ว เอาปลายสองข้างไปให้ยายอุ่นช่วยดูที", "The string broke at the old knot. Show Grandma Oun both ends.",
    "ยายลูบปมแล้วบอกว่า “ฝีมือตาแกแน่ ผูกเชือกรองเท้าก็หลุดแบบนี้”", "“Grandpa’s work,” she said. “His shoelaces come undone exactly like that.”"),
  // 3-8  ไปรษณีย์ว่าว / Kite mail
  note("ไหม", "Mai",
    "ตาเดินขึ้นเนินไม่ไหวแล้ว หนูจะส่งจดหมายไปกับว่าว ช่วยถือซองนะ", "Grandpa can’t climb the hill now. I’ll fly my letter to him. Hold the envelope!",
    "ว่าวลอยขึ้นพร้อมคำถามว่า “ยังจำที่ที่เรานัดเจอกันได้ไหม”", "The kite lifted off with one question. “Remember our meeting place?”"),
  // 3-9  กระจกหอสูง / High window
  note("คนเช็ดกระจก", "Window cleaner",
    "มีซองจดหมายแปะอยู่ข้างนอกกระจกหอสูง ฝากไปส่งให้ถูกบ้านที", "An envelope’s stuck outside the tower window. Take it to the right house.",
    "ที่อยู่บนซองอ่านได้แค่ “หลังสุดท้าย” แต่แถวนี้มีเนินตั้งเจ็ดลูก", "The address said only “last house.” There were seven hills."),
  // 3-10  เนินแกะเมฆ / Cloud hill
  note("นิมบัส", "Nimbus",
    "ฉันเห็นว่าวจากเนินแกะเมฆ ฝากขนแกะปุยนี้ให้คนส่งไว้ดูทิศลม", "I saw the kite from Cloud Hill. Use this tuft of wool to read the wind.",
    "ขนแกะลอยย้อนขึ้นเนิน ฝูงแกะทั้งฝูงเดินตามเพราะนึกว่าเพื่อนหลงทาง", "The wool drifted uphill. The flock followed, thinking a friend had got lost."),
  // 3-11  ใบพัดหมุนย้อน / Backspin
  note("ช่างกังหัน", "Millwright",
    "ใบพัดที่หมุนกลับทางมีอยู่ตัวเดียว ฝากแผนที่เก่านี้ให้ไคต์ดู", "Only one windmill turns backward. Show Kite this old map.",
    "ไคต์เห็นตัวที่หมุนสวนเพื่อนอยู่กลางทุ่ง ด้านหลังมีหลังคาสีฟ้า", "Kite spotted it turning against the rest, with a blue roof just behind it."),
  // 3-12  เส้นด้ายสีส้ม / Orange thread
  note("ยายอุ่น", "Grandma Oun",
    "ด้ายสีส้มเส้นนี้ยาวถึงปลายทุ่ง ฝากให้ไหมผูกว่าวใหม่ที", "This orange thread reaches across the fields. Let Mai tie it to her kite.",
    "ไหมคลายด้ายไปเรื่อย ๆ ปลายอีกด้านขยับเหมือนมีใครดึงตอบ", "Mai let the thread out. Something tugged gently at the other end."),
  // 3-13  เนินสุดท้าย / Last climb
  note("ลูมิ", "Lumi",
    "เพิร์ลทิ้งน้ำแข็งไว้บนเนินสุดท้าย ฝากกระดิ่งให้ไหมเขย่าเรียกตานะ", "Pearl’s iced the last hill. Give Mai my bell so she can call Grandpa.",
    "กระดิ่งดังหนึ่งครั้ง มีเสียงช้อนเคาะแก้วตอบมาจากทุ่ง", "The bell rang once. A spoon tapped a glass in reply from the fields."),
  // 3-14  บ้านหลังทุ่ง / Over the field
  note("ไหม", "Mai",
    "หนูนึกออกแล้ว บ้านหลังสุดท้ายในทุ่งข้าว ฝากจดหมายไปที่นั่นเลย", "I remember! Deliver it to the last house beyond the rice fields.",
    "ยายโบกผ้าเช็ดหน้าสีส้มอยู่ริมหน้าต่าง ตานั่งถือปลายด้ายอีกข้าง", "Grandma waved an orange handkerchief. Grandpa held the far end of the thread."),
  // 3-15  ก่อนลมเปลี่ยน / Before the turn
  note("ตาเพิ่ม", "Grandpa Phoem",
    "ฝากคำตอบให้ไหมก่อนลมเปลี่ยนนะ “ที่นัดเจออยู่ใต้ปีกว่าว”", "Get my answer to Mai before the wind turns. “We meet under the kite.”",
    "ไหมวิ่งมานั่งข้างตา ทั้งคู่ชักว่าวจากชานบ้านได้เป็นครั้งแรก", "Mai sat beside him. For the first time they flew their kite from the porch."),

  // 04  ยอดจันทร์ดับ / Moonfall
  // 4-1  จันทร์เสี้ยว / Crescent
  note("พู่กัน", "Phukan",
    "ยายชอบดูจันทร์เสี้ยว แต่บนหอเห็นแต่หมอก ฝากรูปพระจันทร์ให้ยายที", "Gran loves the crescent moon. She’s fogged in. Take her this drawing.",
    "ยายลากนิ้วตามขอบกระดาษแล้วถามว่า “คืนนี้ดาวลูกไก่อยู่ไหน”", "Gran traced the paper’s edge. “Where are the Pleiades tonight?”"),
  // 4-2  หมอกหน้าผา / Cliff fog
  note("คนเฝ้าผา", "Cliff watcher",
    "หมอกกลืนป้ายบอกทางหมดแล้ว เอาเชือกมีปมเส้นนี้ไปให้พู่กัน", "The signs have vanished in the fog. Bring Phukan this knotted cord.",
    "ทุกปมแทนหนึ่งโค้ง พู่กันนับได้เจ็ดปมเท่าดาวที่ยายถามถึง", "One knot per bend. Phukan counted seven, just like Gran’s stars."),
  // 4-3  แผนที่ดาว / Star map
  note("โอปอล", "Opal",
    "ฉันจดตำแหน่งดาวไว้เมื่อคืน ฝากแผนที่นี้ให้เด็กบ้านหอระฆังที", "I marked the stars last night. Deliver my chart to the child at the bell tower.",
    "พู่กันวางกระดาษทับแผนที่แล้วกดจุดนูนเจ็ดจุดด้วยปลายดินสอ", "Phukan pressed seven raised dots through the chart with a pencil tip."),
  // 4-4  ถนนไร้ไฟ / Dark road
  note("มอส", "Moss",
    "ถนนไม่มีไฟเลย ช่วยเอาจดหมายของพู่กันเดินมากับฉันใต้แสงโคม", "The road’s dark. Walk with me under my lantern and bring Phukan’s letter.",
    "เงาบนกำแพงดูเหมือนดาวมีขา พอหยุดเดิน ดาวก็หยุดด้วย", "Stars with legs crossed the wall. When you stopped, so did they."),
  // 4-5  เสียงระฆัง / The bell tolls
  note("ยายจันทร์", "Gran Chan",
    "ระฆังดังได้หลายเสียง ฝากโน้ตที่ยายเขียนไปให้พู่กันลองเคาะนะ", "My bell knows more than one note. Take Phukan this little tune to try.",
    "พู่กันเคาะเจ็ดครั้งตามแผนที่ ดาวแต่ละดวงเลยมีเสียงของตัวเอง", "Seven taps along the map gave each star a sound of its own."),
  // 4-6  ลายมือที่หายไป / Vanishing ink
  note("พู่กัน", "Phukan",
    "ตัวหนังสือบนแผนที่หายไปตอนเช้า ฝากถามช่างหมึกว่าทำไมที", "The writing on my map disappeared at dawn. Can you ask the ink maker why?",
    "ช่างหมึกส่งกระดาษเปล่ามาหนึ่งแผ่น ที่มุมมีรูปตาปิดสนิท", "The ink maker sent back a blank page with a closed eye in the corner."),
  // 4-7  ค้างคาวคืนฝน / Rain bats
  note("เวสเปอร์", "Vesper",
    "ค้างคาวเปียกฝนกันหมด ฝากผ้าผืนนี้ไว้ที่ประตูหอระฆังหน่อย", "The bats got drenched. Leave this towel at the bell tower door.",
    "พอคลุมผ้าไว้เหนือกระดาษเปล่า ตัวอักษรจาง ๆ ก็เริ่มปรากฏ", "When the towel covered the blank page, faint letters began to show."),
  // 4-8  หมึกสีเงิน / Silver ink
  note("ช่างหมึก", "Ink maker",
    "หมึกสีเงินอ่านได้เฉพาะในที่มืด ส่งขวดนี้ให้พู่กันพร้อมแปรงเล็กนะ", "My silver ink only shines in darkness. Send Phukan a bottle and a fine brush.",
    "พู่กันเขียนชื่อดาวครบทั้งเจ็ด เว้นช่องว่างไว้ให้ยายตั้งชื่อดวงใหม่", "Phukan named all seven stars and left a space for Gran to invent one."),
  // 4-9  ใต้หอระฆัง / Belfry
  note("เด็กตีระฆัง", "Bell ringer",
    "เจอสมุดเก่าใต้หอระฆัง ฝากถามยายจันทร์ว่าเป็นของยายหรือเปล่า", "I found an old book below the belfry. Ask Gran Chan if it’s hers.",
    "หน้าแรกมีกลุ่มดาวรูปแมวกินปลา ยายวาดไว้ตอนอายุเท่าพู่กัน", "On page one a cat made of stars was eating a fish. Gran drew it at Phukan’s age."),
  // 4-10  เงาที่สอง / Second shadow
  note("พู่กัน", "Phukan",
    "แมวในสมุดมีเงาสองเงา ฝากเอาหน้านี้ไปให้เวสเปอร์ช่วยไขที", "The cat in Gran’s book casts two shadows. Can Vesper work that out?",
    "เวสเปอร์กางกระดาษซ้อนกันสองหน้า เงาที่สองกลายเป็นหางลูกกุญแจ", "Vesper held two pages together. The second shadow became the stem of a key."),
  // 4-11  ห้องเก็บดาว / Star vault
  note("คนดูแลหอ", "Tower keeper",
    "ห้องเก็บดาวปิดมานานแล้ว ฝากแผ่นพับนี้ให้เด็ก ๆ อ่านก่อนเปิดประตู", "The star vault’s been locked for years. Give the children this old guide.",
    "แผ่นพับบอกให้ฟังระฆังตอนจันทร์ใกล้ตก แล้วมองหาแมวที่ไม่ร้อง", "The guide said to listen at moonset and look for a cat that never meows."),
  // 4-12  ส่งก่อนจันทร์ตก / Before moonset
  note("ยายจันทร์", "Gran Chan",
    "ก่อนจันทร์ตก ฝากกระดิ่งข้อเท้าแมวของยายไปแขวนไว้ใกล้ระฆังที", "Hang my old cat bell beside the tower bell before the moon sets.",
    "เสียงเล็กดังแทรกเสียงใหญ่ พู่กันเห็นรูปแมวหินอยู่ในช่องใต้บันได", "A tiny jingle slipped between the tolls. A stone cat sat under the stairs."),
  // 4-13  กุญแจหิน / Stone key
  note("เด็กตีระฆัง", "Bell ringer",
    "ลูกกุญแจหินอยู่ใต้เท้าแมว เอาไปให้ยายจันทร์เป็นคนไขดีกว่า", "The stone key was under the cat’s paw. Let Gran be the one to turn it.",
    "ประตูเปิดออกช้า ๆ ในห้องมีซองจดหมายเรียงตามวันเกิดคนทั้งเมือง", "Inside, letters stood in order of every birthday in town."),
  // 4-14  ตรากลางความมืด / Midnight seal
  note("อีคลิปส์", "Eclipse",
    "ตราประทับสีดำนี้ใช้ตอนดับไฟเท่านั้น ฝากยายจันทร์ประทับซองแรกที", "Use this black seal with the lights out. Ask Gran to stamp the first envelope.",
    "ตราสีดำเรืองแสงขึ้นเป็นชื่อพู่กัน ใต้ชื่อมีวันที่ของคืนนี้", "Phukan’s name glowed in the black wax. Underneath was tonight’s date."),
  // 4-15  จดหมายไร้แสง / Lightless letter
  note("ยายจันทร์", "Gran Chan",
    "เราไม่เห็นดาวมาสามคืนแล้ว คืนนี้ช่วยส่งจดหมายให้ครบทุกบ้านนะ", "Three nights without stars. Deliver these letters to every house tonight.",
    "ทุกบ้านเปิดซองพร้อมกัน แผนที่ดาวสว่างทั้งเมือง ดวงใหม่ของยายชื่อพู่กัน", "The town lit up with star maps. Gran named her new star Phukan."),

  // 05  สวนมะม่วง / Mango Grove
  // 5-1  ผลแรกของฤดู / First fruit
  note("ป้าบัว", "Aunt Bua",
    "มะม่วงลูกแรกสุกแล้ว ฝากถามบ้านฝั่งโน้นหน่อยว่ายังชอบกินดิบอยู่ไหม", "The first mango’s ripe. Ask next door if they still prefer green ones.",
    "ป้านิ่มส่งพริกเกลือกลับมาหนึ่งถุง ไม่มีคำตอบสักคำ แต่ถุงใหญ่มาก", "Aunt Nim sent back a bag of chili salt. No note. A very big bag."),
  // 5-2  ทางลื่น / Slippery trail
  note("ลูกหว้า", "Wa",
    "ทางไปสวนป้านิ่มลื่นจนรองเท้าหนูติดโคลน ฝากตะกร้านี้ไปให้ที", "I lost my shoes in the mud. Take this basket to Aunt Nim’s orchard.",
    "ตะกร้ากลับมาพร้อมรองเท้าที่ล้างแล้ว มีดอกมะลิเสียบอยู่ข้างละดอก", "Back came the basket with two clean shoes and a jasmine blossom in each."),
  // 5-3  เรือนแพกลางสวน / Orchard raft
  note("ลุงแพ", "Uncle Phae",
    "เรือนแพผมติดอยู่ระหว่างสองสวน ช่วยเอาป้ายเลขที่บ้านไปถามที่อำเภอที", "My raft sits between two orchards. Ask the district office what my address is.",
    "เขาให้เลขที่บ้านครึ่งหนึ่งของแต่ละฝั่ง ลุงเลยทำตู้จดหมายสองช่อง", "Half a number from each bank. Uncle made a postbox with two slots."),
  // 5-4  รอยเท้าจิ๋ว / Small tracks
  note("ป้านิ่ม", "Aunt Nim",
    "รอยเท้าเล็ก ๆ นี่เดินจากสวนฉันไปบ้านพี่บัว ฝากรูปไปถามพี่ที", "These tiny footprints lead straight to Bua’s. Show my sister the picture.",
    "ป้าบัวส่งรูปอีกรอยที่เดินสวนกลับมา ทั้งสองรอยมีน้ำมะม่วงเหนียวติดอยู่", "Bua sent a print going the other way. Both were sticky with mango juice."),
  // 5-5  เมล็ดในจดหมาย / A seed inside
  note("ลูกหว้า", "Wa",
    "ในซองนี้มีเมล็ดแบน ๆ ที่หนูเก็บตามรอยเท้า ฝากให้ป้าบัวดูค่ะ", "I found this flat seed on the trail. Show Aunt Bua what’s inside the envelope.",
    "ป้าบัวจำพันธุ์ได้ทันที ต้นนี้สองพี่น้องปลูกด้วยกันสมัยยังเด็ก", "Bua knew the variety. The sisters had planted that tree as children."),
  // 5-6  รถผลไม้ / Fruit cart
  note("คนเข็นผลไม้", "Fruit seller",
    "ล้อรถผมชนรากไม้ตรงรั้ว ฝากบอกเจ้าของต้นให้มาช่วยเก็บผลไม้ที", "My cart hit a root by the fence. Ask the tree’s owner to help pick up the fruit.",
    "พี่น้องออกมาคนละประตู ต่างคนต่างยกตะกร้าของอีกฝ่ายก่อน", "The sisters came out of separate gates. Each picked up the other’s basket first."),
  // 5-7  นกขโมยผล / Fruit thieves
  note("ป้าบัว", "Aunt Bua",
    "นกเอามะม่วงฉันไปตั้งสามลูก ฝากกระดาษห่อผลไปให้นิ่มด้วยนะ", "Birds took three mangoes. Give Nim some paper bags for hers too.",
    "นิ่มเปิดถุงดู ข้างในพี่สาววาดตาโต ๆ ไว้หลอกนกทุกใบ", "Inside each bag her sister had drawn two huge eyes to fool the birds."),
  // 5-8  บนยอดมะม่วง / Treetops
  note("ไคต์", "Kite",
    "มองจากยอดมะม่วงเห็นทางลับใต้รั้ว ฝากแผนผังนี้ให้ลูกหว้าที", "From the treetop I spotted a gap under the fence. Take Wa this diagram.",
    "ลูกหว้าพบลูกหมูป่าเดินคาบมะม่วงไปส่งให้แม่ที่อีกฝั่ง", "Wa spotted a boar piglet carrying a mango to its mother on the other side."),
  // 5-9  กลิ่นข้าวเหนียว / Sticky rice
  note("ป้านิ่ม", "Aunt Nim",
    "กลิ่นข้าวเหนียวมูนลอยมาไกลถึงครัวฉัน ฝากถามพี่บัวว่าหุงเผื่อไหม", "I can smell Bua’s coconut sticky rice from my kitchen. Did she make extra?",
    "พี่บัวตอบว่า “เผื่อเสมอ” แล้วส่งช้อนคู่เก่ามาให้เลือกก่อน", "“Always,” Bua wrote, sending their old spoons so Nim could pick first."),
  // 5-10  แผงขายเงาะ / Rambutan stall
  note("แม่ค้าเงาะ", "Rambutan seller",
    "เด็กสองคนลืมรูปนี้ไว้ที่แผงเงาะนานแล้ว ช่วยหาตัวเจ้าของที", "Two girls left this photograph at my stall years ago. Find them for me.",
    "เด็กในรูปคือบัวกับนิ่ม ทั้งคู่กำลังเทียบกันว่าใครปอกมะม่วงได้ยาวกว่า", "It was Bua and Nim, competing to peel the longest mango ribbon."),
  // 5-11  บ่ายฝนพรำ / Afternoon rain
  note("ลูกหว้า", "Wa",
    "ฝนตกอีกแล้ว ฝากร่มคันใหญ่ที่บ้านป้าบัวไปให้น้องสาวแกที", "It’s drizzling. Take the big umbrella from Aunt Bua’s to her sister.",
    "ป้านิ่มยืนรออยู่ครึ่งทางพร้อมร่มอีกคัน ทั้งสองคนเลยเดินไปส่งกันเอง", "Nim was halfway there with another umbrella. They walked each other home."),
  // 5-12  สวนใครสวนมัน / Dividing line
  note("ลุงแพ", "Uncle Phae",
    "คนรังวัดจะขีดเส้นผ่านต้นมะม่วง ฝากใบคำร้องนี้ให้สองบ้านเซ็นด้วย", "The survey line runs through the mango tree. Both homes need to sign this form.",
    "พี่น้องลากเส้นอ้อมต้นไม้คนละข้าง ตรงกลางเขียนว่า “สวนของสองเรา”", "Each sister drew around one side of the tree. In the middle they wrote “Ours.”"),
  // 5-13  กล่องข้าวที่หก / Spilled lunch
  note("เปา", "Bao",
    "ข้าวกล่องหกตรงรั้วครับ ฝากบอกลูกหว้าว่าผมกำลังไปตักใหม่", "I spilled lunch by the fence. Tell Wa I’m going back for another helping.",
    "เหนียวหนึบกับลูกช่วยเก็บใบตองจนหมด แล้วนั่งรอข้าวกล่องของตัวเอง", "Sticky and her piglet gathered the banana leaves, then waited for their share."),
  // 5-14  ทางข้ามคลอง / Stepping stones
  note("ลูกหว้า", "Wa",
    "หินข้ามคลองขาดไปก้อนหนึ่ง ช่วยเอาจดหมายเชิญไปให้บ้านตรงข้ามที", "One stepping stone is missing. Carry my invitation across the canal please.",
    "ลุงแพเลื่อนบ้านมาตรงช่องว่าง วันนี้ทุกคนเดินผ่านห้องนั่งเล่นลุง", "Uncle floated into the gap. The path ran straight through his living room."),
  // 5-15  มะม่วงลูกสุดท้าย / The last mango
  note("บัวกับนิ่ม", "Bua and Nim",
    "มะม่วงลูกสุดท้ายอยู่ในตะกร้า ส่งไปที่สวนของสองเรา ก่อนข้าวเหนียวเย็นนะ", "Take the last mango to the tree we share, before the sticky rice cools.",
    "พี่น้องแบ่งมะม่วงกันคนละครึ่ง เปลือกยาวเส้นเดียวพาดถึงจานทั้งสองใบ", "The sisters split the mango. One long curl of peel reached across both plates."),

  // 06  แนวปะการังแก้ว / Glass Reef
  // 6-1  ยามน้ำลง / Low tide
  note("ขิม", "Khim",
    "น้ำลงแล้ว หนูเจอขั้นบันไดโผล่มาจากทราย ฝากรูปนี้ไปถามแม่ที", "At low tide I found steps coming out of the sand. Show Mum this picture.",
    "แม่จำขั้นที่บิ่นได้ ตอนเด็กแม่เคยนั่งฟังดนตรีอยู่ตรงนั้น", "Mum recognized the chipped step. She used to sit there listening to concerts."),
  // 6-2  หินปะการัง / Coral stone
  note("แม่ของขิม", "Khim’s mum",
    "แนวปะการังบังเวทีเก่าหมดแล้ว ฝากแผนผังที่นั่งให้ขิมดูนะ", "The reef has grown over the old stage. Give Khim this seating plan.",
    "ที่นั่งริมสุดเขียนว่า “สำหรับวาฬ” กินที่ตั้งแต่แถวหนึ่งถึงแถวสิบ", "One place at the end was marked “Whale.” It took up the first ten rows."),
  // 6-3  แก้วแตก / Broken glass
  note("ช่างเป่าแก้ว", "Glassblower",
    "กระจกบานเก่าแตกเป็นเสี่ยง ๆ ฝากแบบหน้าต่างใหม่ให้คอรัลเลือกที", "The old window is shattered. Take Coral these designs for a new one.",
    "คอรัลเลือกแบบไม่มีบาน จะได้ฟังเสียงปลาร้องจากข้างนอกด้วย", "Coral chose an open arch so the fish outside could join the chorus."),
  // 6-4  ลอยขึ้นมา / Surface
  note("คอรัล", "Coral",
    "เห็นฟองกลม ๆ ลอยขึ้นมาทีละสามลูกไหม ฝากขิมจดจังหวะไว้ให้หน่อย", "See the bubbles rising in threes? Ask Khim to write down their rhythm.",
    "ขิมเคาะโต๊ะตามฟอง แม่ลุกขึ้นฮัมเพลงโดยไม่ต้องดูโน้ต", "Khim tapped the pattern on the table. Mum started humming without a score."),
  // 6-5  จดหมายในขวด / Bottle post
  note("ขิม", "Khim",
    "จดหมายในขวดเขียนว่า “ขาดคนตีระฆัง” ช่วยส่งใบสมัครของหนูที", "The bottle says “Bell player needed.” Deliver my application please.",
    "ขวดใบเดิมลอยกลับมาพร้อมเปลือกหอยเล็ก ๆ และคำว่า “รับแล้ว”", "Back came the same bottle with a tiny shell and one word. “Hired.”"),
  // 6-6  ทุ่นกระดิ่ง / Bell buoy
  note("คนเฝ้าทุ่น", "Buoy keeper",
    "กระดิ่งที่ทุ่นดังไม่ตรงจังหวะ ฝากโน้ตของขิมให้ฝูงปูดูที", "The buoy bell is off the beat. Take Khim’s music to the crabs.",
    "ปูตัวหนึ่งยอมรับว่าแอบตีเพิ่ม มันอยากมีท่อนเดี่ยวของตัวเอง", "One crab admitted sneaking in extra beats. It wanted a solo."),
  // 6-7  ทางลงวิหาร / Sunken steps
  note("อควา", "Aqua",
    "บันไดลงวิหารมีเลขกำกับทุกขั้น ส่งสำเนาตัวเลขนี้ให้แม่ของขิมที", "Each temple step has a number. Deliver this copy to Khim’s mum.",
    "แม่อ่านตัวเลขแล้วเล่นเป็นทำนอง บันไดทั้งสายคือโน้ตเพลงเก่า", "Mum played the numbers as notes. The staircase was an old song."),
  // 6-8  ระลอกคลื่น / Ripples
  note("มุก", "Pearlie",
    "ระลอกคลื่นพัดท่อนสุดท้ายขาดไป ฝากกระดาษโน้ตส่วนที่เหลือให้ไซเรน", "The last phrase washed away. Take the rest of the music to Siren.",
    "ไซเรนไม่ยอมร้องท่อนจบ เธอชี้ไปที่เก้าอี้ยาวสิบแถวแทน", "Siren wouldn’t sing the ending. She pointed to the seat ten rows long."),
  // 6-9  ตู้ปลาหาย / Lost aquarium
  note("ขิม", "Khim",
    "ตู้ปลาที่เคยวางข้างเวทีหายไป ช่วยถามคนเฝ้าทุ่นให้หน่อยค่ะ", "The aquarium beside the stage is gone. Can the buoy keeper tell me where?",
    "ในสมุดเขียนไว้ว่า “เปิดประตูตู้เมื่อวาน วันนี้ผู้ชมว่ายมาเอง”", "The log read, “Opened the tank yesterday. Today the audience swam in.”"),
  // 6-10  ผนึกมุก / Pearl seal
  note("ช่างเป่าแก้ว", "Glassblower",
    "ตรามุกบนซองนี้ติดแน่นมาก ฝากให้มุกลองฟังดูหน่อยว่าข้างในมีอะไร", "This pearl seal won’t budge. Ask Pearlie to listen through the envelope.",
    "เสียงต่ำยาวดังผ่านผนึก มุกบอกว่าเป็นจดหมายตอบรับจากวาฬ", "A long low note came through the seal. Pearlie called it a whale’s RSVP."),
  // 6-11  แสงจากเบื้องล่าง / Light below
  note("คอรัล", "Coral",
    "ไฟเวทีใช้ไม่ได้แล้ว ฝากบัตรเชิญแถวหน้าไปให้หมึกเรืองแสงด้วยนะ", "The stage lights are out. Give these front-row tickets to the glowing squid.",
    "พอหมึกนั่งประจำที่ แสงสีฟ้าก็ส่องจากพื้นขึ้นไปถึงเพดานน้ำ", "As the squid settled in, blue light traveled from the floor to the surface."),
  // 6-12  ฝูงม้าน้ำ / Seahorse shoal
  note("ม้าน้ำตัวเล็ก", "Little seahorse",
    "พวกเรามากันยี่สิบตัว แต่มีตั๋วใบเดียว ฝากถามว่าเข้าได้กี่ตัว", "There are twenty of us and only one ticket. How many can get in?",
    "ขิมพลิกตั๋วดู ด้านหลังเขียนว่า “หนึ่งใบต่อหนึ่งฝูง”", "Khim turned it over. On the back it said, “One ticket per shoal.”"),
  // 6-13  ท่าเรือใต้น้ำ / Sunken quay
  note("คนเฝ้าทุ่น", "Buoy keeper",
    "ท่าเรือใต้น้ำเงียบผิดปกติ ส่งป้ายจอดเรือใบใหญ่สุดมาให้หน่อย", "The sunken quay is awfully quiet. Bring the biggest berth sign we have.",
    "วาฬน้อยโผล่หัวพ้นป้าย ถามว่า “ตรงนี้จอดแม่หนูได้ไหม”", "A calf peeked over the sign. “Is there space here for my mum?”"),
  // 6-14  บันทึกนักดำน้ำ / Diver's note
  note("แม่ของขิม", "Khim’s mum",
    "ในบันทึกดำน้ำของแม่มีเรื่องวาฬคู่นี้อยู่ ฝากให้ขิมอ่านก่อนขึ้นเวที", "My diving log mentions this pair. Let Khim read it before the show.",
    "ขิมอ่านเจอว่าวาฬแม่ลูกคู่นี้ร้องท่อนจบแทนนักดนตรีมาทุกปี", "Every year the mother and calf had sung the last phrase for the musicians."),
  // 6-15  เสียงในหอย / Song in a shell
  note("ขิม", "Khim",
    "ฝากเปลือกหอยใบแรกคืนให้แม่ หนูเก็บเสียงคืนนี้ไว้ในนั้นแล้ว", "Return my first shell to Mum. I’ve saved tonight’s concert inside.",
    "แม่ได้ยินระฆังสามครั้ง เสียงวาฬสองเสียง แล้วก็ท่อนเดี่ยวของปู", "Mum heard three bells, two whales and, at last, the crab’s solo."),

  // 07  เขาหิมะหวาน / Sugar Snow
  // 7-1  เกล็ดแรก / First flake
  note("แม่จูน", "June",
    "หิมะเกล็ดแรกตกใส่ถ้วยพอดี ฝากป้ายเปิดร้านไอศกรีมขึ้นเขาหน่อย", "The first snowflake landed in my bowl. Take my ice cream shop sign uphill.",
    "พอพลิกป้ายเป็น “เปิด” มีใบสั่งของใบใหญ่เท่าผ้าปูโต๊ะเสียบเข้ามา", "The instant the sign read “Open,” an order the size of a tablecloth slid in."),
  // 7-2  รองเท้าหิมะ / Snow boots
  note("ช่างรองเท้า", "Cobbler",
    "มีคนสั่งรองเท้าหิมะสี่ข้าง ฝากแบบวัดเท้าไปให้เขากรอกที", "Someone ordered four snow boots. Ask them to fill in this sizing chart.",
    "แบบวัดกลับมาเป็นรอยวงกลมสี่วง วงเดียวก็เต็มพรมหน้าร้าน", "The chart came back with four circles. Just one filled the entire doormat."),
  // 7-3  ของหวานเย็น / Frozen treat
  note("โฟล", "Floe",
    "ผมต้องส่งไอศกรีมกะทิไปยอดเขา ฝากถามก่อนว่าเขาชอบใส่อะไร", "I’ve got coconut ice cream for the summit. What toppings do they like?",
    "บัตรตอบกลับมีรูปถั่วลิสงหนึ่งเม็ด ข้างใต้เขียนว่า “หนึ่งกระสอบ”", "The reply showed one peanut. Beneath it somebody had written “One sack.”"),
  // 7-4  เส้นทางน้ำแข็ง / Ice road
  note("แม่จูน", "June",
    "ทางน้ำแข็งมีรอยยาวเหมือนใครกวาดหิมะไว้ ฝากคำขอบคุณไปให้ที", "Somebody cleared a broad trail on the ice road. Deliver my thanks.",
    "ปลายทางมีไม้กวาดอันเล็กพิงอยู่ข้างรอยงวงขนาดใหญ่", "A tiny broom leaned beside an enormous trunk print at the end of the trail."),
  // 7-5  ใบสั่งโกโก้ / Hot cocoa order
  note("คนชงโกโก้", "Cocoa maker",
    "ใบสั่งโกโก้บอกว่าเอาแก้วเดียว แต่ขอหลอดตั้งสิบสองอัน ฝากถามที", "One cocoa, twelve straws. Could you double-check that order?",
    "คำตอบกลับมาว่า “สิบสองอันถูกแล้ว ขอแก้วกว้างกว่ากะละมังนิดหนึ่ง”", "“Twelve is right. One cup a little wider than a washtub, please.”"),
  // 7-6  เลื่อนบรรทุก / Freight sled
  note("คนขับเลื่อน", "Sled driver",
    "เลื่อนผมบรรทุกถ้วยยักษ์ได้ แต่ช่วยเอาช้อนไปส่งให้ก่อนนะ", "My sled can carry the giant cup. Please take the spoon ahead.",
    "พอส่งถึงมือ เจ้าของถ้วยเอาช้อนไปทำเป็นทางลื่นให้ลูกเพนกวิน", "The cup’s owner turned the spoon into a slide for some penguin chicks."),
  // 7-7  ขนมละลาย / Meltdown
  note("โฟล", "Floe",
    "ไอศกรีมใกล้ละลายแล้ว ฝากชามเย็นไปให้เด็ก ๆ ที่กำลังต่อคิวที", "My ice cream’s melting. Bring cold bowls for the little ones in line.",
    "เด็ก ๆ ขอน้ำกะทิที่ละลายไปทำหวานเย็นรอบสอง ไม่มีใครยอมเสียสักหยด", "They saved the melted coconut milk for ice pops. Not a drop went to waste."),
  // 7-8  ผ้าพันคอ / Long scarf
  note("ป้าถักไหม", "Auntie Knit",
    "ผ้าพันคอผืนนี้ถักตั้งแต่ปีที่แล้ว ฝากไปลองกับลูกค้าตัวโตที", "I started this scarf last winter. Take it to my tallest customer for a fitting.",
    "ผ้าพอดีรอบงวงหนึ่งรอบ ที่เหลือปลิวเป็นธงบอกทางให้คนขับเลื่อน", "It wrapped once around a trunk. The rest flew like a flag for the sled driver."),
  // 7-9  อุโมงค์เย็น / Cold tunnel
  note("ลูกเพนกวิน", "Penguin chick",
    "ในอุโมงค์มีเสียงสะอื้นเบา ๆ ฝากผ้าเช็ดหน้าไปให้คนในนั้นที", "Someone’s sniffing in the ice tunnel. Slip them my handkerchief.",
    "เจ้าของงวงหัวเราะแล้วสั่งน้ำมูกทีเดียว หิมะปลิวออกจากอุโมงค์ทั้งสองด้าน", "One enormous nose blow sent snow puffing from both ends of the tunnel."),
  // 7-10  ทางกลับของเพนกวิน / Penguin trail
  note("โฟล", "Floe",
    "ลูกเพนกวินหลงอยู่บนเขาสิบสองตัว ฝากรูปทางลงนี้ให้พ่อแม่พวกเขาที", "Twelve chicks are stuck up here. Bring their families this picture of the trail.",
    "พ่อแม่จำผ้าพันคอได้ ชิลลีพาเด็ก ๆ กลับทางนี้ทุกหน้าหนาว", "The parents knew the scarf. Chilly took the chicks home this way every winter."),
  // 7-11  เขตลูกเห็บ / Hail zone
  note("ชิลลี", "Chilly",
    "ลูกเห็บเคาะหลังคาดังจนน้อง ๆ ตกใจ ฝากสมุดเพลงมาให้ฉันหน่อย", "Hail’s rattling the roof and scaring the chicks. Please bring my songbook.",
    "ชิลลีเคาะจังหวะตามลูกเห็บ เสียงร้องสิบสองเสียงดังกลบหลังคา", "Chilly tapped along with the hail. Twelve little singers drowned it out."),
  // 7-12  จดหมายแช่แข็ง / Frozen mail
  note("ลูกเพนกวิน", "Penguin chick",
    "จดหมายถึงแม่แข็งติดกันหมดเลย ฝากส่งทั้งแผ่นน้ำแข็งนี่ได้ไหม", "Our letters to Mum froze together. Could you deliver the whole sheet of ice?",
    "พอน้ำแข็งละลาย จดหมายทั้งสิบสองใบลงท้ายเหมือนกันว่า “อิ่มมาก”", "The letters thawed. All twelve ended the same way. “Very full.”"),
  // 7-13  หิมะลวงตา / Whiteout
  note("แม่จูน", "June",
    "หิมะขาวจนมองไม่เห็นธง ฝากน้ำหวานสีแดงไปให้คนที่รอข้างทาง", "We’ve lost the flag in the snow. Take this red syrup to the parents.",
    "แม่เพนกวินหยดน้ำหวานเป็นจุด ๆ บนหิมะ เหมือนเชอร์รี่วางเรียงกัน", "The parents dotted the snow with syrup. A row of bright red cherries appeared."),
  // 7-14  ตรงขอบฟ้า / The ridgeline
  note("คนขับเลื่อน", "Sled driver",
    "ตรงสันเขามีใครโบกผ้าผืนยาว ฝากกล้องส่องทางไกลให้โฟลที", "Someone’s waving a long scarf on the ridge. Give Floe my binoculars.",
    "โฟลนับหัวได้สิบสองหัว แล้วเห็นงวงที่สิบสามชูแก้วเปล่าขอเติม", "Floe counted twelve heads, then a trunk holding up an empty cup for a refill."),
  // 7-15  รอยเท้ายักษ์ / Giant footprints
  note("ลูกเพนกวิน", "Penguin chicks",
    "ฝากรองเท้าสี่ข้างไว้ตรงรอยเท้ายักษ์ พวกเราเก็บค่าขนมซื้อให้ชิลลี", "Leave four boots by the giant footprints. We saved our treat money for Chilly.",
    "ชิลลีลองเดินรอบร้านสิบสองรอบ ให้เด็กแต่ละตัวได้นั่งบนหลังคนละรอบ", "Chilly took twelve laps around the shop, one ride on her back for every chick."),

  // 08  ชุมทางทองเหลือง / Brass Junction
  // 8-1  ไขลานตอนเช้า / Morning winding
  note("นายสถานี", "Stationmaster",
    "ทุกเช้าลุงชิดมาไขลานให้สถานี พรุ่งนี้เขาจะมาครั้งสุดท้าย ฝากบัตรเชิญที", "Chit winds our clock at dawn. Tomorrow’s his last day. Pass out these invites.",
    "คนทั้งชานชาลาลงชื่อแล้ว เว้นว่างไว้ช่องเดียวให้เจ้าของงาน", "Everyone on the platform signed. Only the guest of honor’s space was blank."),
  // 8-2  กริ่งส่งของ / Doorbell
  note("บราส", "Brass",
    "กริ่งส่งของหน้าบ้านลุงเสีย ช่วยเอาพัสดุไปเคาะประตูเรียกแกหน่อย", "Chit’s doorbell is broken. Knock when you deliver this parcel.",
    "ลุงเปิดประตูพร้อมกริ่งอันเก่า “ยังดังดี แต่ชอบให้คนแวะคุยมากกว่า”", "Chit held up the bell. “Works fine. I like it when people stop to chat.”"),
  // 8-3  ตั๋วเที่ยวเดียว / One-way ticket
  note("ลุงชิด", "Uncle Chit",
    "ฝากรูปตั๋วเที่ยวเดียวไปให้พี่สาวลุง บอกว่าเก็บห้องเล็กไว้ให้หน่อย", "Show my sister my one-way ticket. Ask her to save me the little room.",
    "พี่สาวส่งกุญแจกลับมา พวงกุญแจยังเป็นรูปรถไฟที่ลุงทำให้ตอนเด็ก", "His sister sent the key, still on the toy train he’d made her as a boy."),
  // 8-4  รางสลับ / Switchback
  note("คนสับราง", "Signal keeper",
    "รางสายเก่าเปลี่ยนเลขไปแล้ว ฝากตารางเดินรถฉบับใหม่ให้ลุงชิดที", "The old line has a new number. Get Chit the revised timetable.",
    "ลุงวงเวลาออกเดินทางไว้สองรอบ ด้านข้างเขียนว่า “ขาดไปนาทีหนึ่ง”", "He circled the departure twice. In the margin he wrote, “One minute missing.”"),
  // 8-5  พัสดุตรงเวลา / On the dot
  note("พ่อค้าซาลาเปา", "Bun vendor",
    "อยากให้ซาลาเปาถึงมือลุงตอนแปดโมงตรง ช่วยส่งให้ตรงเวลาหน่อยนะ", "Get this steamed bun to Chit at eight sharp. Timing matters today.",
    "ลุงแบ่งครึ่งให้เด็กที่วิ่งมาสาย พอนาฬิกาตีแปด เด็กก็ยังกินทัน", "Chit shared it with a late pupil. Both finished before the eighth chime."),
  // 8-6  เข็มนาทีหาย / Missing minute
  note("ต๊อก", "Tock",
    "เข็มนาทีหายจากหน้าปัดแล้ว ส่งใบแจ้งของหายให้ทุกชานชาลาที", "The minute hand is missing. Send a lost property notice to every platform.",
    "ตั๋วเก่าทุกใบมีรอยเข็มชี้ช้ากว่าตารางใหม่อยู่หนึ่งนาทีพอดี", "Every old ticket bore a clock mark exactly one minute behind the new schedule."),
  // 8-7  หลังตู้เซฟ / Behind the safe
  note("คนขายตั๋ว", "Ticket clerk",
    "กระดาษแผ่นนี้หล่นอยู่หลังตู้เซฟ ฝากให้ลุงชิดช่วยอ่านลายมือที", "Found this sheet behind the safe. Can Chit read the handwriting?",
    "เป็นรายชื่อคนที่เคยวิ่งไม่ทันรถ ชื่อแรกคือลุงชิดตอนเด็ก", "It was a list of people who’d missed a train. Young Chit was first."),
  // 8-8  สถานีช่าง / Workshop stop
  note("ริเว็ต", "Rivet",
    "เอารูปหน้าปัดเก่าไปที่สถานีช่างให้ที อยากรู้ว่าลุงทำอะไรกับนาทีที่หายไป", "Take this dial sketch to the workshop. What did Chit do with that minute?",
    "ช่างดึงลิ้นชักออกมา ในนั้นมีเข็มนาทีเล็ก ๆ เท่าก้านไม้ขีด", "The watchmaker opened a drawer. Inside lay a minute hand as tiny as a match."),
  // 8-9  รอบดึก / Night shift
  note("ยามกะดึก", "Night porter",
    "ผมรู้ว่าลุงชิดเก็บอะไรไว้ ฝากสมุดเวรรอบดึกให้นายสถานีด้วย", "I know what Chit was saving. Take the stationmaster my night log.",
    "หน้าฝนลุงยืนรอคนกางร่ม หน้าแล้งรอแม่ค้าหาบน้ำ ทุกครั้งนาทีเดียว", "A minute for umbrellas in the rain. A minute for the water seller in the heat."),
  // 8-10  เสียงระฆังบอกเวลา / Chiming hour
  note("นายสถานี", "Stationmaster",
    "ตอนระฆังบอกเวลาดัง ฝากป้ายนี้ให้คนขับรถทุกขบวนอ่านก่อนนะ", "When the clock strikes, hand this notice to every driver.",
    "ป้ายเขียนว่า “เพิ่มเวลาจอดหนึ่งนาทีทุกสถานี” ข้างใต้มีลายเซ็นลุง", "“One extra minute at every stop.” Chit had signed at the bottom."),
  // 8-11  สกรูตัวเล็ก / Tiny screw
  note("ริเว็ต", "Rivet",
    "สกรูตัวเล็กในซองนี้เป็นของนาฬิกาพก ส่งให้ช่างก่อนรถรอบบ่ายที", "A tiny pocket watch screw. Get it to the shop before the afternoon train.",
    "เข็มนาทีที่หายไปเข้าที่พอดี หน้าปัดจิ๋วสลักชื่อคนในรายชื่อทุกคน", "The lost hand fit perfectly. All the names from the list circled the tiny dial."),
  // 8-12  ทางรถไฟสายเก่า / Old railway
  note("พี่สาวลุงชิด", "Chit’s sister",
    "ทางรถไฟสายเก่าผ่านหลังบ้านเรา ฝากรูปนี้ให้น้องดูตอนนั่งรถนะ", "The old line runs past our house. Give my brother this photo for the trip.",
    "ในรูปมีเด็กวิ่งตามรถไฟกับพี่สาวที่ยืนรออยู่สถานีถัดไป", "In the picture a boy chased a train. His sister waited one stop ahead."),
  // 8-13  แสตมป์ผิดเวลา / Wrong postmark
  note("ต๊อก", "Tock",
    "แสตมป์บนกล่องนาฬิกาลงเวลาพรุ่งนี้ ฝากถามคนประทับตราที", "The watch box is postmarked tomorrow. Ask the clerk who stamped it.",
    "คนขายตั๋วอมยิ้ม “ของขวัญชิ้นนี้ต้องฝากคนส่งให้ตัวเองพรุ่งนี้”", "The clerk smiled. “Tomorrow the postman gets to deliver this one to himself.”"),
  // 8-14  ชานชาลาสุดท้าย / Last platform
  note("บราส", "Brass",
    "ชานชาลาสุดท้ายคนแน่นมาก ฝากกระเป๋าลุงชิดไปไว้ข้างที่นั่งริมหน้าต่างที", "The last platform’s packed. Put Chit’s bag beside the window seat.",
    "ใต้กระเป๋ามีกล่องนาฬิกา ป้ายผู้รับเขียนว่า “เด็กชายชิด ผู้มาสาย”", "A watch box waited under the bag. “For young Chit, who was late.”"),
  // 8-15  หนึ่งนาทีก่อนออก / One minute left
  note("ลุงชิด", "Uncle Chit",
    "อีกนาทีรถจะออก ช่วยส่งโปสการ์ดใบสุดท้ายให้พี่สาวลุงหน่อย", "One minute to departure. Please deliver my last postcard to my sister.",
    "พี่สาวขึ้นมานั่งข้างลุงทันพอดี “คราวนี้พี่มารอถูกสถานีแล้วนะ”", "His sister slid into the next seat. “I waited at the right station this time.”"),

  // 09  ท่ามังกรกระดาษ / Dragon Pier
  // 9-1  กระดาษสีชาด / Scarlet paper
  note("เหมย", "Mei",
    "ปีนี้อาม่าดูขบวนจากบ้าน ฝากกระดาษสีชาดให้แกเขียนคำอวยพรด้วยนะ", "Grandma’s watching from home this year. Take her some scarlet paper for a wish.",
    "อาม่าเขียนแค่สองคำว่า “เลี้ยวซ้าย” เหมยอ่านซ้ำจนกระดาษยับ", "Grandma wrote two words. “Turn left.” Mei read them till the paper creased."),
  // 9-2  หัวขบวน / Leading float
  note("คนเชิดหัว", "Head dancer",
    "หัวขบวนต้องเลี้ยวขวาตรงท่าเรือ ฝากเส้นทางนี้ให้อาม่าดูหน่อยครับ", "The lead float turns right at the pier. Can you show Grandma our route?",
    "อาม่าลากเส้นสีแดงเข้าซอยเล็ก ๆ ที่ไม่มีขบวนไหนเคยผ่าน", "Grandma drew a red line down an alley no parade had ever entered."),
  // 9-3  ปลายหางมังกร / Dragon tail
  note("เหมย", "Mei",
    "หนูได้เชิดปลายหางมังกรอีกแล้ว ฝากถามอาม่าว่าทำยังไงให้คนเห็นหนูบ้าง", "I’m the tail again. Ask Grandma how anyone’s supposed to see me back here.",
    "อาม่าส่งกระจกพกมาให้ “ลองมองดูว่าใครอยู่หลังหางบ้าง”", "Grandma sent a pocket mirror. “Look who’s behind the tail.”"),
  // 9-4  ซุ้มโคม / Lantern arch
  note("ช่างโคม", "Lantern maker",
    "เด็กหลังซุ้มโคมมองไม่เห็นขบวน ฝากเก้าอี้เตี้ย ๆ ไปให้พวกเขาหน่อย", "The children behind the lantern arch can’t see. Take them these stools.",
    "เหมยเห็นเด็กหกคนในกระจก พวกเขาโบกมือให้ปลายหางพร้อมกัน", "Six children appeared in Mei’s mirror. All six waved at the tail."),
  // 9-5  คำอวยพร / Good wishes
  note("เด็กท้ายซอย", "Alley kids",
    "ฝากคำอวยพรหกใบไปติดหางมังกรที พวกเราต้องอยู่เฝ้าร้านถึงค่ำ", "Tie our six wishes to the tail. We’re minding the shop until dark.",
    "หกใบเขียนเหมือนกันว่า “ขอให้มังกรมาเล่นในซอยเราสักครั้ง”", "All six said, “Please let the dragon come play in our alley just once.”"),
  // 9-6  กลองใบใหญ่ / Big drum
  note("ไทโกะ", "Taiko",
    "กลองใบใหญ่เข้าซอยไม่ได้ ฝากไม้กลองคู่เล็กนี้ไปให้เด็ก ๆ ลองตีดู", "The big drum won’t fit the alley. Let the children try my little drumsticks.",
    "เด็ก ๆ เคาะกล่องขนมไหว้พระจันทร์ เสียงดังพอให้คนหัวขบวนหันมา", "They drummed on mooncake tins. Even the head dancer turned around."),
  // 9-7  ปมเชือกแดง / Red knot
  note("อาม่า", "Grandma",
    "ปมแดงที่หางมังกรคลายได้ ฝากรูปตอนอาม่าสาว ๆ ไปให้เหมยดูนะ", "That red knot on the tail comes loose. Give Mei this photo from my dancing days.",
    "ในรูปอาม่าถือปลายหางเหมือนเหมย แต่หางของอาม่ามีตาสองดวง", "Grandma was carrying the tail too. Only hers had two eyes."),
  // 9-8  เถ้าธูป / Incense ash
  note("เหมย", "Mei",
    "ขี้เถ้าธูปปลิวติดรูปเก่า ฝากให้ช่างโคมดูหน่อยว่าตรงนั้นเขียนอะไร", "Incense ash covered the corner of the photo. Can the lantern maker read it?",
    "พอปัดเถ้าออก เห็นคำว่า “มังกรตัวที่สองเริ่มตรงนี้”", "A brush swept away the ash. “The second dragon starts here.”"),
  // 9-9  เรือมังกร / Dragon boat
  note("คนพายเรือ", "Dragon boat crew",
    "เรือมังกรเก่าของเรายังมีตาไม้คู่หนึ่ง ฝากไปให้เหมยลองทาบดูที", "We kept the wooden eyes from our old dragon boat. See if they fit Mei’s plan.",
    "ตาซ้ายพอดีเป๊ะ ตาขวาใหญ่กว่าเล็กน้อย มังกรเลยดูเหมือนกำลังขยิบตา", "One eye was a little too big. The dragon looked like it was winking."),
  // 9-10  หน้ากากกระดาษ / Paper mask
  note("หน้าเชิด", "Parade",
    "หน้ากากกระดาษใบนี้เหลือจากปีที่แล้ว ส่งให้เด็กท้ายซอยระบายสีที", "Take last year’s spare mask to the alley kids. Let them paint it.",
    "มือเล็กหกคู่แต้มสีคนละเกล็ด พอผูกปมแดง หน้ากากก็กลายเป็นหัวมังกร", "Six pairs of hands painted the scales. One red knot made a dragon’s head."),
  // 9-11  เต้นตามจังหวะ / Dance step
  note("ไทโกะ", "Taiko",
    "ช่วยส่งจังหวะใหม่ให้คนเชิดที ตีสองครั้งให้มังกรทั้งคู่หันหลังชนกัน", "Pass the dancers my new beat. Two taps and the dragons go back to back.",
    "ตึง ตึง หัวใหญ่เลี้ยวขวา หางเล็กหันกลับแล้วเริ่มเต้นนำเอง", "Boom, boom. The big head went right. The little tail turned to lead."),
  // 9-12  ลานประลอง / Festival ring
  note("กรรมการงานแห่", "Ring judge",
    "ลานประลองเปิดรอบพิเศษ ฝากป้ายหมายเลขให้มังกรตัวที่สองด้วย", "There’s an extra round in the ring. Deliver this number to the second dragon.",
    "เหมยคืนหมายเลขให้กรรมการ “เรารับปากคนดูในซอยไว้ก่อนแล้วค่ะ”", "Mei returned the number. “We promised the children in the alley first.”"),
  // 9-13  บนหลังคา / Rooftops
  note("หลงโคม", "Lantern",
    "มองจากหลังคาเห็นทางโล่งเข้าซอยแล้ว ฝากธงเขียวให้เหมยหน่อย", "I can see a clear path from the rooftop. Wave the green flag for Mei.",
    "เหมยมองในกระจก คราวนี้เด็กทั้งซอยกำลังเดินตามหางมังกรของเธอ", "In Mei’s mirror the whole alley was following her dragon’s tail."),
  // 9-14  คำขอสุดท้าย / One last wish
  note("อาม่า", "Grandma",
    "ฝากคำขอสุดท้ายให้หลานที ถ้าเลี้ยวซ้ายแล้ว เจอกันที่หน้าประตูนะ", "One last wish for my granddaughter. When you turn left, meet me at the gate.",
    "เหมยเอื้อมมือไปเคาะประตู อาม่ายื่นมือออกมารับไม้เชิดหางพอดี", "Mei reached out to knock. Grandma reached out to take the tail pole."),
  // 9-15  ส่งมังกรกลับบ้าน / Homeward dragon
  note("เหมย", "Mei",
    "ส่งรูปขบวนเล็กกลับไปที่ท่าเรือด้วยนะ มังกรตัวนี้มีบ้านอยู่ในซอยแล้ว", "Send this photo back to the pier. Our little dragon has a home in the alley now.",
    "หัวขบวนใหญ่หยุดรออยู่ปากซอย อาม่าเป็นคนนำมังกรทั้งสองตัวกลับบ้าน", "The big parade waited at the corner. Grandma led both dragons home."),

  // 10  สวนมรสุม / Storm Garden
  // 10-1  เมฆแรก / First cloud
  note("ครูฝน", "Teacher Fon",
    "เมฆก้อนแรกมาถึงแล้ว ฝากใบยืมหนังสือให้เด็ก ๆ ในสวนก่อนฝนตกนะ", "First cloud of the season! Get these library slips to the children before rain.",
    "มีใบยืมเพิ่มมาหนึ่งใบ ตรงช่องชื่อเป็นรอยอุ้งเท้าเปียก ๆ", "One extra slip came back with a damp paw print where the name should be."),
  // 10-2  ท่อระบายน้ำ / Rain channel
  note("คนสวน", "Gardener",
    "เจอหน้าหนังสือติดตะแกรงท่อระบายน้ำ ช่วยเอาไปถามครูฝนหน่อย", "A page got caught in the drain grate. Does Teacher Fon know the book?",
    "เป็นหน้าสุดท้ายของเรื่องแมวกลัวฟ้าร้อง ตัวหนังสือไหลออกไปหมดแล้ว", "It was the last page of The Cat Who Feared Thunder. Every word had washed away."),
  // 10-3  ในเงาร่ม / Under the brolly
  note("โคลเวอร์", "Clover",
    "มีแมวมาหลบใต้ร่มใบไม้ของฉัน ฝากเอาป้ายชื่อที่คอมันไปให้ครูดูที", "A cat’s sheltering under my leaf. Show its name tag to the teacher.",
    "ป้ายเขียนว่า “ลูกจ้างห้องสมุด” ครูฝนบอกว่าชื่อจริงของมันคือหยดน้ำ", "The tag read “Library Staff.” Teacher Fon said its real name was Drop."),
  // 10-4  เสียงฟ้าร้อง / Thunder roll
  note("เด็กชายนัท", "Nat",
    "ฟ้าร้องทีไร หยดน้ำจะมุดชั้นหนังสือ ฝากหมอนใบนี้ให้มันด้วยนะ", "Drop hides in the shelves whenever it thunders. Take him my pillow.",
    "หยดน้ำดันหมอนกลับออกมา ข้างในปลอกมีหนังสือที่ขาดหน้าจบ", "Drop pushed it back. Inside the pillowcase was the book with the missing ending."),
  // 10-5  สายล่อฟ้า / Lightning rod
  note("ครูฝน", "Teacher Fon",
    "รูปบนปกมีสายล่อฟ้ารูปร่ม ฝากถามเจ้าของตึกนั้นว่าเคยอ่านเรื่องนี้ไหม", "See the umbrella-shaped lightning rod? Ask there who knows this book.",
    "คนทั้งตึกเคยอ่าน แต่ทุกคนจำตอนจบได้คนละแบบ", "Everyone in the building had read it. Each remembered a different ending."),
  // 10-6  ฝนพัดย้อน / Cross rain
  note("ป้าชั้นสาม", "Third-floor auntie",
    "ฉันจำได้ว่าฝนพัดย้อนขึ้นฟ้า ฝากตอนจบที่ฉันเขียนให้เด็ก ๆ อ่านดู", "I remember rain blowing back up to the sky. Give the children my ending.",
    "นัทวาดเม็ดฝนเป็นลูกโป่ง แมวในรูปค่อย ๆ ลอยพ้นก้อนเมฆ", "Nat drew every drop as a balloon. The cat drifted up through the clouds."),
  // 10-7  หยดน้ำบนซอง / Wet envelope
  note("ดริป", "Drip",
    "หยดน้ำบนซองนี้เรียงกันแปลก ๆ ช่วยส่งให้ครูฝนดูก่อนแห้งนะ", "These drops make a funny pattern. Show Teacher Fon before they dry.",
    "ครูวางกระดาษทับแล้วได้รอยเท้าแมวเรียงไปถึงขอบหน้าต่าง", "She pressed paper to the glass. A trail of tiny paw prints led to the sill."),
  // 10-8  สวนฝน / Rain garden
  note("คนสวน", "Gardener",
    "สวนรับน้ำมีหนังสือเล่มเล็ก ๆ ลอยมา ฝากส่งเข้าห้องสมุดหน่อย", "A little book floated into the rain garden. Bring it to the library.",
    "ปกทำจากใบตอง ข้างในมีตอนจบอีกแบบจากเด็กที่อยู่ท้ายสวน", "A banana leaf kept another ending dry. A child across the garden wrote it."),
  // 10-9  ตึกหลบฝน / Shelter
  note("เด็กชายนัท", "Nat",
    "คนหลบฝนอยู่เต็มตึกแล้ว ฝากบัตรห้องสมุดชั่วคราวไปให้ทุกคนที", "People are sheltering in the hall. Take them these temporary library cards.",
    "คนที่ยังเขียนไม่คล่องเล่าตอนจบให้เพื่อนข้าง ๆ ช่วยจด", "Some told their endings aloud. Their neighbors wrote them down."),
  // 10-10  สะพานเมฆ / Cloud bridge
  note("เกล", "Gale",
    "หนังสือผ่านสะพานเมฆไม่ได้ ฝากถุงผ้าใบใหญ่ไปให้ครูฝนรวบต้นฉบับที", "Books can’t cross Cloud Bridge. Bring Fon this bag for the loose pages.",
    "ถุงหนักขึ้นเรื่อย ๆ เพราะทุกบ้านฝากตอนจบเพิ่มเข้ามาอีกบ้านละหน้า", "The bag got heavier. Every household had slipped in one more ending."),
  // 10-11  ใต้รางน้ำ / By the gutter
  note("แม่ลูกแมว", "Mother Cat",
    "ใต้รางน้ำมีตะกร้าเปล่า ฝากเอาไปวางข้างหมอนของหยดน้ำที", "There’s an empty basket by the gutter. Put it next to Drop’s pillow.",
    "หยดน้ำเอาหนังสือทุกเล่มใส่ตะกร้า แล้วนอนทับเหมือนแม่ไก่กกไข่", "Drop packed it full of books and settled on top like a hen on her eggs."),
  // 10-12  ทางแยกฟ้าผ่า / Flash fork
  note("มรสุม", "Monsoon",
    "ทางแยกที่มีรูปสายฟ้า ฝากจดหมายของฉันไว้ตู้สีเขียวด้วยนะ", "Leave my letter in the green box at the fork marked with a lightning bolt.",
    "ในซองมีคำขอโทษ “ฉันชอบเสียงกลอง แต่ลืมถามว่าแมวชอบด้วยไหม”", "Inside was an apology. “I love drums. I forgot to ask if cats do too.”"),
  // 10-13  จดหมายไม่เปียก / Dry mail
  note("ครูฝน", "Teacher Fon",
    "จดหมายฉบับนี้ไม่เปียกสักนิด ฝากให้ช่างเย็บเล่มดูวิธีห่อหน่อย", "This letter stayed perfectly dry. Show the bookbinder how it was wrapped.",
    "ช่างเย็บปกใบตองให้ทุกเรื่อง ลูกจ้างห้องสมุดประทับอุ้งเท้าตรวจงาน", "Each book got a banana-leaf cover. Library Staff stamped each with a paw."),
  // 10-14  ก่อนฟ้าสาง / Before sunrise
  note("เด็กชายนัท", "Nat",
    "ก่อนฟ้าสาง ฝากเรือของเล่นลำนี้ให้ครูฝนลองใส่หนังสือดูสักเล่ม", "Before dawn, ask Teacher Fon to try fitting a book aboard my toy boat.",
    "เรือลำน้อยแวะทุกบ้านตามคลอง ขากลับเต็มไปด้วยบัตรขอยืม", "The boat stopped at every house and came back full of library slips."),
  // 10-15  ดวงตาพายุ / Storm eye
  note("ครูฝน", "Teacher Fon",
    "ตรงกลางพายุเงียบสนิท ช่วยเอาตอนจบทั้งหมดไปอ่านให้หยดน้ำฟังที", "It’s quiet in the eye of the storm. Read all the endings to Drop now.",
    "หยดน้ำหลับตั้งแต่หน้าแรก ครูจึงเขียนหน้าสุดท้ายว่า “อ่านต่อพรุ่งนี้”", "Drop fell asleep on page one. Fon wrote the last line. “More tomorrow.”"),

  // 11  ท่าดาวตก / Star Wharf
  // 11-1  ตั๋วขึ้นดาว / Star ticket
  note("อิง", "Ing",
    "พี่ฟ้าส่งตั๋วขึ้นดาวมาให้หนึ่งใบ ฝากถามว่าเอาความคิดถึงขึ้นไปด้วยได้ไหม", "Fah sent a star ticket. Ask my sister if there’s room for how much I miss her.",
    "พี่ตอบว่า “ได้ เอามาให้หมด ที่นี่ของหนักแค่ไหนก็ลอยได้”", "“Bring all of it,” Fah wrote. “Even heavy things float up here.”"),
  // 11-2  ท่าเรือลอยฟ้า / Sky wharf
  note("พี่ฟ้า", "Fah",
    "ท่าเรือลอยฟ้ามีประตูเหมือนกันหมด ฝากผ้าเช็ดหน้าลายดาวให้อิงโบกที", "Every sky wharf gate looks alike. Give Ing this starry handkerchief to wave.",
    "อิงโบกผ้าครั้งเดียว คนทั้งท่าก็โบกตอบ มีแค่พี่ฟ้าที่วิ่งเข้ามากอด", "Everyone at the wharf waved back. Only Fah came running for a hug."),
  // 11-3  รหัสกลุ่มดาว / Constellation code
  note("โอปอล", "Opal",
    "รหัสกลุ่มดาวคืนนี้ผิดไปหนึ่งจุด ฝากแผนที่ให้พี่น้องคู่นั้นตรวจที", "One point in tonight’s star code is wrong. Ask the sisters to check my map.",
    "อิงจำรูปได้ พี่เคยต่อดาวเป็นรูปช้อน แต่คืนนี้ปลายด้ามหายไป", "Fah used to draw a spoon in the stars. Tonight its handle was short."),
  // 11-4  ลานแรงดึง / Gravity yard
  note("ออร์บิต", "Orbit",
    "ลานแรงดึงเก็บของที่หลุดวงโคจรไว้ ฝากส่งรายการนี้ให้พี่ฟ้าดูนะ", "The gravity yard catches things that slip out of orbit. Show Fah the list.",
    "รายการมีถุงเท้าข้างขวาห้าข้าง หมวกหนึ่งใบ และดาวจิ๋วที่ไม่ยอมบอกชื่อ", "Five right socks, one hat and a tiny star that wouldn’t give its name."),
  // 11-5  ซองจดหมายแสง / Light mail
  note("อิง", "Ing",
    "ช่วยเอาซองใสใบนี้ให้ดาวจิ๋วหน่อย ถ้าเขินก็เขียนตอบแทนการพูดได้", "Take the little star this clear envelope. If it’s shy, it can write back.",
    "ดาวจิ๋วใส่แสงลงไปหนึ่งกำมือ ซองสว่างพอให้เห็นคำว่า “หลง”", "The star tucked in a handful of light. It spelled one small word. “Lost.”"),
  // 11-6  หินกลางอากาศ / Floating rock
  note("พี่ฟ้า", "Fah",
    "หินก้อนนี้ลอยตามดาวจิ๋วมาด้วย ฝากให้ช่างแกะตราดูรอยข้างใต้ที", "This rock followed the star. Ask the engraver about the mark below.",
    "ทาลอนจำตราเรือได้ เป็นเรือที่ตั้งชื่อตามโนวา วาฬดาวหาง", "Talon knew the ship’s seal. It carried the name of Nova, the great whale."),
  // 11-7  ดาวหลงทาง / Wandering star
  note("โนวา", "Nova",
    "ฉันพาดาวหลงทางกลับบ้านทุกปี ฝากรูปดาวจิ๋วให้ลูกเรือจำหน้าไว้ที", "I take lost stars home every year. Give the crew this little one’s portrait.",
    "ลูกเรือพลิกรูปกลับด้าน ดาวดวงนี้มีรอยบิ่นพอดีกับด้ามช้อนบนฟ้า", "A deckhand turned it upside down. The notch fit the spoon’s handle in the sky."),
  // 11-8  หอนาฬิกาดาว / Astral clock
  note("คนตั้งเวลา", "Timekeeper",
    "หอนาฬิกาดาวเดินตามแสง ฝากซองของดาวจิ๋วไปให้ยืมสักครู่นะ", "The astral clock runs on light. May we borrow the little star’s envelope?",
    "พอเข็มเดินครบหนึ่งรอบ บนหน้าปัดก็ขึ้นเวลาเรือกลับบ้าน", "One turn of the hands revealed the departure time for the voyage home."),
  // 11-9  สมุดเดินเรือ / Ship's log
  note("กัปตันเรือ", "Captain",
    "สมุดเดินเรือขาดหน้าแรก ฝากถามพี่ฟ้าว่าเคยเห็นที่ไหนไหม", "My logbook’s missing its first page. Ask Fah if she’s seen it.",
    "หน้าแรกพับเป็นตั๋วอยู่ในกระเป๋าอิง ตรงรอยพับมีเส้นทางลับ", "Page one was folded into Ing’s ticket. A secret route ran along the crease."),
  // 11-10  รอยฝุ่นดาว / Stardust trail
  note("อิง", "Ing",
    "ฝุ่นดาวติดเต็มกระเป๋าเลย ฝากถุงเล็ก ๆ นี้ไปให้พี่ฟ้าส่องดูที", "My pocket’s full of stardust. Take this little bag to Fah’s telescope.",
    "ฝุ่นแต่ละเม็ดมีตัวอักษรหนึ่งตัว พอเทลงบนแผนที่ก็เรียงเป็นคำว่า “ตามมา”", "Each grain held a letter. Poured over the chart, they spelled “Follow me.”"),
  // 11-11  ทางช้างเผือก / Milky Way
  note("ไลรา", "Lyra",
    "ทางช้างเผือกคืนนี้มีแสงแน่นไปหมด ฝากโน้ตพิณไปให้โนวาฟังแทนที", "The Milky Way’s too bright to read tonight. Let Nova hear my harp tune instead.",
    "วาฬเลี้ยวตามเสียงพิณ อิงเห็นหางวาฬวาดทางโค้งอยู่ท่ามกลางดาว", "The whale followed the harp. Her tail drew a curve through the stars."),
  // 11-12  ข้ามวงโคจร / Orbit crossing
  note("พี่ฟ้า", "Fah",
    "พอข้ามวงโคจรแล้ว ฝากจดหมายลาให้ดาวจิ๋วเปิดอ่านบนฟ้านะ", "Give our goodbye letter to the little star once we cross the orbit.",
    "ดาวจิ๋วพุ่งกลับไปอยู่ปลายช้อน แสงเล็ก ๆ ตรงด้ามกะพริบสองที", "The little star darted back to the spoon. Its handle blinked twice."),
  // 11-13  ศูนย์กลางฟ้า / Celestial center
  note("ออร์บิต", "Orbit",
    "ใจกลางฟ้ามีจดหมายวนซ้ำอยู่ฉบับหนึ่ง ฝากอิงช่วยอ่านชื่อผู้รับที", "One letter keeps circling the center of the sky. Can Ing read the address?",
    "ยิ่งอิงขยับซองเข้าใกล้คนส่ง ตัวหนังสือบนซองก็ยิ่งชัดขึ้น", "The closer Ing held the envelope to the courier, the clearer the writing became."),
  // 11-14  ตู้จดหมายวงแหวน / Ring post
  note("อิง", "Ing",
    "ตู้จดหมายวงแหวนมีตราแปลก ๆ ฝากกดลงบนซองที่วนอยู่กลางฟ้าด้วยนะ", "Press the ring post’s strange stamp onto the letter that kept going round.",
    "วงแหวนพิมพ์รูปเกาะสิบเอ็ดเกาะ เหลือช่องว่างสุดท้ายหันไปทางตะวันออก", "The ring printed eleven islands. One empty space faced east."),
  // 11-15  ปลายหางดาว / Comet's end
  note("โนวา", "Nova",
    "ฝากจดหมายฉบับนี้ไปกับหางดาวของฉัน ปลายทางคือไปรษณีย์รุ่งอรุณ", "Ride my comet tail with this letter. Your stop is the First Light post office.",
    "อิงกับพี่ฟ้าโบกมือลา บนซองมีคำกำกับว่า “ต้องส่งถึงมือเท่านั้น”", "The sisters waved goodbye. A line appeared on the envelope. “Deliver by hand.”"),

  // 12  ไปรษณีย์รุ่งอรุณ / First Light
  // 12-1  ประตูทิศตะวันออก / East gate
  note("ยามประตูตะวัน", "East gate guard",
    "มีซองใบหนึ่งเดินทางมาไกลถึงสิบเอ็ดเกาะ ฝากส่งเข้าห้องคัดแยกตอนฟ้าสาง", "One envelope has crossed eleven islands. Take it to the sorting hall at dawn.",
    "พอแสงแรกแตะซอง ช่องว่างวงสุดท้ายก็ปรากฏรูปประตูที่คุณเพิ่งเดินผ่าน", "First light filled the last empty circle with a picture of the gate behind you."),
  // 12-2  ห้องคัดแยก / Sorting hall
  note("คนคัดจดหมาย", "Sorter",
    "เครื่องคัดซองนี้คืนมาทุกรอบ ช่วยนำไปให้พี่โพสต์ดูด้วยตาเองที", "The sorter keeps spitting this one back out. Let the postmaster see it himself.",
    "พี่โพสต์พลิกซองดู มันมีตราครบทุกเกาะแต่ไม่มีช่องให้ใส่ที่อยู่", "He turned it over. A stamp from every island and no space for an address."),
  // 12-3  ตราสีทอง / Gold stamp
  note("พี่โพสต์", "Postmaster",
    "ตราทองเก็บไว้ใช้กับจดหมายพิเศษ ฝากให้ทาลอนอ่านลายสลักตรงขอบที", "Ask Talon to read the tiny words around this special gold seal.",
    "ลายสลักเล็กเท่าขนแมว อ่านได้ว่า “คนรับเปลี่ยนที่อยู่ทุกวัน”", "In letters finer than a whisker it read, “The recipient moves every day.”"),
  // 12-4  เส้นทางลับ / Hidden route
  note("คิโบะ", "Kibo",
    "ทางลับในรอยพับตั๋วของอิงยังไปต่อได้ ฝากแผนที่อีกครึ่งให้ปิ๊ปที", "Ing’s ticket route keeps going. Take Pip the missing half of the map.",
    "พอต่อสองชิ้นเข้าด้วยกัน เส้นทางก็วกกลับไปถึงร้านข้าวต้มที่ท่าตะวัน", "The two halves made a route back to the rice soup shop at Sunport."),
  // 12-5  ผู้ส่งนิรนาม / Unknown sender
  note("แม่ของปั้น", "Pan’s mum",
    "คนส่งไม่ได้ลงชื่อไว้ แต่ฝากเศษไม้แผ่นนี้มาด้วย ลองเคาะฟังดูนะ", "Nobody signed the letter. They left this scrap of wood with it. Give it a tap.",
    "ไม้ดังเอี๊ยดเหมือนวันพ่อกลับบ้าน มีรอยอุ้งเท้าปิ๊ปอยู่ด้านหนึ่ง", "It squeaked like the day Dad came home. One side bore Pip’s paw print."),
  // 12-6  เงาไปรษณีย์ / Postal shadow
  note("นัลล์", "Null",
    "เงาคนส่งจดหมายตกค้างอยู่ในห้องนี้ ใครผ่านไปช่วยเอาคืนเจ้าของด้วย", "Someone left a courier’s shadow in my office. Please return it to its owner.",
    "คุณก้าวไปทางไหน เงาก็ก้าวตาม สายกระเป๋าบนไหล่อยู่ตรงกันพอดี", "It stepped where you stepped. The strap on its shoulder matched yours exactly."),
  // 12-7  ห้องจดหมายหาย / Dead letter office
  note("คนเฝ้าห้องเก็บของ", "Archive clerk",
    "ห้องจดหมายหายมีถุงหนึ่งใบที่ไม่มีใครมารับ ฝากป้ายเลขถุงให้นัลล์ที", "One satchel in the dead letter office was never claimed. Bring Null its tag.",
    "นัลล์ปลดปมด้ายสีส้มออก ข้างในมีจดหมายตอบกลับจากทุกเส้นทาง", "Null untied the orange thread. Inside were replies from every route."),
  // 12-8  ลายมือคุ้นตา / Familiar hand
  note("ปิ๊ป", "Pip",
    "ผมจำลายมือบนซองนี้ได้ ฝากเอาไปเทียบกับรูปท่าเรือของปั้นทีครับ", "I know this handwriting. Will you compare it with Pan’s harbor drawing?",
    "ลายมือคำว่า “จอง” ตรงกันทั้งสองใบ คราวนี้วงเก้าอี้ไว้สองตัว", "Both said “Reserved” in Dad’s hand. This time he’d circled two stools."),
  // 12-9  ทางกลับบ้าน / Way home
  note("ยายอุ่น", "Grandma Oun",
    "กลับบ้านผ่านทุ่งไหม ฝากด้ายเส้นเดิมให้คนที่ยังหาทางกลับไม่เจอที", "Crossing the fields? Give this thread to anyone still trying to get home.",
    "ด้ายพาคุณผ่านซุ้มโคม ต้นมะม่วง และหอที่มีดาวชื่อพู่กัน", "Past the lantern arch and mango tree it led, to a star named Phukan."),
  // 12-10  เรื่องที่ยังไม่ได้เล่า / Untold story
  note("ครูฝน", "Teacher Fon",
    "ยังมีตอนจบอีกหน้าที่หยดน้ำไม่ได้ฟัง ฝากคนส่งอ่านให้มันหน่อยนะ", "There’s one ending Drop never heard. Ask the courier to read it to him.",
    "หน้านั้นเล่าว่าคนถือหนังสือเปียกฝนแค่ไหน กว่าจะส่งเรื่องให้แมวฟัง", "It was about how wet the reader got bringing a story all the way to a cat."),
  // 12-11  ชื่อบนซอง / Name on the envelope
  note("นัลล์", "Null",
    "ถ้ารู้แล้วว่าซองนี้เป็นของใคร ช่วยเขียนชื่อไว้ตรงที่แสงส่องถึงที", "If you know who the letter is for, write the name where the light falls.",
    "พอคุณจับปากกา หมึกสีเงินก็เขียนเองว่า “ถึงคนที่ถือซองนี้อยู่”", "You picked up the pen. Silver ink wrote, “To the one holding this envelope.”"),
  // 12-12  ก่อนระฆังดัง / Before the bell
  note("ลุงชิด", "Uncle Chit",
    "ก่อนระฆังดัง ลุงขอส่งของที่เก็บไว้ให้คนส่งมานานแล้วนะ", "Before the bell rings, let me send the courier something I’ve saved for years.",
    "เข็มนาฬิกาหยุดเดินหนึ่งนาที นานพอให้คุณนั่งลงแกะจดหมายของตัวเอง", "The clock paused for one minute. Enough time to sit down and open your own mail."),
  // 12-13  หมึกหยดสุดท้าย / Last drop of ink
  note("ช่างหมึก", "Ink maker",
    "หมึกหยดสุดท้ายฝากไว้ให้คุณ อยากตอบจดหมายฉบับไหนก่อนก็ได้", "The last drop of ink is yours. Answer whichever letter you like first.",
    "หยดเดียวเขียนได้ทั้งหน้า พอคุณเขียนคำว่า “คิดถึง” หมึกก็เต็มขวดอีกครั้ง", "One drop filled a page. When you wrote “I miss you,” the bottle filled up again."),
  // 12-14  หน้าต่างบานแรก / First window
  note("ปั้น", "Pan",
    "ถ้าอ่านจบแล้ว ลองเปิดหน้าต่างบานแรกดูนะ หนูมีของจะอวด", "When you’re done, open the first window. I want to show you something.",
    "รูปท่าเรือใบใหม่มีร้านข้าวต้มหลังเล็กลง เพราะปั้นวาดคุณไว้ตัวโตเท่าภูเขา", "Pan drew the soup shop smaller this time. She drew you as big as a mountain."),
  // 12-15  ถึงคนส่งจดหมาย / To the courier
  note("ทุกคนบนสิบสองเกาะ", "All twelve islands",
    "ถึงคนส่งจดหมาย วันนี้มีคนรอคุณอยู่ที่ร้านเดิม คราวนี้ไม่ต้องถืออะไรมา", "Dear courier, we’re at the usual shop. No need to bring a thing this time.",
    "ไม้หน้าร้านดังเอี๊ยด ทุกคนขยับเก้าอี้ให้ “ชามนี้ของคุณนะ นั่งกินด้วยกันสิ”", "The plank squeaked. Everyone made room. “This bowl’s yours. Come sit with us.”"),

]
