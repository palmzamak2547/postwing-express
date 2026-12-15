import {S,$,root,html,esc,t,tr,on,view,go,execute,sound,button,round,dialog,toast,close,badge,stars,fmt,afterPaint,local,save,handlers,oops,query} from './ui.js'
import {page,faceOf,unitLabel,confirm,syncText} from './shell.js'
import {request,transact,connected,sync,signIn,nowCalendar,loadFriends,initNetwork} from './net.js'
import {publicCard} from './progress.js'
import {fromBook,lineup,resolveUnit,teamPower,ROSTER} from './roster.js'
import {validUnit} from './battle/state.js'
import {demo,shareable,validID,codeText} from './invite.js'
import {routeFor,modes,TIERS} from './events.js'
import {studioLine} from './teams.js'
const inviteCode=()=>{
 const codes=query.getAll('friend')
 return !demo()&&codes.length===1&&validID(codes[0])?codes[0]:''
}
const friendCard=c=>validID(c?.id)&&!c.test&&validUnit(c.hero)&&
 (Number.isInteger(c.hero.id)?!!ROSTER[c.hero.id]:/^f[a-z0-9]{4,18}$/.test(c.hero.id))
async function copy(s){
 try{await navigator.clipboard.writeText(s);toast(t('คัดลอกแล้ว','Copied'))}
 catch{dialog(t('คัดลอกข้อความ','Copy text'),html`<p class="selectable break">${esc(s)}</p>${button('close',t('กลับ','Back'),'gold','check')}`)}
}
on('copy-id',()=>{if(shareable())return copy(S.id)})
const guestTag=()=>demo()?'':html`<div class="guest-id sheet">
 <div class="row">${faceOf(fromBook(S.p,S.p.team[0]))}<div class="grow"><small>${t('รหัสเพื่อนของฉัน','My friend code')}</small><h2 class="selectable" id="my-id">${codeText(S.id)}</h2></div>${shareable()?round('copy-id',t('คัดลอกรหัส','Copy code'),'copy','frost'):''}${round('invite-leader',t('ชวนเพื่อนยืมตัว','Lend your leader'),'share','gold')}</div>
 </div>`
