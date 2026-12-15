# เที่ยวบินสองเชน · Solana Mainnet

KUB เลือกเกาะ ส่วนแฮชของ KUB และ Solana ร่วมกันกำหนดลำดับคลื่นใน [เกม](../public/js/express-core.js) ผู้เล่นทุกคนใช้คู่บล็อกเดียวกันตามวันที่ไทย เล่นได้โดยไม่ต้องมีกระเป๋า เกมอ่านข้อมูลสาธารณะจากทั้งสองเครือข่ายและตรวจผลบนเซิร์ฟเวอร์ ไม่มีการส่งเหรียญข้ามเชนหรือเขียนข้อมูลลง Solana

## ลองตรวจเอง

ใช้ Node 24 จากราก repo หลังติดตั้งตาม [คู่มือทีม](../CONTRIBUTING.md) คำสั่งแรกใช้ข้อมูลจำลองและหลักฐานที่บันทึกไว้ คำสั่งที่สองอ่าน RPC จริงและแสดงแหล่งข้อมูลทั้งสองฝั่ง

```sh
node --test tests/sol-post.test.mjs
node --input-type=module -e "import {mainAnchor} from './server/main-seal.js'; import {solPost} from './server/sol-post.js'; const kub=await mainAnchor('2026-12-15'); console.log(kub, await solPost(kub))"
```

หากต้องการให้ชุดทดสอบตรวจ RPC ของ Solana ด้วยและล้มเหลวเมื่อใช้ข้อมูลสำรอง ให้กำหนด `POSTWING_MAINNET_READ=1` ใน shell ทดสอบก่อนคำสั่งแรก

วันที่ 15 ธันวาคม 2569 กรุงเทพฯ ตรวจเทียบ [ข้อมูลที่บันทึก](evidence/sol-post-2026-12-15.json) กับ RPC ของ Solana ทั้งสองชื่อโดเมนหลักและ PublicNode เวลา 10.45 น. ได้ผลตรงกัน

| หลักฐาน | เวลาประเทศไทย | ค่า |
|---|---|---|
| [KUB 37876272](https://kubscan.com/block/37876272) | 00:00:01 | `0x0b99af5a157f3168778080aed9f5e738a3a75a3479ddacac47ce7608bf11f8ad` |
| [Solana บล็อกแม่ 481484565](https://explorer.solana.com/block/481484565) | 00:00:00 | `6j5MfRREPvVGcN1o55tCBXFoPgzk2txNwT7364Mm6yky` |
| [Solana 481484566](https://explorer.solana.com/block/481484566) | 00:00:01 | `25Whd23dWnsNz7BxsPiXdwrWvyaQxaHJ5vymZzTFeUJC` |

ผลที่คาดคือ `digest` เท่ากับ `0x9e6f8160257d87e881820febf940bf4385cf751dfa5ecb8b21f554420e776b6b` และ `seed` เท่ากับ `2658107744` เกมใช้ค่านี้เป็นจุดเริ่มต้นแล้วตรวจความเป็นไปได้ของแต่ละด่านอีกครั้ง

## ค้นหาและตรวจบล็อก

1. [เซิร์ฟเวอร์ KUB](../server/main-seal.js) เลือกบล็อกแรกของ KUB Mainnet หมายเลขเครือข่าย 96 ตั้งแต่เที่ยงคืนกรุงเทพฯ ใช้เวลาบล็อกนั้นเป็นเกณฑ์
2. [เซิร์ฟเวอร์ Solana](../server/sol-post.js) ตรวจ [getGenesisHash](https://solana.com/developers/docs/rpc/http/getgenesishash) ให้ตรงกับ `5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d` ใช้ [getSlot](https://solana.com/developers/docs/rpc/http/getslot) ที่ระดับ `finalized` และ [getBlockTime](https://solana.com/developers/docs/rpc/http/getblocktime) เพื่อค้นหาจุดตัดโดยประมาณ ถ้าข้าม slot จะใช้ [getBlocksWithLimit](https://solana.com/developers/docs/rpc/http/getblockswithlimit) หาบล็อกถัดไป
3. อ่าน [getBlock](https://solana.com/developers/docs/rpc/http/getblock) แบบ `finalized` ทั้งคู่ ตรวจ `parentSlot` แฮชแม่ ความสูงต่อเนื่อง และ `parentTime < kub.timestamp <= blockTime` เวลา Solana เป็นค่าประมาณระดับวินาที อาจมีหลายบล็อกในวินาทีเดียวกัน วันที่มีหลักฐานบันทึกไว้ใช้หมายเลข slot ที่ทราบล่วงหน้าแล้วตรวจซ้ำกับ RPC โดยตรง
4. ประกอบข้อความบรรทัดเดียวด้านล่างโดยแทนค่าตามชื่อฟิลด์ ตัวเลขฐานสิบ แฮช KUB ตัวพิมพ์เล็กพร้อม `0x` แฮช Solana ใช้ Base58 ตามต้นฉบับ คำนวณ SHA-256 จาก UTF-8 แล้วอ่านสี่ไบต์แรกแบบ unsigned big-endian เป็น seed

```text
POSTWING/SOL-POST/1|96|kub.number|kub.timestamp|kub.hash|genesisHash|slot|blockhash|blockTime|parentSlot|previousBlockhash|parentTime
```

`source=rpc` หมายถึงอ่านผ่านโหนดสำเร็จและอาจใช้ผลร่วมกันในโปรเซส ถ้าทั้งสองโหนดใช้ไม่ได้หรือข้อมูลขัดกับคู่ที่เก็บไว้ ระบบใช้ `source=archive` เฉพาะเมื่อเลขบล็อก เวลา และแฮช KUB ตรงกับวันที่ 15 ธ.ค. ครบถ้วน แล้วลองอ่านใหม่หลัง 30 วินาที วันอื่นจะได้ `sol-unavailable` เมื่อยืนยันไม่ได้ [โหนดสาธารณะ](https://solana.com/developers/docs/references/clusters) จำกัดอัตราการเรียกและอาจไม่มีข้อมูลเก่า หากรองรับผู้เล่นจำนวนมากควรใช้บริการ RPC ที่รองรับปริมาณงานและระยะเก็บข้อมูลของเกม

## ลายเซ็นพยาน

เจ้าของกระเป๋าเลือกลงชื่อรับรองเที่ยวบินผ่าน `signMessage` ได้ [ข้อความ](../public/js/express-core.js) ผูกโดเมน ที่อยู่พยาน และ digest ของใบรับรองเที่ยวบิน [เซิร์ฟเวอร์](../server/express.js) อ่านใบรับรองต้นทางที่ตรวจลายเซ็นแล้ว และสร้างข้อความตรงกันเพื่อตรวจด้วย `verifySolMessage` แบบ Ed25519 ใช้คีย์สาธารณะ Base58 ขนาด 32 ไบต์และลายเซ็น 64 ไบต์ ดู [เวกเตอร์ทดสอบ RFC 8032 ข้อ 7.1](https://www.rfc-editor.org/rfc/rfc8032.html#section-7.1)

ที่อยู่และลายเซ็นพยานจะอยู่ในใบรับรองที่แชร์ได้ ลายเซ็นยืนยันเพียงว่ากระเป๋ารับรองข้อความนั้น ใช้แทนการยืนยันตัวผู้เล่นหรือสิทธิ์ใช้เงินไม่ได้ ส่วน `validSolPost` ตรวจความสอดคล้องของข้อมูลเท่านั้น ฝั่งเซิร์ฟเวอร์ต้องอ่านข้อมูลเองหรือใช้ใบรับรองที่ตรวจลายเซ็นแล้วเสมอ
