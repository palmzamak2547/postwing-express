// KUB post office. This module only registers views. Connecting a provider,
// making keys, signing and checking an RPC all require an explicit action.
import {
  $, S, avatar, button, dialog, esc, fmt, go, html, icon, idOf, sound,
  on, popup, present, round, t, toast, tr, view, handlers,
} from './ui.js'
import { registerLab, openLab, archive, isExhibit, featured } from './lab.js'
import { request, transact } from './net.js'
import { ROSTER, fromBook } from './roster.js'
import {seedNote} from './seed-note.js'
import { traceDay } from './director.js'
import { ROLES } from './battle/catalog.js'
import {
  hasWallet, connectWallet, createGuest, downloadGuest, recoverGuest, recipientAddress,
  isRecipient, verifyPayload, verifyReceipt, readPortableReceipt, verifyOnKUB, readRecord, downloadVoucher, blockURL, transactionURL,
} from './wallet.js'

const validID = id => typeof id === 'string' && /^[0-9a-f]{32}$/.test(id)
const validUnitID = id => Number.isInteger(id) ? !!ROSTER[id] : /^f[a-z0-9]{4,18}$/.test(id)
const short = str => str.slice(0, 7) + '…' + str.slice(-5)
const demo = () => !!(S.judge || S.p?.demo)
const offline = () => S.offline || !navigator.onLine
const canRelay = () => !!(S.status?.ready && S.status.canRelay && S.status.contract)
const fresh = () => new Date(Date.now() + 25200000).toISOString().slice(0, 10)
const block = () => S.status?.anchor || S.anchor
const blank = 'target="_blank" rel="noopener noreferrer"'
const external = (url, text) => url ? html`<a href="${esc(url)}" ${blank}>${esc(text)} ↗</a>` : ''
function mono(value) {
  // Keep hex groups readable on narrow screens without adding characters
  // when the user copies a full address or digest.
  let text = esc(value)
  if (/^0x[a-fA-F0-9]{40,}$/.test(text)) {
    const size = text.length === 42 ? 20 : 32
    text = '0x' + text.slice(2).match(new RegExp('.{1,'+size+'}','g')).join('<wbr>')
  }
  return html`<code class="nt-code selectable" dir="ltr">${text}</code>`
}
const label = evolved => evolved ? t('ร่างพิเศษ','Evolved') : t('ตัวละครที่สร้างเอง','Custom courier')
const receiptName = kind => kind === 'mint' ? t('ใบรับรองตัวละคร','Courier certificate')
  : kind === 'result' ? t('ผลประลอง','Match record') : t('เครดิตผู้สร้าง','Creator credit')
const actions = new WeakMap()
const sheet = () => actions.get($('nt-body'))
const step = () => actions.get($('nt-step'))
const pending = new Set()

function shell(name, body, data, proof = false) {
  present('nt-screen', html`
    <header class="nt-top">
      ${button('go:home',`<span class="sr">${t('หน้าหลัก','Home')}</span>`,'nt-home','home','data-back')}
      <h1>${name}</h1>
      ${proof ? round('go:notary',t('ประวัติ KUB','KUB records'),'stamp','gold') :
        html`<span class="nt-network">${icon('kub')}<span>KUB<br>Testnet</span></span>`}
    </header>
    <div id="nt-body" class="scroll"><div class="nt-layout">${body}</div></div>`)
  actions.set($('nt-body'), data)
}

function stageMatchControls(){
 const bar=document.querySelector('.nt-screen .nt-top'),group=bar?.parentElement.querySelector('[data-do="nt-repeat-match"]')?.parentElement
 const live=bar?.parentElement.querySelector('[data-do="nt-live"]')
 if(!bar||!group||!live)return
 // Keep the real receipt controls in view, even when either card scrolls.
 const repeat=group.querySelector('[data-do="nt-repeat-match"]')
 const replay=group.firstElementChild
 group.className='nt-stage-controls'
 group.setAttribute('role','group')
 group.setAttribute('aria-label',t('ตรวจผลประลอง','Verify match result'))
 repeat.classList.add('sea')
 group.replaceChildren(repeat,live,replay)
 const heading=bar.querySelector('h1')
 heading.classList.add('sr')
 bar.classList.add('nt-stage-top')
 heading.after(group)
}
function mark(glyph, cls = '') {
  return html`<span class="nt-mark ${cls}" aria-hidden="true">${icon(glyph)}</span>`
}

// A past receipt may predate a later evolution in this player's roster.
// Separate lookups preserve the appearance that was actually certified.
function portraitUnit(unit,slot) {
  if (typeof unit.id !== 'string') return unit
  const id = slot ? 'nt-face-'+slot : unit.id
  S.faces?.set(id,unit)
  return slot ? {...unit,id} : unit
}
function stamp(unit,slot) {
  return html`<div class="nt-stamp">
    ${avatar(portraitUnit(unit,slot),'nt-face',false)}
    <span class="nt-postmark" aria-hidden="true">${icon('send')}</span>
  </div>`
}

registerLab({shell,stamp})

function dayCard() {
  const a = block(), url = blockURL(a?.number), today = a?.day === fresh()
  return html`<section class="panel nt-day">
    <div class="nt-day-line">
      ${mark('kub','nt-kub')}
      <div class="grow">
        <div class="nt-over">${t('ด่านประจำวัน','KUB challenge')}</div>
        <h2>${url ? external(url,'#'+a.number) : t('กำลังรอข้อมูลวันนี้','Waiting for a block')}</h2>
      </div>
      ${round('nt-block',t('ดูที่มาของด่าน','How it works'),'info','frost')}
    </div>
    <p>${url && today ? t('เกมใช้ข้อมูลจาก KUB เลือกด่านเดียวกันให้ทุกคน','Bangkok’s first block sets today’s route for everyone.')
      : url ? t('บล็อกที่บันทึกไว้','Last saved block') + ' ' + esc(a.day)
      : t('ระหว่างนี้ลองเล่นด่านฝึกได้','You can still fly a practice route.')}</p>
    ${button('go:daily',t('เล่นด่านประจำวัน','Fly the daily route'),'frost','compass')}
  </section>`
}

on('nt-block', () => {
  const a = block(), url = blockURL(a?.number)
  dialog('KUB Testnet (25925)', html`
    <p>${t('เกมใช้รหัส 8 หลักแรกของบล็อกแรกหลังเที่ยงคืนตามเวลาไทย เพื่อเลือกด่านวันนี้','The first block after midnight in Bangkok sets the route seed using the first eight hex digits of its hash.')}</p>
    ${url ? html`<div class="nt-details">
      <b>${esc(a.day)} ${external(url,'#'+a.number)}</b>
      ${mono(a.hash)}
      <b>${t('เลขตั้งต้น','Block seed')} ${esc(a.seed)}</b>
      <p>${t('เกมนำเลขนี้มาคำนวณร่วมกับรหัส 917 ได้หมายเลขด่าน','Daily code 917 mixes this value into wave seed')} <b>${traceDay(a)?.seed}</b></p>
      <div class="seed-trace">${seedNote(traceDay(a))}</div>
    </div>` : ''}
    ${button('go:daily',t('เล่นด่านวันนี้','Play daily challenge'),'gold','compass')}`, 'nt-modal')
})

function tools() {
  return html`<section class="panel nt-tools">
    <h2>${icon('shield')}${t('ตรวจใบรับรอง','Check a receipt')}</h2>
    <p>${t('ตรวจลายเซ็นบนเครื่องได้ แม้ไม่มีเน็ต','Check signatures on this device, even offline.')}</p>
    <div class="nt-actions">
      ${button('nt-import',t('เปิดไฟล์','Open file'),'','note')}
      ${button('nt-sample',t('ตัวอย่างผลประลอง','PvP sample'),'navy','stamp')}
    </div>
    ${!demo()?openLab():''}
    ${demo() ? button('nt-wallet',t('ลองสร้างกระเป๋าทดสอบ','Try a test wallet'),'','lock') : ''}
  </section>`
}