const friendReturn=()=>S.matchReturn?'go:brief:'+S.matchReturn.join(':'):'go:home'
function friendRows(){
 const p=S.p
 const rows=p.friends.map(id=>S.links.find(u=>u.id===id)).filter(friendCard)
 if(!rows.length&&inviteCode()&&inviteCode()!==S.id)return ''
 if(!rows.length)return html`<article class="sheet stack mid"><h2>${t('ชวนเพื่อนคนแรก','Invite your first friend')}</h2>
 <p>${t('เพิ่มรหัสเพื่อน 10 ตัวเพื่อเทียบดาวและเรียกหัวหน้าทีมมาช่วยได้เที่ยวละ 1 ครั้งในแคมเปญ','Enter a 10-character code to compare stars and borrow a leader once per campaign battle.')}</p>
 ${button('invite-leader',t('ชวนเพื่อนยืมตัว','Lend your leader'),'gold','share')}</article>`
 return [publicCard(p,S.id),...rows].map(c=>html`<article class="sheet friend-entry">
 <div class="flex">${faceOf(c.hero)}<div class="grow"><h3>${esc(tr(c.hero.name))} · Lv.${Number(c.hero.level)}</h3><small>${esc(c.id)} ${c.id===S.id?t(' · ฉัน',' · Me'):''}</small></div>${unitLabel(c.hero)}</div>
 <div class="row">${badge('star',fmt(c.stars))}${badge('team',fmt(c.crew))}${badge('tower',fmt(c.floor))}${badge('trophy',c.rating?fmt(c.rating):'—')}</div>
 ${c.id!==S.id?html`<div class="row">${button('helper:'+(p.helper===c.id?'':c.id),p.helper===c.id?t('ยืมอยู่ · ยกเลิก','Borrowed · Undo'):t('ยืมเพื่อน','Borrow'),'grow '+(p.helper===c.id?'sea':'gold'),'helper')}${button('remove:'+c.id,t('ลบ','Remove'),'trim','close')}</div>${button('go:duo:'+c.id,t('ล่าบอสคู่กัน','Pair up for raids'),'frost trim full','swords')}`:''}
 </article>`).join('')
}
function offer(markup=''){
 const el=$('friend-offer')
 if(!el||demo())return
 el.innerHTML=markup;afterPaint(el)
}
const friendRoute=()=>S.matchReturn?.[0]==='campaign'?S.matchReturn:['campaign',S.p.unlocked[0],0]
function courierOffer(c){
 if(!friendCard(c))return ''
 const {p}=S,u=c.hero,known=p.friends.includes(c.id),ready=known&&p.helper===c.id
 const [,id,tier]=friendRoute()
 const intro=!p.totals.tries&&!Number(id)&&!Number(tier)&&p.team[0]===0&&p.team[1]===1
 const route=(Math.floor(id/15)+1)+'–'+(id%15+1)
 const text=ready?(intro?t('ส่งมอสกับปิ๊ปก่อน แล้วแตะ “เพื่อน” ได้เที่ยวละ 1 ครั้ง','Send Moss and Pip first, then tap Assist once per flight.')
  :t('แตะ “เพื่อน” เพื่อเรียกตัวช่วยในแคมเปญได้เที่ยวละ 1 ครั้ง','Tap Assist once per campaign flight to call your helper.'))
  :t('ยืมหัวหน้าทีมคนปัจจุบันของเพื่อนมาช่วยในแคมเปญได้เที่ยวละ 1 ครั้ง','Call this friend’s current leader once per campaign flight.')
 return html`<article class="sheet loan-offer">
  <div class="loan-leader flex">${faceOf(u)}<div class="grow">
   <small>${ready?t('พร้อมบิน','Ready to fly'):t('คำชวนจาก','Invitation from')} · ${codeText(c.id)}</small>
   <h2>${esc(tr(u.name))} <span>Lv.${Number(u.level)}</span></h2>
  </div></div>
  <p>${text}</p>
  ${ready?button('friend-flight:'+c.id,t('ออกบิน ','Take flight ')+route,'gold','play','id="friend-flight"'):
    button('friend-accept',known?t('ยืมหัวหน้าทีม','Borrow leader'):t('เพิ่มเพื่อนและยืม','Add friend & borrow'),'gold','helper')}
 </article>`
}
function friendsReady(showHelper=true,updateTag=false){
 const el=$('friends-box')
 if(!el||demo())return
 el.innerHTML=friendRows();afterPaint(el)
 if(updateTag){
  const tag=$('friend-tag')
  tag.innerHTML=guestTag();afterPaint(tag)
 }
 if(showHelper)offer(courierOffer(S.links.find(c=>c.id===S.p.helper)))
}
const reading=()=>html`<div class="sheet center" id="friend-reading"><i class="spinner"></i>${t('กำลังเปิดคำชวน…','Opening invitation…')}</div>`
async function preview(id){
 const marker=$('friend-reading')
 if(!marker||!id||demo())return
 if(id===S.id)return offer(html`<p class="sheet">${t('นี่คือลิงก์ของคุณ ส่งให้เพื่อนเปิดบนเครื่องของเขาได้เลย','This is your own invitation. Send it to a friend to open on their device.')}</p>`)
 try{
  if(!connected())throw Error('offline')
  const {friends}=await request({op:'cards',ids:[id]},5500)
  if(!marker.isConnected||demo())return
  const card=friends?.find(c=>c.id===id&&friendCard(c))
  if(!card)return offer(html`<p class="sheet">${t('ไม่พบเพื่อนในคำชวนนี้ ลองขอรหัสใหม่','Friend not found. Ask for a new invitation.')}</p>`)
  if(S.p.friends.includes(id)){rememberFriend(card);friendsReady(false)}
  offer(courierOffer(card))
 }catch{
  if(marker.isConnected)offer(html`<div class="sheet stack"><p>${t('เชื่อมต่อเกมเพื่อดูหัวหน้าทีมของเพื่อน','Connect to preview this friend’s leader.')}</p>
   ${button('friend-retry',t('ลองอีกครั้ง','Retry'),'gold','wifi')}</div>`)
 }
}
async function loadPage(){
 const el=$('friends-box')
 if(S.connecting)await initNetwork()
 if(!el.isConnected||demo())return
 const id=inviteCode()
 friendsReady(!query.has('friend'),true)
 if(id)return preview(id)
 if(S.p.friends.length&&navigator.onLine){
  await loadFriends().catch(()=>{})
  if(el.isConnected)friendsReady(!query.has('friend'))
 }
}
view('friends',()=>{
 const normal=html`<article class="sheet stack">
 <p>${t('ใช้บัญชีจริงเพื่อชวนเพื่อนและยืมหัวหน้าทีม','Use your own account to invite friends and borrow their leaders.')}</p>
 ${button('normal',t('กลับบัญชีจริง','Return to my account'),'gold','home')}</article>`
 page(t('เพื่อนร่วมทาง','Friends'),html`<div class="content stack">
 ${demo()?normal:html`<div id="friend-offer" role="status">${inviteCode()?reading():query.has('friend')?html`<p class="sheet">${t('ลิงก์ชวนไม่ถูกต้อง ลองขอรหัสเพื่อน 10 ตัว','Invalid invitation. Ask for a 10-character friend code.')}</p>`:''}</div>
 <div id="friend-tag"></div>
 <div class="sheet stack"><div class="row"><input id="friend-id" class="grow" type="text" maxlength="13" placeholder="${t('รหัสเพื่อน 10 ตัว','Friend code')}" aria-label="${t('รหัสเพื่อน','Friend code')}" autocapitalize="characters" autocomplete="off">${button('friend-add',t('เพิ่ม','Add'),'gold','plus')}</div>
 <p class="small muted">${t('ใช้เฉพาะรหัสเพื่อน ไม่ต้องบอกรหัสเข้าสู่ระบบ','Use a 10-character friend code. Keep sign-in codes private.')}</p></div>
 <div id="friends-box" class="friends-grid"></div>`}
 </div>`,{back:friendReturn(),theme:5,active:'home'})
 if(demo())return
 $('friend-id').addEventListener('keydown',e=>{if(e.key==='Enter')execute('friend-add')})
 loadPage().catch(oops)
})
on('friend-retry',async()=>{
 const el=$('friend-offer')
 if(!el||demo()||!inviteCode())return
 if(!connected()&&!await sync())throw Error('offline')
 if(!el.isConnected||demo())return
 offer(reading());await loadPage()
})
function rememberFriend(friend){
 S.links=[...S.links.filter(a=>a.id!==friend.id),friend];save('links',S.links)
}
let adding=false
async function addFriend(id){
 if(demo()||adding||!$('friends-box'))return
 if(!validID(id)||id===S.id)throw Error('friend')
 adding=true
 try{
  const {friend}=await transact({type:'friend',id})
  if(demo())return
  if(!friendCard(friend)||friend.id!==id)throw Error('friend')
  rememberFriend(friend)
  if(!$('friend-id'))return
  $('friend-id').value=''
  friendsReady();sound.fx('post')
  $('friend-flight')?.focus()
  const box=$('friends-box')
  if(S.p.friends.some(key=>!S.links.some(c=>c.id===key))){
   loadFriends().then(()=>{if(box.isConnected)friendsReady(false)}).catch(()=>{})
  }
 }finally{adding=false}
}
on('friend-accept',()=>addFriend(inviteCode()))
on('friend-add',()=>addFriend($('friend-id')?.value.toUpperCase().replace(/\s|-/g,'')))
on('friend-flight',async id=>{
 const el=$('friend-flight')
 if(!el||demo()||!validID(id)||S.p.helper!==id||!S.p.friends.includes(id))return
 // An earlier roster refresh or a storage failure must not start a solo flight.
 if(!S.links.some(c=>c.id===id&&friendCard(c))){
  const {friends}=await request({op:'cards',ids:[id]},5500)
  if(!el.isConnected||demo()||S.p.helper!==id)return
  const card=friends?.find(c=>c.id===id&&friendCard(c))
  if(!card)throw Error('friend')
  rememberFriend(card)
 }
 handlers.get('launch')(...friendRoute())
})
on('helper',async(id='')=>{
 if(demo())return
 if(id&&(!validID(id)||!S.p.friends.includes(id)))throw Error('friend')
 await transact({type:'helper',id})
 friendsReady();sound.fx('bell')
})
on('remove',id=>{if(!demo()&&validID(id))confirm(t('ลบเพื่อน','Remove friend'),esc(id),'unfriend:'+id)})
on('unfriend',async id=>{if(demo()||!validID(id))return;await transact({type:'unfriend',id});close();S.links=S.links.filter(x=>x.id!==id);save('links',S.links);friendsReady()})
const strategies=()=>({
 counter:[t('อ่านเกม','Counter'),t('สังเกตแนวศัตรูแล้วปรับคนส่ง','Change dispatches to counter the attacking squad.')],
 rush:[t('บุกเร็ว','Rush'),t('ให้ลมกรดนำ รีบชิงแต้ม','Lead with runners and score early.')],
 hold:[t('ยืนแนว','Hold'),t('ขยับช้า คุมกลางสะพานด้วยโล่','Build around guards and hold the bridge.')]
})
const rankName=n=>n>=1550?t('ปีกทอง','Gold wing'):n>=1250?t('เหยี่ยว','Falcon'):n>=1050?t('นกนางแอ่น','Swallow'):t('นกกระจอก','Sparrow')
function defense(){
 const p=S.p,has=p.defense.length===5
 return html`<section class="stack">
 <article class="sheet stack">
 <div class="row"><h2>${t('แนวรับของฉัน','My defense')}</h2>${has?badge('check',t('เผยแพร่แล้ว','Active'),'light'):badge('info',t('ส่วนตัว','Private'))}</div>
 ${has?html`<div class="rival-team">${lineup(p,p.defense).map(u=>faceOf(u)).join('')}</div>
 <p class="small">${t('แผนปัจจุบัน','Active strategy')} · ${strategies()[p.style][0]}</p>`:''}
 <p>${t('เลือกวิธีสั่งการให้ AI แล้วบันทึกทีมปัจจุบัน ผู้เล่นอื่นจะพบทีมนี้พร้อมรหัสเพื่อนของคุณ','Coach the AI and save your current team. Players can see this roster and your friend code.')}</p>
 <div class="strategy-select">${Object.entries(strategies()).map(([k,[name,desc]])=>html`<button aria-pressed="${k===S.style}" data-do="style:${k}"><b>${name}</b><small>${desc}</small></button>`).join('')}</div>
 ${button('publish',S.judge?t('ทดลองตั้งแนวรับ','Save demo defense'):t('บันทึกทีมนี้เป็นแนวรับ','Publish current team'),'gold','shield')}
 ${has?button('withdraw',t('ซ่อนแนวรับ','Hide defense'),'','lock'):''}
 </article>
 <div class="sheet stack">${studioLine(lineup(p))}</div></section>`
}
const examples=()=>[
 ['TRAIN-01','rush',[0,1,2,3,16]],['TRAIN-02','hold',[1,3,17,7,9]],['TRAIN-03','counter',[16,14,2,1,8]]
].map(([id,style,ids],i)=>{
 const team=lineup(S.p)
 const level=Math.round(team.reduce((v,u)=>v+u.level,0)/team.length)
 const ref={level,rank:team[0].rank,gear:team[0].gear,evolved:team[0].evolved}
 const defense=ids.map(k=>resolveUnit(k,ref))
 return {id,test:true,style,defense,hero:defense[0],rating:null,stars:0}
})
const rival=(a)=>html`<article class="sheet rival">
 <div class="row"><b>${a.test?t('ทีมฝึก ','Training ')+a.id.slice(-2):esc(a.id)}</b>
 ${badge('trophy',a.test?'—':fmt(a.rating||1000))}
 <small>${strategies()[a.style][0]}</small></div>
 <div class="rival-team">${a.defense.map(u=>faceOf(u)).join('')}</div>
 <div class="row"><small>${t('กำลังทีม ','Power ')}${fmt(teamPower(a.defense))}</small>
 ${button('duel:'+a.id,a.test||S.judge?t('ซ้อม','Spar'):S.p.daily['versus'+a.id]?t('ประลองซ้ำ','Rematch'):t('ประลอง','Challenge'),'gold trim','swords')}</div>
 </article>`
