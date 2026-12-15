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
export const openLab=()=>button('go:lab',t('ทดลองสัญญา KUB','KUB simulation'),'sea full','kub')

let latest=null
const usable=s=>s?.simulated===true&&s.broadcast===false&&s.contractInstalled===false&&s.chainId===25925&&s.method==='eth_simulateV1'&&
 s.before?.targetCode==='0x'&&s.after?.targetCode==='0x'&&s.calls===s.checks?.length&&s.checks.every(x=>x.status==='ok'||x.status==='reverted')&&
 s.reverted===s.checks.filter(c=>c.status==='reverted').length&&s.couriers?.Moss?.ownerMatches&&s.couriers?.Goldwing?.ownerMatches
function readout(source,s){
 const time=new Date(s.observedAt).toLocaleString(S.prefs.lang==='th'?'th-TH':'en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'})
 const state=source==='rpc'?t('จำลองกับโหนดสำเร็จ','RPC simulation complete'):source==='shared'?t('ผลล่าสุดจากเซิร์ฟเวอร์','Recent server run'):t('ผลจำลองที่บันทึกไว้','Saved simulation')
 const label=(glyph,main,body)=>html`<div class="lab-stat">${icon(glyph)}<div><b>${main}</b><p>${body}</p></div></div>`
 const reject=s.checks.filter(c=>c.status==='reverted')
 const failures=reject.map(c=>html`<div class="lab-case"><b>${esc(c.id)}</b><span>${esc(c.error)}</span></div>`).join('')
 return html`<div class="lab-heading">${icon('check')} ${state}</div>
  <p class="muted small">${esc(time)} · GMT+7 · <a href="${blockURL(s.parentBlock)}" target="_blank" rel="noopener noreferrer">#${s.parentBlock} ↗</a></p>
  ${label('stamp',t('มินต์จำลองสำเร็จ ','Simulated mints · ')+s.supply+t(' ตัว',''),t('ทองเอกจังกับมอสร่างพิเศษตรงผู้รับ','The forged dragon and evolved Moss match their owners.'))}
  ${label('helper',t('จำลองใบยืมมอส ','Simulated Moss loans · ')+s.couriers.Moss.uses+t(' ใบ',''),t('ผู้ฝึกมอสได้เครดิตจำลอง ','Simulated credit for the trainer · ')+s.couriers.Moss.credits+t(' หน่วย',''))}
  ${label('swords',t('เรตติ้งจำลอง ','Simulated rating · ')+fmt(s.pvp.score),t('ผลอารีนาตรงกับใบที่ลงนาม','The recorded result matches the signed receipt.'))}
  <details class="lab-inspect"><summary>${t('ปฏิเสธข้อมูลผิด ','Rejected cases · ')+s.reverted+t(' กรณี','')}</summary>
    <p>${t('ทั้งการแก้คะแนน ใช้ลายเซ็นซ้ำ และนำไปใช้ผิดสัญญา','Includes changed scores, reused signatures and the wrong contract.')}</p>
    ${failures}
  </details>
  <p class="small muted">eth_simulateV1 · ${s.calls} ${t('ขั้นตอน','steps')}</p>`
}
export function registerLab({shell,stamp}){
 view('lab',()=>{
   const title=t('ทดลองสัญญา KUB','KUB simulation')
   const token={}
   const link=(id,name,glyph)=>button('go:proof:'+featured[id],name,'trim frost',glyph)
   shell(title,html`<section class="panel nt-folder lab-card"><div class="nt-folder-in">
    <h2>${t('ถ้าเพื่อนยืมมอส ใครได้เครดิต?','Who earns credit for lending Moss?')}</h2>
    <p class="lab-disclaimer">${t('จำลองบน KUB Testnet เท่านั้น ไม่มีธุรกรรม ไม่มี NFT จริง','KUB Testnet simulation only. No transaction or real NFT.')}</p>
    <button class="btn gold full" id="trial-now" data-do="trial-live">${icon('kub')}${t('จำลองซ้ำกับ KUB','Run on KUB Testnet')}</button>
    <div id="trial-report" class="stack" role="status" aria-live="polite">${t('กำลังอ่านผลจำลอง…','Loading the simulation…')}</div>
   </div></section>
   <aside class="nt-side">
    <section class="panel nt-tools lab-evidence">
    <h2>${icon('stamp')}${t('ใบรับรองจากการเล่นจริง','Signed game receipts')}</h2>
    <div class="lab-pair" id="lab-couriers"></div>
    <p>${t('ผู้เล่นคนหนึ่งฝึกมอส อีกคนยืมไปชนะด่าน 1–2 ลองเปิดใบยืมหรือดูรีเพลย์อารีนา','Two players trained and borrowed Moss for 1–2. Inspect their receipts and replay the arena match.')}</p>
    <div class="nt-actions">${link('Borrow',t('ใบยืมมอส','Moss loan'),'helper')}${link('PvP',t('ผลอารีนา','PvP result'),'swords')}</div>
    ${button('go:proof:sample',t('ดูรีเพลย์และตรวจผล','Replay and verify'),'gold','play')}
    <p class="muted small">${t('ใช้สัญญาจริงกับข้อมูลตัวอย่างในบล็อกชั่วคราว อาจใช้ผลล่าสุดร่วมกันในช่วง 90 วินาที','The contract runs against fixed examples in a temporary block. Recent results are shared for 90 seconds.')}</p>
    </section>
    <section class="panel nt-tools lab-evidence">
    <h2>${icon('helper')}${t('จากตรังถึงมือเพื่อน','A relay from Trang')}</h2>
    <p>${t('คนแรกสร้างนกเงือกพยาบาลด้วย AI อีกคนรับคำชวนผ่าน QR แล้วยืมไปส่งครบ 3 ฉบับ ลองตรวจลายเซ็นทั้งสองใบ','One player made a hornbill medic with AI. Another used their invitation and delivered 3 letters with her. Verify both signatures.')}</p>
    <div class="nt-actions">${link('Trang',t('นกเงือกตรัง','Hornbill'),'stamp')}${link('Relay',t('ใบยืม 1–1','Loan 1–1'),'play')}</div>
    </section>
    <section class="panel nt-tools lab-evidence">
    <h2>${icon('swords')}${t('จากประโยคเดียวสู่ชัยชนะ 5–0','One sentence to a 5–0 win')}</h2>
    <p>${t('ครามน้อยคือหน่วยพยาบาลที่สร้างด้วย AI จากคำบรรยายภาษาไทย ในแมตช์ทดสอบ เธอนำทีมเลเวล 1 ส่งครบห้าฉบับ ลองใช้ทีมเดียวกันทำลายเวลา 51.90 วินาที','A Thai prompt created Indigo Dew, a medic. Her level 1 team delivered all five letters in this test match. Try to beat 51.90 seconds with the same squad.')}</p>
    <div class="nt-actions">${link('Dew',t('ครามน้อย','Indigo Dew'),'stamp')}${link('Sprint',t('ดูผล 5–0','5–0 replay'),'swords')}</div>
    </section>
    ${button('go:daily',t('เล่นโจทย์จากบล็อกวันนี้','Play the KUB daily'),'frost','compass')}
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
   fill().catch(()=>{if(report.isConnected&&!report.dataset.run)report.textContent=t('เชื่อมต่อเพื่อดูผลครั้งแรก','Connect to load the first report.')})
 })
}
on('trial-live',async()=>{
 const report=$('trial-report')
 if(!report||report.dataset.run==='busy')return
 report.dataset.run='busy'
 report.innerHTML=html`<p class="mid"><i class="spinner"></i>${t('กำลังตรวจสัญญาจากใบรับรองทั้งสี่…','Checking four signed receipts…')}</p>`
 let data
 try{data=await request({op:'trial'},15700)}catch{}
 if(!usable(data?.summary)){
   const saved=latest||await stored('trial').catch(()=>null)
   data={summary:saved,source:'archive'}
 }
 if(!report.isConnected)return
 report.dataset.run=data.source
 if(!usable(data.summary)){
   report.textContent=t('ยังอ่านผลไม่ได้ เชื่อมต่อแล้วลองอีกครั้ง','Could not retrieve results. Reconnect and try again.')
   return
 }
 if(data.source!=='archive')latest=data.summary
 else toast(t('ใช้ผลที่บันทึกไว้ ไม่มีการส่งธุรกรรม','Showing a saved run. No transaction sent.'))
 report.innerHTML=readout(data.source,data.summary)
 if(data.source!=='archive')sound.fx('post')
})