function eligible(p) {
  if (!p) return []
  // Keep the most recent forges and active squad near the top.
  const ids = [...Object.keys(p.forged || {}).reverse(), ...p.team, ...Object.keys(p.units).map(idOf)]
  return [...new Set(ids)].filter(id => validUnitID(id) && Object.hasOwn(p.units,id) &&
    (Object.hasOwn(p.forged,id) || p.units[id].evolved))
}

function tabs(data) {
  return html`<div class="nt-tabs">
    ${[['crew','team',t('ตัวละคร','Couriers'),data.ids.length],['log','stamp',t('ใบรับรอง','Receipts'),data.log.length]]
      .map(([tab,glyph,title,n]) => html`<button data-do="nt-tab:${tab}" aria-pressed="${tab === data.tab}">
        ${icon(glyph)} ${title} <b>${n}</b></button>`).join('')}
  </div>`
}

function catalog(data) {
  if (!data.ids.length) return html`<div class="nt-empty">
    ${mark('forge')}
    <h2>${t('ยังไม่มีตัวละครที่ขอใบรับรองได้','No eligible couriers yet')}</h2>
    <p>${t('สร้างตัวละคร ผสมตัวละคร หรือเปลี่ยนร่างตัวที่มี แล้วกลับมาขอใบรับรองที่นี่','Create, merge or evolve a courier, then return to claim your certificate.')}</p>
    ${button('go:forge',t('สร้างตัวละครด้วย AI','Create a courier'),'gold','forge')}
  </div>`
  const { id, ids } = data
  const u = fromBook(S.p,id)
  const old = S.p.chain?.[id]
  const receipt = old && validID(old.pid) && Number(old.form) === Number(u.evolved) ? old : null
  const retry = !demo() && receipt && !receipt.tx && canRelay()
  const ready = canRelay()
  const description = demo()
    ? t('โหมดทดลองใช้ใบรับรองตัวอย่างของตัวละครอื่น ถ้าอยากได้ใบรับรองของคุณเอง ให้สร้างตัวละครในบัญชีของคุณ','This demo uses another courier’s certificate. Create a courier on your own account to get yours.')
    : receipt ? (receipt.tx
      ? t('ส่งรายการแล้ว เปิดใบรับรองเพื่อดูสถานะ','A transaction was sent. Open the receipt to check its status.')
      : t('ออกใบรับรองแล้ว แต่ยังไม่ยืนยันการสร้าง NFT','Receipt signed. No NFT mint confirmed.'))
    : ready ? t('สร้าง NFT ทดสอบในกระเป๋าของคุณได้ เกมจ่ายค่าธรรมเนียมทดสอบให้','Mint a test NFT to your address. The game covers test gas.')
    : t('ขอใบรับรองได้แล้ว ยังสร้าง NFT ไม่ได้','Claim a signed receipt now. NFT minting is unavailable.')
  return html`<div class="nt-folder-in">
    <div class="nt-hero">
      ${stamp(u)}
      <div class="grow">
        <div class="nt-over">${label(u.evolved)}</div>
        <h2>${esc(tr(u.name))}</h2>
        <div class="nt-role">${icon(u.role)} ${esc(tr(ROLES[u.role].name))} Lv.${fmt(u.level)}</div>
      </div>
    </div>
    ${ids.length > 1 ? html`<button data-do="nt-pick" class="nt-switch">
      ${icon('team')}${t('เลือกตัวละคร','Choose courier')} <b>${ids.indexOf(id)+1} / ${ids.length}</b>${icon('next')}</button>` : ''}
    <p>${description}</p>
    <div class="nt-form stack">
      ${demo() ? html`${(Object.hasOwn(S.p.forged,id)?button('go:proof:'+featured.Trang,t('ใบรับรองผู้สร้างข้าวนิลจัง','Onyx Bee’s creator'),'gold','stamp'):button('go:proof:'+featured.Moss,t('ใบรับรองผู้ฝึกมอส','Moss’s trainer'),'gold','stamp'))}
        ${openLab()}
        ${button('normal-forge',t('สร้างตัวละครในบัญชีของฉัน','Create on my account'),'','forge')}`
        : receipt ? html`${button('go:proof:'+receipt.pid,t('เปิดใบรับรอง','Open receipt'),'gold','stamp')}
        ${retry ? button('nt-retry',t('สร้าง NFT ในกระเป๋าเดิม','Mint to this address'),'','kub') : ''}`
        : button('nt-claim',ready?t('สร้าง NFT บน KUB Testnet','Mint on KUB Testnet'):t('ขอใบรับรอง','Claim receipt'),'gold','stamp')}
    </div>
    ${!demo() ? html`<div class="nt-caption">${icon('lock')}${t('ไม่ต้องใช้กระเป๋าก็เล่นได้','You can play without a wallet.')}</div>` : ''}
  </div>`
}

function ledger(data) {
  if (!data.log.length) return html`<div class="nt-empty">
    ${mark('trophy')}
    <h2>${t('ยังไม่มีใบรับรอง','No receipts yet')}</h2>
    <p>${t('ขอใบรับรองให้ตัวละครหรือเล่นโหมดประลอง แล้วกลับมาดูผลที่นี่','Claim a courier certificate or play an Arena match to see your records here.')}</p>
    ${button('nt-tab:crew',t('ดูตัวละคร','View couriers'),'gold','team')}
  </div>`
  return html`<div class="nt-log">${data.log.map(row => {
    const id = data.ids.find(id => S.p.chain?.[id]?.pid === row.pid)
    const name = id == null ? receiptName(row.kind) : tr(fromBook(S.p,id).name)
    const hasTx = !!transactionURL(row.tx)
    return html`<button data-do="go:proof:${row.pid}">
      ${icon(row.kind === 'mint'?'stamp':'trophy')}
      <span class="grow"><b>${esc(name)}</b><small>${esc(short(row.pid))}</small></span>
      <span class="nt-tag">${hasTx?t('มีธุรกรรม','Sent'):t('เซ็นแล้ว','Signed')}</span>${icon('next')}
    </button>`
  }).join('')}</div>`
}

function office(chosen, tab = 'crew') {
  const ids = eligible(S.p), ask = chosen == null ? null : idOf(chosen)
  const id = ids.includes(ask) ? ask : ids[0]
  const log = (S.p?.ledger || []).filter(row => validID(row?.pid))
  const data = { ids, id, log, tab }
  shell(t('ประวัติ KUB','KUB records'), html`
    <section class="panel nt-folder">${tabs(data)}${tab==='log'?ledger(data):catalog(data)}</section>
    <aside class="nt-side">${dayCard()}${tools()}</aside>`, data)
}
view('notary', office)
on('nt-tab', tab => go('notary', sheet().id, tab))
on('nt-select', id => go('notary', id))

on('nt-pick', offset => {
  const {ids,id} = sheet()
  const page = offset == null ? Math.floor(ids.indexOf(id)/9) : +offset
  const pages = Math.ceil(ids.length/9)
  const items = ids.slice(page*9, page*9+9)
  dialog(t('เลือกตัวละคร','Choose courier'),html`
    <div class="nt-picker">${items.map(key => {
      const u = fromBook(S.p,key)
      if (typeof key === 'string') S.faces?.set(key,u)
      return html`<button data-do="nt-select:${key}" aria-pressed="${key===id}">${avatar(u,'nt-face',false)}${esc(tr(u.name))}</button>`
    }).join('')}</div>
    ${pages>1?html`<div class="row">
      ${button('nt-pick:'+((page+pages-1)%pages),t('ก่อนหน้า','Prev'),'','')}
      <b>${page+1} / ${pages}</b>
      ${button('nt-pick:'+((page+1)%pages),t('ถัดไป','Next'),'gold','next')}
    </div>`:''}`, 'nt-modal')
  popup.querySelector('.dialog-body').scrollTop = 0
})