const record=(c,i)=>html`<article class="sheet row standing">
 <b class="rank-num">${i+1}</b>${faceOf(c.hero)}<div class="grow"><b>${esc(c.id)}</b><p class="small">${c.wins}/${c.matches} · ${rankName(c.rating)}</p></div>${badge('trophy',fmt(c.rating))}${c.pid?round('go:proof:'+c.pid,t('ตรวจผล','Verify'),'kub','frost'):''}
 </article>`
function arenaData(){
 const {players=[],board=[]}=S.lobby||{},p=S.p
 const el=$('arena-region')
 if(!el)return
 const practice=examples()
 if(S.arenaTab==='coach')el.innerHTML=defense()
 else if(S.arenaTab==='board')el.innerHTML=html`<div class="stack">
  <p class="note">${t('นับเฉพาะผลที่เซิร์ฟเวอร์เล่นซ้ำและลงนามแล้ว','Rankings use server-replayed, signed matches.')}</p>
  ${board.length?board.map(record).join(''):html`<div class="sheet stack mid"><h3>${t('ฤดูกาลใหม่เริ่มแล้ว','A new season')}</h3><p>${t('ยังไม่มีผลการแข่งขันที่ยืนยันแล้ว','No signed results on this board yet.')}</p>${button('go:arena',t('ประลอง','Challenge'),'gold','swords')}${button('go:proof:sample',t('KUB · ดูผลตัวอย่าง','KUB · Sample result'),'frost','kub')}</div>`}
  </div>`
 else el.innerHTML=html`<div class="stack">
  ${!p.defense.length&&!S.judge?html`<div class="sheet row"><b>${t('ตั้งแนวรับเพื่อเริ่มไต่อันดับ','Set your defense to rank up.')}</b>${button('go:arena:coach',t('ตั้งทีม','Set up'),'gold trim','shield')}</div>`:''}
  ${p.active?html`<div class="sheet stack"><p>${t('ศึกค้างอยู่กับทีม ','Open match against ')}${esc(p.active.other)}</p><div class="row">${button('resume-match',t('ประลองต่อ','Resume'),'grow gold','play')}${button('concede-confirm',t('ยอมแพ้','Concede'),'trim')}</div></div>`:''}
  <p class="note">${t('ส่งให้ครบ 5 ฉบับก่อน หมดเวลาใครส่งมากกว่าชนะ ถ้าเสมอให้ดูเวลาคุมกลางสะพาน ฝ่ายรับชนะถ้าเท่ากันอีก','First to 5 letters wins. On timeout, most letters wins, then time holding the bridge. An exact tie goes to the defender.')}</p>
  <p class="note">${S.judge?t('โหมดกรรมการใช้ทีมที่บันทึกไว้ ไม่คิดอันดับ','Judge demo uses saved teams without rating.'):t('แข่งกับทีมที่ผู้เล่นฝากไว้ นัดแรกต่อคู่ในแต่ละวันมีผลต่ออันดับ ซ้อมได้ไม่จำกัด','Fight saved defenses. Only the first match per opponent each day is rated. Unlimited practice.')}</p>
  ${players.length?html`<div class="rivals">${players.map(rival).join('')}</div>`:html`<div class="sheet mid">${S.lobbyLoading?t('กำลังหาเพื่อนร่วมประลอง…','Finding rivals…'):S.lobbyOffline?t('ออฟไลน์ · ซ้อมกับทีมฝึกได้','Offline · Training available'):t('ยังไม่มีแนวรับจากผู้เล่นอื่น แชร์รหัสเพื่อชวนเพื่อน','No other defenses yet. Invite a friend.')}</div>`}
  <h2 class="note">${t('ทีมฝึก · ไม่คิดอันดับ','Training · Unrated')}</h2>
  <div class="rivals">${practice.map(rival).join('')}</div></div>`
 afterPaint(el)
}
view('arena',(tab='duel')=>{
 S.arenaTab=tab;S.matchReturn=null
 const p=S.p
 S.style=p.style
 page(t('อารีนา','Arena'),html`<div class="content stack">
 <div class="route-lead"><div><small>${p.season} · ${t('ฤดูกาลละ 28 วัน','28-day season')}</small><h2>${S.judge?t('ทดลองประลอง','Demo arena'):rankName(p.rating)+' · '+fmt(p.rating)}</h2></div>
 <div>${t('ชนะ ','Wins ')}${p.seasonWins} / ${p.seasonMatches}</div></div>
 <div class="pill-toggle">${[['duel',t('ประลอง','Play')],['coach',t('แนวรับ','Defense')],['board',t('อันดับ','Ranks')]].map(([v,s])=>html`<button data-do="go:arena:${v}" class="${tab===v?'on':''}">${s}</button>`).join('')}</div>
 <div id="arena-region"></div></div>`,{theme:10,active:'modes',right:round('go:friends',t('เพื่อน','Friends'),'helper')})
 S.lobbyLoading=true;arenaData()
 if(tab==='coach')return
 const el=$('arena-region')
 const load=async()=>{
   try{
    if(!connected()&&!await sync())throw Error('offline')
    S.lobby=await request({op:'arena'});S.lobbyOffline=false
   }catch{S.lobbyOffline=true}
   finally{S.lobbyLoading=false;if(el.isConnected)arenaData()}
 }
 load()
})
on('style',key=>{
 S.style=key
 for(const el of root.querySelectorAll('[data-do^="style:"]'))el.setAttribute('aria-pressed',el.dataset.do==='style:'+key)
 sound.fx('bell')
})
on('publish',async()=>{
 const {team}=S.p
 await transact({type:'defense',ids:team,style:S.style})
 sound.fx('post');go('arena')
})
on('withdraw',async()=>{await transact({type:'withdraw'});arenaData()})
on('resume-match',()=>{
 const q=S.p.active
 if(!q)return
 q.config.defense.forEach(u=>{if(typeof u.id==='string')S.faces.set(u.id,u)})
 go('flight',{config:q.config,pid:q.pid})
})
on('concede-confirm',()=>confirm(t('ยอมแพ้นัดนี้','Concede this match'),t('หากเป็นนัดจัดอันดับ คะแนนจะลดลง','A rated match will count as a loss.'),'concede'))
on('concede',async()=>{
 const info=await transact({type:'concede',pid:S.p.active.pid})
 go('arena');toast(t('สิ้นสุดการประลอง','Match closed'))
})
on('duel',async id=>{
 const a=[...(S.lobby?.players||[]),...examples()].find(d=>d.id===id)
 if(!a)throw Error('expired')
 if(a.test||S.judge){
  const config={stage:routeFor({mode:'arena',id:0,tier:0},S.p,nowCalendar()),team:lineup(S.p),defense:a.defense,style:a.style,seed:81719}
  go('flight',{config,casual:true})
  return
 }
 if(S.p.active){execute('resume-match');return}
 if(!S.p.defense.length){go('arena','coach');toast(t('บันทึกแนวรับก่อนนัดแรก','Publish your defense first.'));return}
 await transact({type:'pair',id})
 execute('resume-match')
})
view('profile',()=>{
 S.matchReturn=null
 const p=S.p
 page(t('สมุดส่งสาร','Flight log'),html`<div class="content stack">
 ${guestTag()}
 <div class="sheet stack">
 <div class="row"><h3 id="link-state">${syncText()}</h3>${button('sync',t('ซิงก์','Sync'),'frost trim','replay')}</div>
 <p class="small muted" id="queue-note" ${S.busyNetwork?'':'hidden'}>${t('เครือข่ายนี้มีคนใช้พร้อมกันมาก ด่านเนื้อเรื่องเล่นต่อได้ เปลี่ยนเครือข่ายหรือกดซิงก์ภายหลัง','This network is busy. Continue the campaign. Switch networks or sync again later.')}</p>
 <div class="flight-stats">${badge('trophy',t('ชนะ ','Won ')+p.totals.wins)}${badge('post',fmt(p.totals.sent))}${badge('star',fmt(p.totalStars))}${badge('shield',p.totals.perfect)}</div>
 <div class="row">${button('go:friends',t('เพื่อน','Friends'),'grow','helper')}${button('go:album:0',t('โปสการ์ด','Letters'),'grow','post')}</div>
 ${button('passport:'+p.team[0],t('สมุดเดินทางของ','Flight book · ')+esc(tr(fromBook(p,p.team[0]).name)),'frost full','post')}
 <div class="row">${button('go:notary',t('คลังตรา KUB','KUB proofs'),'grow sea','kub')}${button('settings',t('ตั้งค่า','Settings'),'grow','gear')}</div>
 </div>
 <div class="sheet stack"><h3>${t('เก็บความคืบหน้า','Keep your progress')}</h3>
 ${S.judge?html`<p>${t('บัญชีทดลองรีเซ็ตทุกครั้งที่เข้า ไม่มีผลกับบัญชีจริง','This sandbox resets on entry and leaves your account intact.')}</p>${button('normal',t('กลับบัญชีจริง','Return to my account'),'gold','home')}`:html`<p class="small muted">${t('สร้างรหัสลับเพื่อเก็บทีมและเปิดต่อในเครื่องอื่น รหัสเพื่อนใช้เข้าสู่ระบบไม่ได้','Generate a private code to continue on another device. Friend codes cannot sign you in.')}</p>
 <div class="row">${button('backup',t('สร้างรหัส','New code'),'gold grow','lock')}${button('login',t('เข้าสู่ระบบ','Sign in'),'grow','team')}</div>`}
 <div class="row">${button('cache-now',t('เตรียมออฟไลน์','Offline pack'),'grow','download')}${S.install?button('install',t('ติดตั้ง','Install'),'grow frost','plus'):''}</div>
 <p id="file-count" class="small muted">${packLabel()}</p>
 </div>
 <div class="sheet stack"><div class="row"><h3>${t('เที่ยวบินล่าสุด','Recent flights')}</h3>${(S.judge?S.demoSaved:local('lastReplay',null))?button('watch:last',t('ดูซ้ำ','Replay'),'trim','play'):''}</div>
 ${!p.history.length?button('go:map',t('เริ่มออกบิน','Take flight'),'gold','send'):p.history.slice(0,12).map(h=>html`<div class="row history"><b>${tr(modes[h.mode])} ${h.mode==='campaign'?Math.floor(h.id/15)+1+'–'+(h.id%15+1)+' · '+tr(TIERS[h.tier??0]):h.mode==='arena'?'':tr(TIERS[h.tier??0])}</b> ${h.won?stars(h.stars):badge('close',t('แพ้','Lost'))} <small>${(h.time/30).toFixed(1)}s · ${fmt(h.score)}</small></div>`).join('')}</div>
 ${S.judge?'':button('judge',t('โหมดกรรมการ','Judge demo'),'violet','ticket')}
 ${button('go:title',t('หน้าปก','Title screen'),'','home')}
 </div>`,{theme:6,active:'home'})
 cacheMessage('cache-count')
})
on('backup',()=>confirm(t('สร้างรหัสเข้าสู่ระบบ','Generate a sign-in code'),t('รหัสเดิมจะใช้ไม่ได้อีก เก็บรหัสใหม่ไว้เป็นความลับ ใครมีรหัสนี้จะเปิดบัญชีของคุณได้','This invalidates the previous code. Keep the new code secret. Anyone with it can open your account.'),'recovery'))
on('recovery',async()=>{
 const {code}=await transact({type:'recover'})
 dialog(t('เก็บรหัสนี้ไว้คนเดียว','Keep this code private'),html`<code id="recovery-output" class="selectable break" dir="ltr">${esc(code)}</code>
 <p>${t('จดเก็บในที่ปลอดภัย รหัสนี้แสดงเพียงครั้งเดียว','Save it securely. This code is shown only once.')}</p>
 ${button('copy-code',t('คัดลอก','Copy'),'gold','copy')}${button('close',t('เก็บแล้ว','Saved'),'','check')}`)
})
on('copy-code',()=>copy($('recovery-output').textContent))
on('login',()=>{
 dialog(t('เข้าสู่ระบบ','Sign in'),html`<p>${t('จะสลับไปใช้บัญชีนี้ เก็บรหัสของบัญชีปัจจุบันไว้ก่อน','This switches accounts. Save the current account’s sign-in code first.')}</p>
 <input id="login-code" type="password" autocomplete="off" maxlength="90" placeholder="${t('รหัสลับ','Private code')}" aria-label="${t('รหัสลับ','Private code')}">
 ${button('signin',t('เข้าสู่ระบบ','Sign in'),'gold','lock')}`)
 $('login-code').addEventListener('keydown',e=>{if(e.key==='Enter')execute('signin')})
})
on('signin',async()=>{await signIn($('login-code').value);S.lobby=null;S.latest=null;save('lastReplay',null);go('home');toast(t('กลับมาแล้ว!','Welcome back!'))})
function packLabel(){
 const n=S.stored
 if(!('serviceWorker'in navigator))return t('โหมดนี้เก็บไฟล์ออฟไลน์ไม่ได้','Offline cache unavailable in this browser.')
 if(!n)return t('กดเตรียมออฟไลน์เพื่อบันทึกภาพ เพลง และเสียงทั้งหมด','Save all art and sound for offline play.')
 return (n.have===n.total?t('พร้อมออฟไลน์','Offline ready'):t('บันทึกแล้ว','Saved'))+' · '+n.have+' / '+n.total
}
export async function cacheMessage(name){
 if(!('serviceWorker'in navigator))return false
 try{
 const reg=await navigator.serviceWorker.getRegistration()
 const sw=reg?.active
 if(!sw)return false
 sw.postMessage(name)
 return true
 }catch{return false}
}
on('cache-now',async()=>{
 const ok=await cacheMessage('cache-all')
 toast(ok?t('กำลังเก็บไฟล์เกมไว้บนเครื่อง','Saving game files locally…'):t('ยังติดตั้งไม่เสร็จ ลองใหม่เมื่อออนไลน์','Installation is pending. Retry when online.'))
})
navigator.serviceWorker?.addEventListener('message',e=>{
 if(e.data?.type==='stored'){
   S.stored=e.data
   if($('file-count'))$('file-count').textContent=packLabel()
 }
})

