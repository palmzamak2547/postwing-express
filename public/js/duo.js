// Two people can cover different bosses on different days. These are views
// of normal raid records. No extra claim path, inventory item or leaderboard.
import {S,$,html,t,tr,esc,fmt,view,on,go,icon,dialog,button,round,sound,handlers,toast} from './ui.js'
import {page,faceOf,enemyBadge} from './shell.js'
import {BOSSES} from './stages.js'
import {fromBook} from './roster.js'
import {demo,validID} from './invite.js'
import {validUnit} from './battle/state.js'
import {loadFriends,connected,inQueue} from './net.js'
import {raidPairs,partnerScores,raidTape} from './raid-pairs.js'

const friends=()=>demo()?[]:S.links.filter(c=>validID(c?.id)&&c.id!==S.id&&S.p.friends.includes(c.id)&&!c.test&&validUnit(c.hero))
const title=()=>t('ล่าบอสคู่หู','Raid partners')
const byId=id=>friends().find(c=>c.id===id)
const companionName=friend=>friend?esc(tr(friend.hero.name))+' · '+esc(friend.id.slice(-4)):t('ทีมบอต','Bot squad')
const context=()=>{
 const friend=byId(S.duoPartner),scores=friend?friend.raid:partnerScores
 if(S.duoPartner!=='bot'&&!friend)return null
 const pairs=raidPairs(S.p.raid,scores,S.id||'local',S.duoPartner)
 return {friend,pairs,scores,done:pairs.filter(c=>c.complete).length}
}
function entry(i,me,score,friend){
 return html`<div class="duo-entry ${me?'mine':'pal'} ${score?'beaten':''}">
  <small>${me?t('เรา','Us'):friend?t('เพื่อน','Friend'):t('บอต','Bot')}${score?icon('check'):''}</small>
  ${enemyBadge(i,true)}<b>${tr(BOSSES[i].name)}</b>
  <span>${score?icon('trophy')+fmt(score):t('รอชัยชนะ','Not cleared')}</span>
 </div>`
}
function row(pair,i,friend){
 const {me,friend:other,own,other:score,complete,points}=pair
 return html`<article class="duo-item sheet stack ${complete?'complete':''}" id="duo-unit-${i}">
  <div class="row"><b>${t('คู่ที่ ','Pair ')}${i+1}</b>
   ${complete?html`<b class="duo-points">${icon('stamp')}${fmt(points)}</b>`:
     html`<small>${own?t('รอเพื่อนชนะอีกตัว','Friend needs the other boss'):score?t('ถึงตาเราแล้ว','Your turn'):t('แบ่งกันคนละตัว','One boss each')}</small>`}
  </div>
  <div class="duo-track">${entry(me,true,own,friend)}${icon(complete?'post':'plus')}${entry(other,false,score,friend)}</div>
  ${complete?button('duo-card:'+i,t('เปิดโปสการ์ด','Open postcard'),'gold trim full','post'):''}
  <div class="duo-fights">${button('duo-run:'+me,(own?t('ทำลายสถิติ','Beat best'):t('ลุยตัวนี้','Take this one')),(own?'frost':'sea')+' trim','swords')}
   ${button('duo-run:'+other,t('ลุยอีกตัว','Fight other'),'trim','swords')}</div>
  ${friend?'':button('duo-plan:'+i,t('ดูแผนบอต','See bot plans'),'trim frost full','play')}
 </article>`
}
view('duo',(choice='',target='')=>{
 const requested=choice||S.duoPartner
 S.duoPartner=requested==='bot'?'bot':byId(requested)?.id||friends()[0]?.id||'bot'
 S.duoTrip=null
 const {friend,pairs,done}=context()
 const cached=friend&&(!connected()||!friend.raid||inQueue())
 const pick=friend?faceOf(friend.hero):icon('ticket')
 page(title(),html`<div class="content stack duo-wrap">
 <article class="duo-pass sheet stack">
  <div class="row"><div class="duo-owner">${faceOf(fromBook(S.p,S.p.team[0]))}${icon('plus')}${pick}<b>${companionName(friend)}</b></div>
  ${demo()?'':button('duo-choose',t('เลือกคู่หู','Partner'),'trim','team')}</div>
  <div class="duo-counter"><div class="duo-marks">${pairs.map((p,i)=>html`<button data-do="duo-jump:${i}" aria-label="${t('คู่ที่ ','Pair ')}${i+1} · ${p.count}/2" class="${p.complete?'filled':''}">${p.complete?icon('stamp'):i+1}</button>`).join('')}</div><b>${done}/9</b></div>
  <p>${friend?t('ชนะบอสคนละตัวในคู่เดียวกัน เวลาไหนก็ได้ แล้วเปิดโปสการ์ดคู่กัน','Clear different bosses in a pair at any time to unlock a shared postcard.'):
   t('ซ้อมกับบอตที่บันทึกไว้ เลือกชนะหนึ่งตัว บอตจะรับอีกตัวให้ แล้วเปิดโปสการ์ดได้','Play with recorded bots. Beat either boss and the bot covers the other to unlock a postcard.')}</p>
  <div class="row"><small class="muted">${cached?t('ใช้ข้อมูลล่าสุดในเครื่อง','Last saved on this device'):friend?t('รวมสถิติดีที่สุดของทั้งสองคน','Best score from each player'):t('ดูรีเพลย์บอตได้ทั้ง 18 ตัว','18 replayable bot plans')}</small>
   ${friend?button('duo-refresh',t('อัปเดต','Refresh'),'trim frost','replay'):button('duo-how',t('วิธีเล่น','How to'),'trim frost','info')}</div>
 </article>
 <div class="duo-grid">${pairs.map((p,i)=>row(p,i,friend)).join('')}</div>
 </div>`,{theme:8,back:'go:raids',active:'modes',right:round('duo-how',t('วิธีเล่น','How to'),'info')})
 if(target!=='')requestAnimationFrame(()=>jump(+target))
})
function jump(i){
 const el=$('duo-unit-'+i)
 if(!el)return
 el.scrollIntoView({behavior:S.prefs.calm?'instant':'smooth',block:'start'})
 el.querySelector('button')?.focus({preventScroll:true})
}
on('duo-jump',i=>jump(+i))
on('duo-how',()=>dialog(title(),html`
 <p>${t('บอส 18 ตัว จับเป็น 9 คู่ เลือกชนะตัวไหนก่อนก็ได้ อีกฝ่ายต้องชนะคนละตัวในคู่นั้น ใช้สถิติสูงสุดรวมทุกระดับ ไม่ต้องออนไลน์พร้อมกัน','18 bosses, nine pairs. Beat one and let your partner beat the other. Best scores across all tiers count, even on different days.')}</p>
 <p>${t('ถ้าชนะได้ทั้งสองทาง เกมจับคู่ที่ได้แต้มรวมสูงกว่าให้เอง ย้อนกลับมาทำลายสถิติได้ตลอด','If both assignments work, the higher total wins. Replay either side to improve it.')}</p>
 <p>${t('เพิ่มรหัสกันและกันในหน้าเพื่อน แล้วเลือกคู่หูคนเดียวกัน กดอัปเดตเพื่อรับสถิติใหม่ ถ้ายังไม่มีเพื่อนให้ซ้อมกับบอตได้','Add each other by friend code, select one another and tap Refresh. Try a recorded bot when playing solo.')}</p>
 <small class="muted">${t('โปสการ์ดจับคู่ตามสถิติปัจจุบัน ได้รางวัลเรดตามปกติ ไม่มีรางวัลซ้ำหรือผลต่ออันดับ','Postcards use current records. Only normal raid rewards apply. Pairing never affects ranks.')}</small>
 ${button('close',t('เข้าใจแล้ว','Got it'),'gold','check')}`))