// The dialog owns each transient step. Closing it releases the reference to
// the encrypted backup. Neither a passphrase nor a key enters app state.
function stage(state, title, content) {
  dialog(esc(title),html`<div class="nt-form stack" id="nt-step">
    ${content}<p id="nt-error" role="alert" hidden></p>
  </div>`, 'nt-modal')
  actions.set($('nt-step'),state)
  popup.querySelector('.dialog-body').scrollTop = 0
}

function warning(text) {
  const el = $('nt-error')
  if (!el) return
  el.hidden = false
  el.textContent = text
  el.scrollIntoView({block:'nearest'})
}
const reviewBack = () => button('nt-change',t('เปลี่ยนวิธีรับ','Change method'),'','edit')
const pickName = s => s.demo ? t('กระเป๋าทดสอบ','Test wallet')
  : s.live ? t('เลือกกระเป๋าที่จะรับ NFT','Receive test NFT') : t('ที่อยู่บนใบรับรอง','Receipt address')
const canEncrypt = () => !!(globalThis.isSecureContext && globalThis.crypto?.subtle && globalThis.crypto?.randomUUID)
function chooseMethod(state) {
  const offered = hasWallet()
  const guest = canEncrypt()
  stage(state,pickName(state),html`
    <p>${state.demo ? t('เก็บไฟล์กระเป๋าและรหัสผ่านแยกกัน โหมดทดลองจะไม่สร้าง NFT','Practice making or restoring a test wallet. Demo mode can’t mint.')
      : t('เลือกกระเป๋าของคุณบน KUB Testnet ใช้แค่ที่อยู่สาธารณะ ไม่ต้องโอนเงิน','Choose your KUB Testnet address. No transfer or wallet signature is needed.')}</p>
    ${!state.demo && offered ? button('nt-connect',t('เชื่อมกระเป๋าของฉัน','Connect my wallet'),'gold','kub') : ''}
    ${guest ? button('nt-method:new',t('สร้างกระเป๋าทดสอบ','Create test wallet'),!offered||state.demo?'gold':'','lock') : ''}
    ${!state.demo ? button('nt-method:manual',t('กรอกที่อยู่สาธารณะ','Enter public address'),!offered&&!guest?'gold':'','edit') : ''}
    ${guest ? button('nt-method:recover',t('เปิดไฟล์กระเป๋า POSTWING','Open POSTWING wallet'),'','note') : ''}
    <p class="muted">${!guest ? t('ต้องใช้ HTTPS และเบราว์เซอร์ที่รองรับการเข้ารหัสเพื่อสร้างกระเป๋าทดลอง','Test wallets require HTTPS and browser encryption.')
      : t('ใช้ทดสอบเท่านั้น ห้ามกรอกวลีกู้คืนหรือคีย์ส่วนตัว','Testnet use only. Never enter a seed phrase or a private key.')}</p>`)
}

function claim(retry = false) {
  if (demo() || !S.p) return
  const {id} = sheet()
  if (!eligible(S.p).includes(id)) throw Error('locked')
  if (offline() || !S.connected || !S.id) throw Error('offline')
  if (S.status?.canSign === false) return toast(t('ระบบลงนามยังไม่พร้อม ลองใหม่อีกครั้ง','Signing is unavailable. Please retry later.'))
  const unit = fromBook(S.p,id)
  const s = { id, unit, actor:S.id, live:canRelay(), retry, demo:false }
  const old = S.p.chain?.[id]
  if (retry) {
    if (!s.live || !old || old.tx || Number(old.form) !== Number(unit.evolved) || !isRecipient(old.recipient)) throw Error('proof')
    return review(s,old.recipient)
  }
  chooseMethod(s)
}
on('nt-claim', () => claim())
on('nt-retry', () => claim(true))
on('nt-wallet', () => chooseMethod({demo:true}))
on('nt-change', () => {
  const { address, backup, ...state } = step()
  chooseMethod(state)
})

on('nt-method', kind => {
  const state = step()
  if (kind === 'manual') {
    stage(state,t('ที่อยู่สาธารณะ','Public address'),html`
      <label>${t('ที่อยู่กระเป๋า KUB Testnet ของฉัน','My KUB Testnet address')}
        <input type="text" id="nt-address" dir="ltr" placeholder="0x…" spellcheck="false" autocorrect="off" autocapitalize="none" autocomplete="off">
      </label>
      <p class="muted">${t('ใส่ที่อยู่กระเป๋า 42 ตัวที่ขึ้นต้นด้วย 0x ห้ามใส่คีย์ส่วนตัว','Use the 42-character public address starting with 0x. Never paste a private key.')}</p>
      ${button('nt-manual',t('ตรวจที่อยู่','Check address'),'gold','next')}${reviewBack()}`)
    return
  }
  const creating = kind === 'new'
  const passLabel = creating ? t('ตั้งรหัสใหม่อย่างน้อย 10 ตัว','New password (10+ characters)') : t('รหัสเปิดไฟล์','File password')
  stage(state,creating?t('สร้างกระเป๋าทดสอบ','Create test wallet'):t('เปิดกระเป๋าทดสอบ','Restore test wallet'),html`
    <p>${creating ? t('ไฟล์กระเป๋าจะถูกเข้ารหัสและเก็บไว้ในเครื่อง เกมกู้ไฟล์หรือรหัสผ่านให้ไม่ได้','Your key lives in an encrypted file on this device. We can’t recover your key or password.')
      : t('เลือกไฟล์กระเป๋า POSTWING ที่เคยเก็บไว้ เครื่องนี้ถอดรหัสให้โดยไม่ส่งไฟล์หรือรหัสออกไป','Select your POSTWING wallet file. The file and password stay on this device.')}</p>
    ${!creating ? html`<label>${t('ไฟล์กระเป๋าทดสอบ','Test wallet file')}
      <input type="file" accept="application/json,.json" id="nt-wallet-file"></label>` : ''}
    <label>${passLabel}<input type="password" id="nt-pass" maxlength="1024" autocomplete="new-password" spellcheck="false"></label>
    ${creating ? html`<label>${t('ยืนยันรหัส','Confirm password')}
      <input type="password" id="nt-repeat" maxlength="1024" autocomplete="new-password" spellcheck="false"></label>` : ''}
    ${button('nt-vault:'+kind,creating?t('สร้างและเข้ารหัส','Create and encrypt'):t('เปิดบนเครื่องนี้','Unlock on device'),'gold','lock')}
    ${reviewBack()}`)
})

on('nt-connect', async () => {
  const s = step()
  if (!s || s.demo) return
  try {
    const address = await recipientAddress(await connectWallet())
    if (step() === s) review(s,address)
  } catch {
    if (step() === s) warning(t('เชื่อมต่อไม่ได้ ลองเลือกบัญชีและเครือข่าย KUB Testnet อีกครั้ง','Connection cancelled or unavailable. Select your account and KUB Testnet, then retry.'))
  }
})

on('nt-manual', async () => {
  const s = step()
  if (!s || s.demo) return
  const input = $('nt-address'), raw = input.value.trim()
  try {
    if (!isRecipient(raw)) throw Error('address')
    const address = await recipientAddress(raw)
    if (s === step()) review(s,address)
  } catch {
    if (s !== step()) return
    input.value = ''
    input.focus()
    warning(t('ที่อยู่ใช้ไม่ได้ ลองคัดลอกจากกระเป๋าอีกครั้ง','Invalid address. Copy the public address from your wallet again.'))
  }
})

