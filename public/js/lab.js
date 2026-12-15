// Read-only KUB demonstration. No wallet, keys or network transactions.
import { $,S,t,tr,html,esc,fmt,button,icon,on,view,afterPaint,sound,toast } from './ui.js'
import { request } from './net.js'
import { blockURL } from './wallet.js'

export const featured={
 Goldwing:'083df1db1cf1f8efa17dfa52999872a7',Moss:'08ebf6d17fa30ec68af3fcb8eaba5714',
 Dew:'e363b9d906379ada9dfe1d7ceac74502',Sprint:'282c45426e51ef2d6c84ccb5cf2b0a7f',
 Trang:'1c98720567d0a1c1b4db61d353108548',Relay:'430639dbed0e4bd73ba4e27acdfcb529',
 Borrow:'404030bb34731a5ec7896b02f902998b',PvP:'6b248ae3e3db47a8e92570862d164b0f'
}
const stored=async file=>{
 const r=await fetch('/data/'+file+'.json',{signal:AbortSignal.timeout(4800)})
 if(!r.ok)throw Error('offline')
 return r.json()
}
export const isExhibit=pid=>Object.values(featured).includes(pid)||pid==='sample'
export async function archive(pid){
 if(pid===featured.PvP||pid==='sample')return stored('sample')
 const k=Object.keys(featured).find(k=>featured[k]===pid)
 if(k)return (await stored(['Trang','Relay','Dew','Sprint'].includes(k)?'trang':'exhibits'))[k]
}
export const openLab=()=>button('go:lab',t('จำลองบน KUB Testnet','KUB Testnet demo'),'sea full','kub')

let latest=null
const usable=s=>s?.simulated===true&&s.broadcast===false&&s.contractInstalled===false&&s.chainId===25925&&s.method==='eth_simulateV1'&&
 s.before?.targetCode==='0x'&&s.after?.targetCode==='0x'&&s.calls===s.checks?.length&&s.checks.every(x=>x.status==='ok'||x.status==='reverted')&&
 s.reverted===s.checks.filter(c=>c.status==='reverted').length&&s.couriers?.Moss?.ownerMatches&&s.couriers?.Goldwing?.ownerMatches