on('duo-choose',()=>dialog(t('เลือกคู่หู','Pick a partner'),html`
 ${friends().map(f=>html`<button class="sheet duo-candidate" data-do="go:duo:${esc(f.id)}">${faceOf(f.hero)}<span>${companionName(f)}</span>${icon('next')}</button>`).join('')}
 ${button('go:duo:bot',t('ซ้อมกับทีมบอต','Recorded bot squad'),'sea','ticket')}
 ${button('go:friends',t('เพิ่มเพื่อนด้วยรหัส','Add a friend by code'),'gold','plus')}
 ${S.p.friends.length?button('duo-refresh',t('อัปเดตจากเพื่อน','Refresh friends'),'frost','replay'):''}`))
on('duo-refresh',async()=>{
 const panel=document.querySelector('.duo-wrap')
 if(!panel||demo())return
 if(!connected())throw Error('offline')
 const refresh=document.querySelectorAll('[data-do="duo-refresh"]')
 refresh.forEach(el=>el.disabled=true)
 try{
  await loadFriends()
  if(!panel.isConnected)return
  go('duo',S.duoPartner)
  toast(t('อัปเดตคู่หูแล้ว','Partner records refreshed'))
 }finally{refresh.forEach(el=>el.disabled=false)}
})
on('duo-run',n=>{
 if(S.view!=='duo'||!BOSSES[+n])return
 S.duoTrip={partner:S.duoPartner,raid:+n}
 go('brief','raid',+n,0)
})
on('duo-plan',i=>{
 const a=+i*2
 if(S.view!=='duo'||S.duoPartner!=='bot'||!BOSSES[a+1])return
 dialog(t('ดูแผนรับมือบอส','Bot plans'),html`${[a,a+1].map(id=>html`<div class="sheet stack">
  <div class="row"><b>${tr(BOSSES[id].name)}</b>${fmt(partnerScores[id])}</div>
  <div class="duo-roster">${raidTape(id).config.team.map(u=>faceOf(u)).join('')}</div>
  ${button('duo-view:'+id,t('ดูรีเพลย์','Watch replay'),'trim sea','play')}
 </div>`).join('')}<small>${t('ทีมบอตเล่นด่านปกติที่เลเวลแนะนำ ตรวจผลซ้ำจากคำสั่งก่อนเปิดรีเพลย์','Bots play Normal at the suggested level. The game replays their commands to check each result.')}</small>`)
})
on('duo-view',i=>handlers.get('watch')('signed',raidTape(+i)))
on('duo-card',async n=>{
 const c=context(),pair=c?.pairs?.[+n]
 if(S.view!=='duo'||!pair?.complete)return
 const source=$('duo-unit-'+n)
 const {postcard}=await import('./duo-card.js')
 if(!source?.isConnected)return
 const me=fromBook(S.p,S.p.team[0]),partner=c.friend?.hero||raidTape(pair.friend).config.team[0]
 sound.fx('post')
 await postcard(+n,pair,me,partner,!c.friend)
})