on('nt-vault', async kind => {
  const s = step(), creating = kind === 'new'
  const pass = $('nt-pass'), again = $('nt-repeat')
  const file = $('nt-wallet-file')?.files?.[0]
  if (!creating && (!file || file.size > 4096)) return warning(t('เลือกไฟล์กระเป๋า POSTWING ขนาดไม่เกิน 4 KB','Choose a POSTWING wallet file up to 4 KB.'))
  if (pass.value.trim().length < 10) return warning(t('ใช้รหัสอย่างน้อย 10 ตัว','Use at least 10 characters.'))
  if (creating && pass.value !== again.value) return warning(t('รหัสทั้งสองช่องไม่ตรงกัน','The two passwords don’t match.'))
  let phrase = pass.value
  pass.value = ''
  if (again) again.value = ''
  try {
    if (creating) {
      const backup = await createGuest(phrase)
      if (step() !== s) return
      stage({...s,backup},t('เก็บไฟล์กระเป๋าไว้ให้ดี','Back up your key'),html`
        <p>${t('เก็บไฟล์กับรหัสแยกกัน อย่าส่งให้ใคร เกมจะไม่เก็บสำเนาไว้ให้','Keep this file private and store your password separately. The game won’t retain a copy.')}</p>
        ${mono(backup.address)}
        ${button('nt-save',t('ดาวน์โหลดไฟล์กระเป๋า','Save encrypted key'),'gold','download')}
        ${button('nt-saved',t('เก็บไฟล์และจำรหัสแล้ว','I saved the file and password'),'','check','id="nt-saved" disabled')}`)
    } else {
      const address = await recoverGuest(await file.text(),phrase)
      if (step() === s) review(s,address)
    }
  } catch {
    if (step() === s) warning(creating ? t('สร้างกระเป๋าไม่สำเร็จ ลองอีกครั้ง','Could not make a key. Please try again.')
      : t('เปิดไม่ได้ ลองตรวจไฟล์กระเป๋าและรหัส','Unable to unlock. Check the wallet file and password.'))
  } finally { phrase = '' }
})
on('nt-save', () => {
  downloadGuest(step().backup)
  $('nt-saved').disabled = false
})
on('nt-saved', () => {
  const {backup, ...s} = step()
  if (!$('nt-saved').disabled) review(s,backup.address)
})

function review(s,address) {
  if (!isRecipient(address)) throw Error('proof')
  if (s.demo) return stage({demo:true},t('กระเป๋าทดสอบพร้อมแล้ว','Test wallet ready'),html`
    ${mono(address)}
    <p>${t('เก็บไฟล์และรหัสไว้เพื่อใช้ที่อยู่นี้ในบัญชีจริง โหมดสาธิตไม่ได้ส่งธุรกรรม','Keep your file and password to reuse this address. Demo mode did not send a transaction.')}</p>
    ${button('normal-forge',t('สร้างตัวละครในบัญชีของฉัน','Create on my account'),'gold','forge')}
    ${button('close',t('เรียบร้อย','Done'),'','check')}`)
  stage({...s,address},t('ตรวจผู้รับ','Review recipient'),html`
    <div class="nt-review flex">${stamp(s.unit)}<div class="grow">
      <h3>${esc(tr(s.unit.name))}</h3><p>${label(s.unit.evolved)} (KUB Testnet)</p>
    </div></div>
    ${mono(address)}
    <p>${t('ที่อยู่นี้จะแสดงบนใบรับรองสาธารณะและเปลี่ยนไม่ได้ ตรวจให้แน่ใจว่าเป็นของคุณ','This address will be public on the receipt and can’t be changed. Check that it’s yours.')}</p>
    <p class="muted">${s.live ? t('เกมจะสร้าง NFT บนเครือข่ายทดสอบและจ่ายค่าธรรมเนียมทดสอบให้','The game will request a test NFT and cover test gas.')
      : t('เกมจะออกใบรับรองสำหรับกระเป๋านี้ให้ก่อน คุณยังไม่ได้รับ NFT','This receipt authorizes a future mint to this address. You won’t receive an NFT yet.')}</p>
    ${button('nt-submit',s.live?t('ยืนยันสร้าง NFT','Request test mint'):t('ยืนยันรับใบรับรอง','Confirm receipt'),'gold','stamp')}
    ${s.retry ? button('close',t('ยกเลิก','Cancel')) : reviewBack()}`)
}

on('nt-submit', async () => {
  const s = step()
  if (!s || demo() || s.demo || !s.actor || S.id !== s.actor || !isRecipient(s.address)) throw Error('proof')
  if (!S.connected || offline()) throw Error('offline')
  if (!eligible(S.p).includes(s.id) || s.unit.evolved !== fromBook(S.p,s.id).evolved) throw Error('conflict')
  const key = [s.actor,s.id,+s.unit.evolved].join('/')
  if (pending.has(key)) return
  const spec = {creator:s.actor,unit:S.p.forged[s.id] || ROSTER[s.id]}
  pending.add(key)
  try {
    const data = await transact({type:'mint',id:s.id,recipient:s.address})
    if (step() !== s) return
    if (!validID(data?.pid) || data.voucher?.kind !== 'mint' ||
      data.voucher?.typedData?.message?.recipient?.toLowerCase() !== s.address.toLowerCase()) throw Error('proof')
    go('proof',data.pid,{...data,spec:data.spec || spec})
  } finally { pending.delete(key) }
})

// Public proof viewer. A signed digest authenticates the typed message, never
// a claimed relay result, an arbitrary share URL or an unsigned attachment.
on('nt-sample', () => go('proof','sample'))
on('nt-import', () => {
  stage({},t('เปิดใบรับรอง','Open receipt'),html`
    <p>${t('เลือกเฉพาะไฟล์ POSTWING-receipt อย่าเลือกไฟล์กระเป๋า เกมจะตรวจลายเซ็นในเครื่องโดยไม่อัปโหลดไฟล์','Choose a POSTWING-receipt file. Keep wallet files private. Signature checks run locally without uploading.')}</p>
    <label>${t('ไฟล์ใบรับรอง','Receipt file')} (JSON)
      <input id="nt-file" type="file" accept=".json,application/json">
    </label>
    ${button('nt-load',t('ตรวจบนเครื่องนี้','Check on this device'),'gold','shield')}`)
})
on('nt-load', async () => {
  const s = step()
  try {
    const file = $('nt-file')?.files?.[0]
    if (!file || file.size > 262144) throw Error('size')
    const record = await readPortableReceipt(await file.text())
    if (step() === s) go('proof',null,record)
  } catch {
    if (step() === s) warning(t('ตรวจไม่ผ่าน เลือกไฟล์ใบรับรอง POSTWING ต้นฉบับไม่เกิน 256 KB','Could not verify. Choose an original POSTWING receipt up to 256 KB.'))
  }
})

function errorCard(pid,invalid) {
  const retry = validID(pid) || pid === 'sample'
  shell(t('ใบรับรอง','Receipt'), html`<section class="panel nt-empty nt-alone">
    ${mark(invalid?'shield':'offline')}
    <h2>${invalid ? t('ตรวจใบรับรองไม่ผ่าน','Receipt did not verify') : t('ยังเปิดใบรับรองไม่ได้','Couldn’t open receipt')}</h2>
    <p>${invalid
      ? t('ลายเซ็นหรือข้อมูลแนบไม่ตรงกับต้นฉบับ ลองเปิดลิงก์เดิมอีกครั้ง','The signature or attachment does not match. Check the original link.')
      : t('ลองตรวจลิงก์และการเชื่อมต่อ หรือเปิดไฟล์ที่เก็บไว้ในเครื่อง','Check your link and connection, or open a saved file.')}</p>
    ${retry ? button('go:proof:'+pid,t('ลองอีกครั้ง','Retry'),'gold','replay') : ''}
    ${button('nt-import',t('เปิดไฟล์','Open file'),'','note')}
    ${button('go:notary',t('ประวัติ KUB','KUB records'),'','stamp')}
  </section>`,{},true)
}