function readout(source,s){
 const time=new Date(s.observedAt).toLocaleString(S.prefs.lang==='th'?'th-TH':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'})
 const state=source==='rpc'?t('จำลองบน KUB Testnet สำเร็จ','KUB Testnet simulation complete'):source==='shared'?t('ผลจำลองล่าสุดจากเซิร์ฟเวอร์','Latest simulation'):t('ผลจำลองที่บันทึกไว้','Saved simulation')
 const label=(glyph,main,body)=>html`<div class="lab-stat">${icon(glyph)}<div><b>${main}</b><p>${body}</p></div></div>`
 const reject=s.checks.filter(c=>c.status==='reverted')
 const failures=reject.map(c=>html`<div class="lab-case"><b>${esc(c.id)}</b><span>${esc(c.error)}</span></div>`).join('')
 return html`<div class="lab-heading">${icon('check')} ${state}</div>
  <p class="muted small">${esc(time)} GMT+7 <a href="${blockURL(s.parentBlock)}" target="_blank" rel="noopener noreferrer">#${s.parentBlock} ↗</a></p>
  ${label('stamp',t('จำลองการสร้าง NFT ','')+s.supply+t(' ตัว',' simulated NFTs'),t('เจ้าของทองเอกจังและมอสร่างพิเศษตรงกับที่ระบุไว้','Both the dragon and evolved Moss have the expected owners.'))}
  ${label('helper',t('จำลองการยืมมอส ','Friends borrowed Moss ')+s.couriers.Moss.uses+t(' ครั้ง',s.couriers.Moss.uses===1?' time':' times'),t('ผู้ฝึกมอสจะได้ ','Moss’s trainer would earn ')+s.couriers.Moss.credits+t(' เครดิต',s.couriers.Moss.credits===1?' credit.':' credits.'))}
  ${label('swords',t('คะแนนจัดอันดับจำลอง ','Simulated Arena rating ')+fmt(s.pvp.score),t('ผลแข่งตรงกับใบรับรองที่เซ็นไว้','The match result agrees with the signed record.'))}
  <details class="lab-inspect"><summary>${t('ระบบปฏิเสธข้อมูลที่ไม่ถูกต้อง ','')+s.reverted+t(' กรณี',' invalid entries blocked')}</summary>
    <p>${t('เช่น แก้คะแนน ใช้ลายเซ็นซ้ำ หรือส่งข้อมูลไปผิดสัญญา','The contract rejects altered scores, reused signatures and records for other contracts.')}</p>
    ${failures}
  </details>
  <p class="small muted">eth_simulateV1 ${s.calls} ${t('ขั้นตอน','steps')}</p>`
}
export function registerLab({shell,stamp}){
 view('lab',()=>{
   const title=t('จำลองบน KUB Testnet','KUB Testnet demo')
   const token={}
   const link=(id,name,glyph)=>button('go:proof:'+featured[id],name,'trim frost',glyph)
   shell(title,html`<section class="panel nt-folder lab-card"><div class="nt-folder-in">
    <h2>${t('ถ้าเพื่อนยืมมอส ใครได้เครดิต?','Who gets credit when a friend borrows Moss?')}</h2>
    <p class="lab-disclaimer">${t('ระบบจำลองบน KUB Testnet เท่านั้น ไม่มีการส่งธุรกรรมหรือสร้าง NFT จริง','This KUB Testnet demo sends no transactions and creates no real NFTs.')}</p>
    <button class="btn gold full" id="trial-now" data-do="trial-live">${icon('kub')}${t('ทดสอบอีกครั้ง','Run simulation again')}</button>
    <div id="trial-report" class="stack" role="status" aria-live="polite">${t('กำลังโหลดผลจำลอง…','Loading the simulation…')}</div>
   </div></section>
   <aside class="nt-side">
    <section class="panel nt-tools lab-evidence">
    <h2>${icon('stamp')}${t('ใบรับรองจากการเล่นจริง','Signed game records')}</h2>
    <div class="lab-pair" id="lab-couriers"></div>
    <p>${t('มอสช่วยเพื่อนผ่านด่าน 1–2 ลองดูประวัติการยืมหรือดูรีเพลย์การแข่ง','Moss helped a friend beat stage 1–2. See who borrowed Moss or replay an Arena match.')}</p>
    <div class="nt-actions">${link('Borrow',t('การยืมมอส','Borrowing record'),'helper')}${link('PvP',t('ผลแข่ง','Arena result'),'swords')}</div>
    ${button('go:proof:sample',t('ดูรีเพลย์และตรวจผล','Replay and verify'),'gold','play')}
    <p class="muted small">${t('ระบบใช้ข้อมูลตัวอย่างทดสอบสัญญา โดยอาจแสดงผลเดิมได้นานถึง 90 วินาที','This demo tests the contract with sample data. You may see the same results for 90 seconds.')}</p>
    </section>
    <section class="panel nt-tools lab-evidence">
    <h2>${icon('helper')}${t('ให้เพื่อนยืมนกเงือกจากตรัง','Borrowing a hornbill from Trang')}</h2>
    <p>${t('ผู้เล่นคนหนึ่งใช้ AI สร้างนกเงือกที่รักษาทีมได้ เพื่อนสแกน QR แล้วยืมนกเงือกไปส่งจดหมายครบ 3 ฉบับ','A player used AI to create a hornbill medic. A friend scanned the QR code and borrowed her to deliver 3 letters.')}</p>
    <div class="nt-actions">${link('Trang',t('นกเงือกตรัง','Hornbill'),'stamp')}${link('Relay',t('ยืมในด่าน 1–1','Stage 1–1 record'),'play')}</div>
    </section>
    <section class="panel nt-tools lab-evidence">
    <h2>${icon('swords')}${t('ชนะ 5–0 ด้วยทีมเลเวล 1','A level 1 team wins 5–0')}</h2>
    <p>${t('ครามน้อยเป็นตัวละครสายรักษาที่ผู้เล่นสร้างด้วย AI ลองใช้ทีมของเธอส่งจดหมาย 5 ฉบับให้เร็วกว่า 51.90 วินาที','A player used AI to create Indigo Dew, a medic. Can you deliver 5 letters with her team in under 51.90 seconds?')}</p>
    <div class="nt-actions">${link('Dew',t('ครามน้อย','Indigo Dew'),'stamp')}${link('Sprint',t('ดูผล 5–0','5–0 replay'),'swords')}</div>
    </section>
    ${button('go:daily',t('เล่นด่าน KUB วันนี้','Play today’s KUB stage'),'frost','compass')}
   </aside>`,token,true)
   const report=$('trial-report'),pair=$('lab-couriers')
   stored('exhibits').then(records=>{
     if(!pair.isConnected)return
     pair.innerHTML=['Goldwing','Moss'].map(k=>{
       const u={...records[k].spec.unit,evolved:k==='Moss'}
       return html`<button class="lab-face" data-do="go:proof:${featured[k]}">${stamp(u,'lab'+k)}<b>${esc(tr(u.name))}</b></button>`
     }).join('')
     afterPaint(pair)
   }).catch(()=>{if(pair.isConnected)pair.innerHTML=link('Moss',t('มอส','Moss'),'stamp')})
   const fill=async()=>{
     const summary=latest||await stored('trial')
     if(report.isConnected&&!report.dataset.run&&usable(summary))report.innerHTML=readout(latest?'shared':'archive',summary)
   }
   fill().catch(()=>{if(report.isConnected&&!report.dataset.run)report.textContent=t('เชื่อมต่ออินเทอร์เน็ตเพื่อดูผลจำลอง','Go online to see the results.')})
 })
}
on('trial-live',async()=>{
 const report=$('trial-report')
 if(!report||report.dataset.run==='busy')return
 report.dataset.run='busy'
 report.innerHTML=html`<p class="mid"><i class="spinner"></i>${t('กำลังทดสอบสัญญาด้วยใบรับรอง 4 ใบ…','Testing 4 signed records…')}</p>`
 let data
 try{data=await request({op:'trial'},15700)}catch{}
 if(!usable(data?.summary)){
   const saved=latest||await stored('trial').catch(()=>null)
   data={summary:saved,source:'archive'}
 }
 if(!report.isConnected)return
 report.dataset.run=data.source
 if(!usable(data.summary)){
   report.textContent=t('โหลดผลไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง','Couldn’t load results. Check your connection and try again.')
   return
 }
 if(data.source!=='archive')latest=data.summary
 else toast(t('แสดงผลจำลองที่บันทึกไว้ ไม่มีการส่งธุรกรรม','Showing a saved simulation. No transaction sent.'))
 report.innerHTML=readout(data.source,data.summary)
 if(data.source!=='archive')sound.fx('post')
})

