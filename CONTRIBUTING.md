# เริ่มทำ POSTWING กับเพื่อนหรือเอเจนต์

## เริ่มเล่นในเครื่อง

โคลนซอร์สสาธารณะเพื่อทดลอง ใช้ Git, Node.js 24 และ Chrome สำหรับตรวจภาพ ถ้าใช้ GitHub CLI ให้เช็ก `gh auth status` ก่อนโคลน

```sh
git clone https://github.com/palmzamak2547/postwing-express.git
cd postwing-express
npm ci --ignore-scripts
npm run dev
```

| ลิงก์ในเครื่อง | ใช้ลองอะไร |
|---|---|
| [เล่นปกติ](http://127.0.0.1:4111/) | เริ่มจากศูนย์ ส่งมอส ปิ๊ป แล้วกางโล่ตอนเขียว |
| [ทีมเต็ม](http://127.0.0.1:4111/?judge=1) | ข้ามการเก็บเลเวล ลองเกาะสุดท้ายและตัวละครที่เปลี่ยนร่าง |
| [ขึ้นเวที](http://127.0.0.1:4111/?stage=1&lang=th) | ลองสร้างเพื่อน บอส เปรียบเทียบการซ้อม และ QR |
| [ตัวอย่างเกม](http://127.0.0.1:4111/watch.html) | ทดสอบภาพ เสียง และเลื่อนเวลาในวิดีโอ |

`npm run dev` เปิดเฉพาะ loopback ใช้ API เกมจริงกับที่เก็บข้อมูลทดสอบใน `.postwing/dev-4111.json` เปิดซ้ำที่พอร์ตเดิมเซฟยังอยู่ ใช้หน้าต่างไม่ระบุตัวตนเป็นผู้เล่นคนที่สอง เพิ่มเพื่อนและบันทึกทีมป้องกันทั้งสองฝั่งก่อนท้าแข่ง ถ้าต้องการเริ่มใหม่โดยเก็บเซฟเดิมไว้ ให้เปลี่ยนพอร์ต เช่น PowerShell ใช้ `$env:PORT=4112` ก่อนเริ่ม แล้วใช้ URL ที่เทอร์มินัลพิมพ์ออกมา หยุดด้วย Ctrl+C

โหมดนี้ตัดค่าลับบริการจากโปรเซส ใช้คลังคำและเสียงที่มีอยู่ คะแนนและผลแข่งอยู่ในเครื่อง ไม่ออกใบเซ็นใหม่ ไม่ส่งธุรกรรม ตัวอย่าง KUB บางหน้าสามารถอ่านข้อมูลสาธารณะหรือใช้หลักฐานที่บันทึกไว้ได้ การทดสอบ PWA และออฟไลน์เต็มรูปแบบต้องเปิดผ่าน HTTPS

## แบ่งงานสามคน

ให้เลือกงานที่ยังไม่มีเจ้าของ แล้วระบุไฟล์หลักใน Issue ก่อนเริ่ม ตัวอย่างกลุ่มงานที่ทำพร้อมกันได้

| งาน | เริ่มอ่านที่ไหน | วิธีตรวจเฉพาะจุด |
|---|---|---|
| ต่อสู้และด่าน | `public/js/battle.js`, `public/js/battle/`, `public/js/stages.js` และ `public/js/events.js` | `node --test tests/battle.mjs tests/rethink.mjs` แล้วลองแพ้ ชนะ และดูซ้ำ |
| ตัวละคร งานภาพและภาษา | `public/js/forge.js`, `public/js/portrait.js`, `public/js/harbor.js` และ `public/harbor.css` | `node --test tests/atelier.mjs tests/training.mjs` แล้วดูหน้าจอไทยและอังกฤษ |
| เซฟ ผู้เล่นหลายคน และ KUB | `api/post.js`, `server/`, `db/` และ `chain/` | `node --test tests/local.test.mjs` และ `npm run test:chain` |

หนึ่งงานต่อสาขา ถ้าเปิดคนละเอเจนต์ในเครื่องเดียวกันให้แยก working tree หรือทำทีละงาน หลีกเลี่ยงการแก้ไฟล์เดียวกันพร้อมกัน โดยเฉพาะไฟล์ล็อก รายการสื่อ และ AGENTS.md

```sh
git switch main
git pull --ff-only
git switch -c codex/forge-preview
```

ตัวอย่างส่งงานด้านโรงพิมพ์ เปลี่ยนชื่อสาขากับชื่อไฟล์ให้ตรงงานจริง

```sh
npm run check
npm run test:browser
git status --short
git add public/js/forge.js tests/training.mjs
git diff --cached
git commit -m "Keep requested coat color when a food name contains a color"
git push -u origin HEAD
gh pr create --draft --fill
```

เปิด PR ผ่านหน้าเว็บได้เช่นกัน ให้เพื่อนอ่าน diff และลองทางที่เปลี่ยนก่อนรวมเข้า main ถ้าเช็กไม่ผ่าน เปิด [Actions](https://github.com/palmzamak2547/postwing-express/actions) หรือรันคำสั่งเดียวกันในเครื่อง การรวมโค้ดใน repo นี้ไม่มีขั้นตอนปล่อยเกมขึ้นเว็บอัตโนมัติ

## สั่งเอเจนต์

เปิด Codex ที่ราก repo หรือใช้ Claude Code ซึ่งอ่าน `CLAUDE.md` แล้วส่งข้อความลักษณะนี้

> อ่าน AGENTS.md กับ CONTRIBUTING.md ตรวจ git status แล้วใช้สาขาใหม่ของงานนี้ ปรับการสร้างตัวละครให้เข้าใจ [ตัวอย่างประโยค] โดยยังรักษา [พฤติกรรมเดิม] เพิ่ม regression test ลองในเกมภาษาไทยและอังกฤษ รัน npm run check กับ npm run test:browser สรุปไฟล์ที่แก้ หลักฐานและข้อจำกัด แล้วเปิด draft PR ถ้ามีสิทธิ์ อย่าปล่อย production หรือใช้คีย์จริง

ถ้าส่งต่อเอเจนต์อื่น ให้ระบุสาขา commit ล่าสุด ไฟล์ที่รับผิดชอบ อาการที่ทำซ้ำได้ สิ่งที่ตรวจแล้ว และขั้นต่อไปใน PR แทนการคัดลอกแชตทั้งหมด ถ้าเอเจนต์บนคลาวด์มองไม่เห็น repo ให้เจ้าของบัญชีนั้นตรวจว่าเชื่อม GitHub ถูกบัญชีและเปิดสิทธิ์สำหรับ repo นี้แล้ว

## คำสั่งตรวจ

- `npm test` ตรวจเกมและ API ในเครื่อง ไม่ต้องเปิดเซิร์ฟเวอร์เอง
- `npm run build` ตรวจแฮชสื่อ สร้าง `public/sw.js` ใหม่ ไฟล์นี้ไม่เข้า Git
- `npm run test:chain` รัน Anvil ในเครื่องผ่านแพ็กเกจที่ล็อกเวอร์ชันไว้ หากแพลตฟอร์มไม่รองรับให้ตั้ง `ANVIL_BIN` เป็นพาธของ Anvil
- `npm run check` รันสามขั้นข้างต้น
- `npm run test:browser` เปิด Chrome จำลองมือถือ ตรวจบทเรียน เซฟ สร้างตัวละคร และแยกบัญชีกรรมการ ถ้าไม่มี Chrome ใช้ `npx playwright install chromium` และตั้ง `PW_BROWSER=chromium` ใน shell
- `npm run bundle` สร้างชุดส่งขึ้นเว็บที่ `.postwing/build.json` โดยยังไม่อัปโหลด ใช้ตรวจการรวมโมดูลเมื่อแก้ client หรือ API
- `node scripts/motion/check.mjs --touch` ทดสอบภาพเคลื่อนไหวเมื่อแก้จังหวะหรือสนาม อ่าน [ชุดบอต](scripts/bots/README.md) เมื่อปรับความยาก

## การใช้บริการจริง

เฉพาะเมื่อจำเป็นต้องทดสอบกับบริการ ให้คัดลอก `.env.example` เป็น `.env.local` ใส่ค่าของโครงการพัฒนาที่แยกไว้ตาม [README](README.md) แล้วรัน `npm run dev:services` ห้ามใช้ฐานข้อมูลจริงเพื่อทดสอบ เก็บ `PW_NO_MODEL=1` จนกว่าจะต้องการทดสอบโมเดลและมีงบที่อนุมัติแล้ว การใช้ R2 ต้องมีสิทธิ์เขียนชั่วคราว อย่าเรียก `scripts/publish.mjs` ตอนทดลอง UI

สิทธิ์ Write ใน GitHub ใช้แก้โค้ด ส่งสาขา และตรวจ PR ได้ สิทธิ์ Vercel, Supabase, Cloudflare, ElevenLabs, DeepSeek และกระเป๋า KUB แยกจาก GitHub งานเผยแพร่ต้องประสานเจ้าของบริการ ใช้ [คู่มือ KUB](chain/KUB-RUNBOOK.md) สำหรับสถานะและขั้นตอนที่ต้องตรวจ อย่าใส่ไฟล์เซฟ คุกกี้ กุญแจ หรือข้อความจริงของผู้เล่นในประวัติ Git หรือในคำสั่งให้เอเจนต์