function transaction(v, relay, file) {
  const url = file ? null : transactionURL(relay?.tx)
  const confirmed = url && relay.status === 'confirmed' && Number.isSafeInteger(relay.block) && relay.block > 0
  const mint = v.kind === 'mint'
  let title, detail
  if (confirmed) {
    title = mint ? t('สร้าง NFT บน KUB Testnet แล้ว','Minted on KUB Testnet') : t('บันทึกบน KUB Testnet แล้ว','Recorded on KUB Testnet')
    detail = t('ยืนยันในบล็อก','Confirmed in block') + ' #' + relay.block
  } else if (url && relay.status === 'submitted') {
    title = t('ส่งธุรกรรมแล้ว','Transaction submitted')
    detail = t('กำลังรอการยืนยันจากเครือข่าย','Waiting for network confirmation.')
  } else {
    title = t('เกมเซ็นใบรับรองแล้ว','Signed receipt')
    detail = mint ? t('ยังไม่มีผลยืนยันการสร้าง NFT','A signature alone does not confirm an NFT mint.')
      : t('เครือข่ายยังไม่ได้ยืนยันรายการนี้','No on-chain transaction confirmed.')
  }
  return html`<div class="nt-transaction ${confirmed?'nt-confirmed':''}">
    <div class="nt-status">${icon(confirmed?'kub':'stamp')}<b>${title}</b></div>
    <p>${detail}</p>
    ${url ? external(url,t('ดูธุรกรรมใน KUB Scan','View on KUB Scan')) : ''}
  </div>`
}

function registry(data) {
  const {v,payload} = data, m = v.typedData.message
  const field = (label,value) => value == null ? '' : html`<dt>${label}</dt><dd>${mono(value)}</dd>`
  return html`<details class="nt-details nt-signed-fields">
    <summary>${t('ดูข้อมูลที่ลงนาม','View signed fields')}</summary>
    <dl>
      ${field(t('เครือข่าย','Network'),'KUB Testnet (25925)')}
      ${field(t('ผู้ลงนาม','Signer'),v.signer)}
      ${field(t('ที่อยู่สัญญาที่ใช้ตรวจลายเซ็น','Signature target'),v.typedData.domain.verifyingContract)}
      ${field(t('รหัสผู้สร้าง','Creator code'),payload?.creator)}
      ${field(t('รหัสผู้เล่น','Player code'),data.owner)}
      ${field(t('แฮชผู้เล่น','Player hash'),m.player)}
      ${field(t('แฮชแบบตัวละคร','Courier design hash'),m.spec)}
      ${field(t('แฮชฤดูกาล','Season hash'),m.season)}
      ${field(t('แฮชการแข่ง','Match hash'),m.matchId)}
      ${field(t('แฮชรีเพลย์','Replay hash'),m.replay)}
      ${field(t('เวลาบันทึก (มิลลิวินาที)','Recorded time (ms)'),m.time)}
      ${field(t('แฮชบล็อก','Block hash'),m.blockNumber ? m.blockHash : null)}
      ${field(t('รหัสเฉพาะรายการ','Nonce'),m.nonce)}
      ${field('EIP-712 digest',v.digest)}
      ${field(t('ลายเซ็น','Signature'),v.signature)}
      ${(m.uses || []).map((id,i)=>field(t('เครดิตตัวที่ ','Credit #')+(i+1),id)).join('')}
    </dl>
  </details>`
}

// Verify a previous-format proof against a separately signed companion.
async function originalMoss(v){
 if(v.kind!=='usage')return null
 try{
   const source=await archive(featured.Moss)
   if(!v.typedData.message.uses.includes(source?.voucher?.tokenId)||
      !await verifyReceipt(source.voucher,{payload:source.spec}))return null
   return {unit:{...source.spec.unit,evolved:!!source.voucher.typedData.message.form},source:source.pid,creator:source.spec.creator}
 }catch{return null}
}
function loanLine(data){
 const {payload,legacy}=data,proof=payload||legacy
 if(!proof)return ''
 const level=payload?.config.stage
 const route=level?(level.island+1)+'–'+(level.index+1):''
 return html`<div class="nt-loan stack">
  <div class="row"><b>${t('ผู้ฝึก','Trainer')}</b><span>${esc(proof.creator)}</span></div>
  ${payload?html`<div class="row"><b>${t('ผู้ยืม','Borrower')}</b><span>${esc(payload.borrower)}</span></div>
  <div class="row"><b>${t('ด่าน','Route')} ${route}</b><span>${payload.result.delivered}/${level.target} ${payload.inputs.length}${t(' คำสั่ง',' inputs')} ${(payload.result.ticks/30).toFixed(2)}${t(' วิ','s')}</span></div>`:html`<p class="small">${t('รหัสตรงกับใบรับรองผู้ฝึก ใบนี้ยืนยันเฉพาะการยืม ไม่ยืนยันด่านหรือผลการเล่น','Courier ID verified. This receipt covers the loan only. The stage and result are unsigned.')}</p>`}
  ${button('go:proof:'+proof.source,t('ดูใบรับรองผู้ฝึก','Trainer receipt'),'frost trim','stamp')}
 </div>`
}
function matchLine({result:r,inputs}) {
  if (!r || !Array.isArray(inputs) || ![r.delivered,r.rivalDelivered,r.ticks].every(Number.isSafeInteger)) return ''
  const tie=r.reason==='bridge'&&[r.held,r.rivalHeld].every(Number.isSafeInteger)
  const sec=n=>(n/30).toFixed(2)
  return html`<div class="nt-breakdown small"><b>${t('ส่งจดหมาย','Letters')} ${r.delivered}–${r.rivalDelivered}</b> ${inputs.length}${t(' คำสั่ง',' inputs')} ${+(r.ticks/30).toFixed(1)}${t(' วิ','s')}
   ${tie?html`<div>${r.held===r.rivalHeld?t('เวลาเท่ากัน ฝ่ายรับชนะ','Time tied. Defense wins.'):t('ตัดสินจากเวลาที่ครองสะพาน','Bridge tiebreak')} <b>${sec(r.held)} / ${sec(r.rivalHeld)}${t(' วิ','s')}</b></div>`:''}</div>`
}
function proofCard(data) {
  const {v,pid,file,payload,relay} = data
  const m = v.typedData.message
  const mint = v.kind === 'mint', result = v.kind === 'result', loan = v.kind === 'usage'
  const helper=loan&&(payload?.config?.helper||data.legacy?.unit)
  const unit = mint && payload?.unit && validUnitID(payload.unit.id) ? {...payload.unit,evolved:!!m.form} : helper&&validUnitID(helper.id)?helper:null
  const outcome = m.won ? t('ชนะ','Victory') : payload?.result?.outcome === 'draw' ? t('เสมอ','Draw') : t('แพ้','Defeat')
  const title = unit ? tr(unit.name) : result ? outcome : mint ? label(m.form) : t('ออกไปช่วยเพื่อน','Couriers on loan')
  const hero = () => {
    if (unit) return stamp(unit,'signed')
    const pair = [payload?.config?.team?.[0],payload?.config?.defense?.[0]]
    if (!pair.every(u => u && validUnitID(u.id))) return mark(mint?'stamp':'trophy')
    return html`<div class="nt-versus" aria-hidden="true">${pair.map((u,i)=>avatar(portraitUnit(u,'team'+i),'nt-face',false)).join('')}<i>VS</i></div>`
  }
  const kind = mint ? (unit ? label(m.form) : t('ที่อยู่รับตรา','Recipient on file'))
    : result ? (data.season ? esc(data.season)+' ' : '')+t('เรตติ้ง','Rating')+' '+fmt(m.score)
    : payload?.config ? (payload.result.outcome==='win'?t('ช่วยเพื่อนชนะ','Victory on loan'):t('ช่วยเพื่อนแต่แพ้','Defeat on loan')) : t('ออกไปช่วยเพื่อน','Couriers on loan')+' '+fmt(m.uses.length)
  const preview = pid === 'sample'||data.fromArchive
  return html`<section class="panel nt-certificate">
    <div class="nt-airmail"></div>
    <div class="nt-folder-in">
      <div class="row">
        <b class="nt-number">${icon('kub')} KUB Testnet</b>
        <span class="nt-tag">${preview ? t('ตัวอย่าง','Example') : file ? t('จากไฟล์','Local file') : esc(short(pid))}</span>
      </div>
      <div class="nt-hero">
        ${hero()}
        <div class="grow"><div class="nt-over">${receiptName(v.kind)}</div>
          <h2>${esc(title)}</h2><div class="nt-role">${kind}</div>
        </div>
      </div>
      ${result && payload ? matchLine(payload) : loan ? loanLine(data) : ''}
      ${mint ? html`<div class="nt-recipient"><b>${t('ที่อยู่ผู้รับ','Recipient')}</b>${mono(m.recipient)}</div>` : ''}
      <div id="nt-record-badge">${transaction(v,relay,file)}</div>
      ${data.card ? button('nt-challenge',mint?t('ยืมไปลองเล่น','Try this courier'):payload.result.outcome==='win'?t('แข่งกับเวลา ','Beat ')+(payload.result.ticks/30).toFixed(2)+t(' วิ','s'):t('ลองสู้ด้วยทีมเดิม','Try to turn it around'),'gold full nt-race','swords') : ''}
      ${(result||loan) && payload?.config ? html`<div class="nt-actions">
        ${button(loan||file||data.fromArchive&&pid!==featured.PvP?'nt-watch-proof':'watch:'+(data.fromArchive?'sample':pid),t('ดูรีเพลย์','Watch replay'),'gold','play')}
        ${button('nt-repeat-match',t('ตรวจผลด้วยรีเพลย์','Recalculate'),'','replay')}
      </div>` : ''}
      ${mint?html`<button class="btn full sea" data-do="nt-trail">${icon('helper')}${t('ดูประวัติช่วยเพื่อน','Courier history')}</button>
      <div id="nt-trail" class="stack" role="status" hidden></div>`:''}
      ${mint ? html`<p class="muted">${t('หลังสร้าง NFT ผู้สร้างจะได้เครดิตเมื่อมีคนยืมตัวนี้ หรือเมื่อตัวนี้ลงแข่งและบันทึกผลบน KUB','After minting, borrowing or facing this courier in a recorded match credits the creator.')}</p>` : ''}
      <div class="nt-actions">
        ${validID(pid) ? button('nt-copy',t('คัดลอกลิงก์','Copy link'),'frost','copy') : ''}
        ${!file ? button('nt-download',t('บันทึกไฟล์','Save JSON'),'','download') : button('nt-import',t('เปิดไฟล์อื่น','Open another'),'','note')}
      </div>
    </div>
  </section>`
}

// The signature check is useful even before contract deployment. When a
// contract or a transaction exists, let the player read it independently.
function ledgerCheck(data) {
  if (!S.status?.ready && !transactionURL(data.relay?.tx)) return ''
  const kind = data.v.kind
  const title = kind === 'mint' ? t('ตรวจเจ้าของและเครดิต','Owner and credits')
    : kind === 'result' ? t('ตรวจอันดับบน KUB','Check on-chain rank') : t('ตรวจธุรกรรม','Check transaction')
  return html`${button('nt-record',title,'frost','shield')}<div id="nt-record-status" class="nt-details" role="status" hidden></div>`
}

on('nt-record',async () => {
  const {v} = sheet(), target = $('nt-record-status')
  status(target,t('กำลังตรวจธุรกรรม…','Checking the transaction…'),'nt-details')
  let record
  try { record = await readRecord(v) } catch { /* Offline or unreadable receipt. */ }
  if (!target.isConnected) return
  if (!record || record.status === 'unavailable') return status(target,t('อ่านสัญญาไม่ได้ ลองใหม่ภายหลัง','Contract unavailable. Please retry later.'),'hot')
  if (record.status === 'missing' || record.status === 'mismatch') {
    $('nt-record-badge').innerHTML = transaction(v,null,false)
    return status(target,t('ไม่พบธุรกรรมที่ตรงกับใบนี้','No matching transaction found.'),'hot')
  }
  $('nt-record-badge').innerHTML = transaction(v,record,false)
  if (record.status === 'submitted') return status(target,t('พบธุรกรรม รอการยืนยัน','Transaction found. Awaiting confirmation.'))
  const c = record.courier, r = record.standing
  const title = t('ยืนยันธุรกรรมแล้ว','Transaction confirmed')
  target.innerHTML = html`<b class="good">${external(transactionURL(record.tx),title)}</b>
    ${record.snapshot ? html`<small>${t('ข้อมูล ณ บล็อก','Snapshot at block')} #${record.snapshot}</small>` : ''}
    ${c ? html`<b>${t('เจ้าของปัจจุบัน','Current owner')}</b>${mono(c.owner)}
      <p>${t('ใช้งาน','Courier uses')} ${fmt(c.uses)}<br>
        ${t('เครดิตผู้สร้าง','Creator credits')} ${fmt(c.creatorCredits)}</p>` : ''}
    ${r ? html`${r.rank ? html`<b>${t('อันดับบน KUB','On-chain rank')} ${fmt(r.rank)} / ${fmt(r.total)}</b>` : ''}
      <p>${t('เรตติ้ง','Rating')} ${fmt(r.score)} ${t('ชนะ','Wins')} ${fmt(r.wins)} ${t('แพ้','Losses')} ${fmt(r.losses)}</p>` : ''}`
})

// This simulation always belongs to the open receipt. An offline example
// must match its digest exactly. Never substitute another player's preview.
const validTrial=(s,v)=>s?.method==='eth_simulateV1'&&s.simulated===true&&s.broadcast===false&&
 s.contractInstalled===false&&s.chainId===25925&&s.digest===v.digest&&s.kind===v.kind&&s.nonceRejected===true&&
 s.repeatRejected===true&&s.checks?.length===s.calls&&s.reverted===2&&Number.isSafeInteger(s.parentBlock)
function sandboxMarkup(s,source){
 const offline=source==='archive'
 const label=offline?t('ผลที่บันทึกไว้','Saved simulation'):source==='shared'?t('ข้อมูล KUB ที่เก็บไว้','Cached KUB response'):t('ผลจาก KUB โดยตรง','Live KUB response')
 const card=s.preview,p=s.standing
 const image=card&&/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(card.image)
 const localTime=new Date(s.observedAt).toLocaleString(S.prefs.lang==='en'?'en-GB':'th-TH',{timeZone:'Asia/Bangkok',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
 return html`<div class="nt-sim-preview">
  <strong>${label} ${esc(localTime)} ICT</strong>
  <p>${t('บล็อกตั้งต้น','Parent block')} ${external(blockURL(s.parentBlock),'#'+s.parentBlock)}</p>
  ${image?html`<figure><img src="${esc(card.image)}" width="132" height="154" alt="${t('ผลทดสอบสัญญา','Simulated certificate from the contract')}">
    <figcaption><b>${esc(card.name)}</b><br>${card.form?t('ร่างพิเศษ','Evolved'):t('ร่างแรก','First flight')}<br>${t('เจ้าของตรงกับใบรับรอง','Simulated owner matches')}<br>
    ${s.kind==='mint'?t('ทดลองสร้าง NFT สำเร็จ','Simulated mint passed'):t('เครดิตผู้สร้างจำลอง','Simulated creator credits')+' +'+fmt(s.credits)}</figcaption></figure>`:''}
  ${p?html`<p class="nt-example-standing">${t('เรตติ้งจำลอง','Simulated rating')} <b>${fmt(p.score)}</b> ${p.wins?t('ชนะ','Won'):t('แพ้','Lost')}</p>`:''}
  <p>${t('ตรวจครบ','Checked')} ${s.calls} ${t('ขั้น สัญญาปฏิเสธทั้งรายการที่แก้รหัสและรายการที่ส่งซ้ำ','steps. A changed nonce and a duplicate were both rejected.')}</p>
  <p class="hot"><b>${t('นี่เป็นการทดลอง ไม่มีการส่งธุรกรรม สร้าง NFT หรือให้เครดิตจริง','Simulation only. No transaction, NFT or permanent credit.')}</b></p>
  <details><summary>${t('ดูผลแต่ละคำสั่ง','Contract calls')}</summary>
    ${s.checks.map(c=>html`<div class="nt-call"><code>${esc(c.id)}</code><b>${esc(c.error||c.status)}</b></div>`).join('')}
    <small>${t('แฮชคำขอจำลอง','Simulation request hash')}</small>${mono(s.requestHash)}
  </details>
 </div>`
}
on('nt-trial',async()=>{
 const {v,proofID}=sheet(),target=$('nt-trial-status')
 if(!validID(proofID)||!v?.anchor||!target||target.dataset.state==='checking')return
 target.dataset.state='checking'
 status(target,t('กำลังทดสอบใบรับรองบน KUB Testnet…','Testing this receipt on KUB Testnet…'),'nt-details')
 let source,summary
 try{
   if(!navigator.onLine)throw Error('offline')
   const packet=await request({op:'receipt-trial',pid:proofID},15000)
   if(!validTrial(packet.summary,v)||!['rpc','shared'].includes(packet.source))throw Error('invalid')
   ;({summary,source}=packet)
 }catch{
   try{
     const archived=await fetch('/data/personal.json',{signal:AbortSignal.timeout(3200)})
     if(!archived.ok)throw Error('offline')
     summary=(await archived.json())[v.digest]
     if(!validTrial(summary,v))throw Error('missing')
     source='archive'
   }catch{
     if(target.isConnected){
       target.dataset.state='unavailable'
       status(target,t('ยังทดสอบไม่ได้ บันทึกไฟล์แล้วลองใหม่เมื่อออนไลน์ หรือเปิดดูตัวอย่าง','Simulation unavailable for this receipt. Save it and retry online, or use the lab examples.'),'hot')
     }
     return
   }
 }
 if(target.isConnected&&sheet()?.v.digest===v.digest){
   target.dataset.state=source
   target.innerHTML=sandboxMarkup(summary,source)
   target.scrollIntoView({block:'nearest',behavior:'instant'})
   sound.fx('post')
 }
})

function checks(data) {
  const {v,payload,pid} = data
  const row = (glyph,title,cls = '') => html`<div class="nt-check-row ${cls}">${icon(glyph)}<span>${title}</span></div>`
  return html`<aside class="nt-side">
    <section class="panel nt-tools nt-checks">
      <h2>${icon('shield')}${t('ผลตรวจบนเครื่อง','Device checks')}</h2>
      ${row('check',t('ลายเซ็น POSTWING ถูกต้อง','Valid POSTWING signature'),'good')}
      ${payload ? row('check',v.kind==='mint'?t('แบบตัวละครตรงกับใบรับรอง','Courier design matches'):t('ข้อมูลรีเพลย์ตรงกับใบรับรอง','Replay data matches'),'good') : ''}
      ${v.anchor ? row('kub',external(blockURL(v.anchor.number),'#'+v.anchor.number)+' '+esc(v.anchor.day)) :
        row('info',t('ไม่มีบล็อกอ้างอิง','No block reference'))}
      ${payload?.config ? html`<p id="nt-replay-status" role="status" hidden></p>` : ''}
      ${button('nt-live',t('ตรวจซ้ำบน KUB','Recheck on KUB'),'gold','kub')}
      <p id="nt-live-status" role="status">${t('ตรวจลายเซ็นผ่าน KUB โดยไม่ส่งธุรกรรม','Ask KUB to verify the signature without a transaction.')}</p>
      ${ledgerCheck(data)}
      ${!data.file&&!S.status?.ready&&v.anchor&&validID(data.proofID)?html`
        ${button('nt-trial',v.kind==='mint'?t('ทดลองสร้าง NFT บน KUB','Simulate this mint'):v.kind==='usage'?t('ทดลองคำนวณเครดิต','Simulate this credit'):t('ทดลองส่งผลการเล่น','Simulate this score'),'sea','stamp')}
        <small class="muted">${t('เป็นการทดสอบสัญญาเท่านั้น ไม่มีการส่งธุรกรรม','Contract simulation only. No transaction.')}</small>
        <div id="nt-trial-status" role="status" hidden></div>`:''}
      ${registry(data)}
      ${data.card ? button('nt-souvenir',t('ดูโปสการ์ดที่ระลึก','Preview postcard')+' <small>PNG</small>','trim nt-souvenir','post','aria-haspopup="dialog"') : ''}
    </section>
    ${isExhibit(pid)?openLab():''}
    ${validID(pid) && data.relay?.status === 'submitted' ? button('go:proof:'+pid,t('ดูสถานะล่าสุด','Refresh status'),'','replay') : ''}
    ${button('go:notary',t('ประวัติ KUB','KUB records'),'','stamp')}
  </aside>`
}

// A creator's random public ID is assigned by the server after signing. Never
// take an ID from an imported file or attach a QR to a mismatched record.
function postcard({v,pid,proofID,payload,file},recordID) {
  if (file || (S.leaveShow && (pid==='sample' || !isExhibit(pid))) || !payload || !validID(proofID) || recordID !== proofID ||
    !(pid === proofID || pid === 'sample' && proofID === featured.PvP)) return
  const {kind,typedData:{message}} = v
  const {config,result} = payload
  const units = kind === 'mint' ? [{...payload.unit,evolved:!!message.form}] :
    kind === 'usage' ? [config?.helper] : [config?.team?.[0],config?.defense?.[0]]
  if (!units.every(u=>u && validUnitID(u.id)) || kind !== 'mint' && !config?.stage) return
  return {pid:proofID,kind,units,stage:config?.stage,result,score:message.score}
}

on('nt-challenge',async () => {
  const data=sheet()
  if(!data?.card||popup.open)return
  try {
    const {invite}=await import('./challenge.js')
    if(sheet()===data&&!popup.open)await invite(data,sheet)
  }catch{if(sheet()===data)toast(t('ตรวจผลการเล่นไม่ได้ เช็กอินเทอร์เน็ตแล้วลองอีกครั้ง','Could not verify this challenge. Reconnect and try again.'))}
})
on('nt-souvenir',async () => {
  const card = sheet()?.card
  if (!card || popup.open) return
  try {
    const {preview} = await import('./souvenir.js')
    if (sheet()?.card === card && !popup.open) await preview(card)
  } catch {
    if (sheet()?.card === card) toast(t('โหลดโปสการ์ดไม่ได้ ลองใหม่เมื่อออนไลน์','Postcard unavailable. Please retry online.'))
  }
})

async function openReceipt(pid, supplied, requestTag) {
  const file = pid == null && !!supplied
  let data = supplied
  try {
    if (!data && pid === 'sample') {
      const res = await fetch('/data/sample.json',{signal:AbortSignal.timeout(6000)})
      if (!res.ok) throw Error('offline')
      data = await res.json()
    } else if (!data && validID(pid)) {
      try { data = await request({op:'proof',pid}) }
      catch (e) {
        if (!isExhibit(pid)) throw e
        data = await archive(pid)
        if (data) data = {...data,fromArchive:true}
      }
    }
    if (sheet() !== requestTag) return
    if (!data?.voucher) return errorCard(pid,false)
    const v = data.voucher
    const payload = v.kind === 'mint' ? data.spec : data.match||null
    const proofID = validID(pid) ? pid : data.pid
    const {owner,season} = data
    const valid = await verifyReceipt(v,{pid:proofID,owner,season,payload})
    if (sheet() !== requestTag) return
    if (!valid) return errorCard(pid,true)
    const legacy = !payload&&v.kind==='usage'?await originalMoss(v):null
    if (sheet()!==requestTag)return
    const state = {v,pid,proofID,file,payload,owner,season,legacy,fromArchive:data.fromArchive,relay:file ? null : data.relay}
    state.source=data;state.card = postcard(state,data.pid)
    shell(t('ใบรับรอง','Receipt'),proofCard(state)+checks(state),state,true)
    if(S.leaveShow&&pid==='sample'&&v.kind==='result')stageMatchControls()
  } catch {
    if (sheet() === requestTag) errorCard(pid,false)
  }
}
view('proof',(pid,supplied,showTrail=false) => {
  const tag = {}
  shell(t('ใบรับรอง','Receipt'),html`<div class="panel nt-empty nt-alone" role="status">
    ${mark('stamp')}<h2>${t('กำลังตรวจลายเซ็น…','Checking signature…')}</h2>
    <div class="loading-track"></div>
  </div>`,tag,true)
  void openReceipt(pid,supplied,tag).then(()=>{
    if(showTrail&&S.view==='proof'&&sheet()?.pid===pid&&$('nt-trail'))return handlers.get('nt-trail')()
  })
})

function status(node,text,cls='') {
  node.hidden = false
  node.className = cls
  node.textContent = text
  if (node.id==='nt-replay-status'||node.id==='nt-live-status') requestAnimationFrame(()=>{
    if (node.isConnected) node.scrollIntoView({block:'nearest',behavior:'instant'})
  })
}
on('nt-live',async () => {
  const {v} = sheet(), target = $('nt-live-status')
  if(offline()){
    status(target,t('ออฟไลน์อยู่ ตรวจลายเซ็นในเครื่องแล้ว เชื่อมต่อเพื่อยืนยันกับ KUB','Signature checked on device. Reconnect to verify with KUB.'),'muted')
    return
  }
  status(target,t('กำลังตรวจข้อมูลกับ KUB…','Querying the network…'))
  let ok = false
  try { ok = await verifyOnKUB(v) } catch { /* Preserve the local check. */ }
  if (!target.isConnected) return
  if (ok) status(target,v.anchor ? t('KUB ยืนยันลายเซ็นและแฮชบล็อกตรงกัน','KUB verified the signature and block hash.')
    : t('KUB ยืนยันลายเซ็นแล้ว','KUB verified the signature.'),'good')
  else status(target,t('ตรวจผ่าน KUB ไม่สำเร็จ ลองใหม่เมื่อเชื่อมต่อได้','KUB check unavailable or failed. Please retry online.'),'hot')
})
on('nt-watch-proof',()=>handlers.get('watch')('signed',sheet().payload))
on('nt-trail',async()=>{
 const target=$('nt-trail'),{v}=sheet()
 if(!target||v.kind!=='mint')return
 const token=v.tokenId
 status(target,t('กำลังโหลดประวัติ…','Opening the flight log…'),'stack nt-trail')
 let data,stored=false
 try{
   if(!navigator.onLine)throw Error('offline')
   data=await request({op:'trail',token},5200)
 }catch{
   try{
     const rec=await archive(sheet().proofID===featured.Trang?featured.Relay:featured.Borrow)
     if(!rec?.voucher?.typedData.message.uses.includes(token)||!await verifyReceipt(rec.voucher,{pid:rec.pid,payload:rec.match}))throw Error('offline')
     data={loan:1,arena:0,recent:[{id:rec.pid,kind:'usage',replay:!!rec.match,day:rec.voucher.anchor?.day||''}]}
     stored=true
   }catch{return status(target,t('ต่ออินเทอร์เน็ตเพื่อดูประวัติล่าสุด','Reconnect to load this courier’s history.'),'hot')}
 }
 if(!target.isConnected)return
 target.innerHTML=html`
  <h3>${stored?t('ใบตัวอย่างที่บันทึกไว้','Saved example'):t('ประวัติจากใบรับรอง','Receipt history')}</h3>
  <p>${t('จำนวนครั้งที่เพื่อนยืม','Loans')} <b>${fmt(data.loan)}</b> ${t('ป้องกันทีมในโหมดประลอง','Defenses')} <b>${fmt(data.arena)}</b></p>
  <p class="small muted">${t('นับเฉพาะใบรับรองที่เกมออกให้ ถ้าต้องการดูยอดที่บันทึกบน KUB ให้ตรวจสัญญาแยก','Counts signed game receipts. On-chain totals require a separate contract check.')}</p>
  ${!data.recent.length?html`<p>${t('ตั้งตัวนี้เป็นหัวหน้าทีม แล้วให้เพื่อนเพิ่มรหัสของคุณเพื่อยืมไปเล่น','Set this courier as your leader and share your friend code to start lending.')}</p>`:''}
  ${data.recent.filter(m=>validID(m.id)).map(m=>button('go:proof:'+m.id,(m.kind==='usage'?(m.replay?t('ดูรีเพลย์ตอนเพื่อนยืม','Loan replay'):t('ดูใบยืม','Loan slip')):t('ประลอง','Arena'))+' '+esc(m.day)+' #'+esc(m.id.slice(0,6)),'trim frost',m.kind==='usage'?'helper':'swords')).join('')}`
 target.scrollIntoView({block:'nearest',behavior:'instant'})
})
on('nt-repeat-match',async () => {
  const {v,payload} = sheet(), target = $('nt-replay-status')
  status(target,t('กำลังจำลองการแข่ง…','Replaying inputs…'))
  try {
    const {replay,result} = await import('./battle.js')
    if (!target.isConnected) return
    const computed = JSON.parse(JSON.stringify(result(replay(payload.config,payload.inputs))))
    if (!await verifyPayload(v,{...payload,result:computed})) throw Error('mismatch')
    status(target,t('ผลจากรีเพลย์ตรงกับใบรับรอง','Recalculated result matches the signed replay.'),'good')
  } catch {
    status(target,t('ตรวจผลซ้ำไม่ได้ในเกมเวอร์ชันนี้','This build could not reproduce the signed result.'),'hot')
  }
})
on('nt-download', () => downloadVoucher(sheet().v,sheet()))
on('nt-copy',async () => {
  const s = sheet()
  if (!validID(s.pid)) return
  const url = new URL('/',location.origin)
  url.searchParams.set('proof',s.pid)
  if (S.prefs.lang === 'en') url.searchParams.set('lang','en')
  try {
    await navigator.clipboard.writeText(url.href)
    toast(t('คัดลอกลิงก์ใบรับรองแล้ว','Receipt link copied'))
  } catch {
    if (s !== sheet()) return
    dialog(t('ลิงก์ใบรับรอง','Receipt link'),html`
      <textarea class="full" readonly id="nt-share" aria-label="${t('ลิงก์ใบรับรอง','Receipt link')}">${esc(url.href)}</textarea>
      ${button('close',t('เรียบร้อย','Done'),'gold','check')}`, 'nt-modal')
    $('nt-share').select()
  }
})
