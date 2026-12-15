import {S,$,root,html,esc,t,tr,on,view,go,execute,sound,button,round,dialog,toast,close,badge,stars,fmt,afterPaint,local,save,handlers,oops,query} from './ui.js'
import {page,faceOf,unitLabel,confirm,syncText} from './shell.js'
import {walletSheet} from './market-view.js'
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
 <div class="row">${faceOf(fromBook(S.p,S.p.team[0]))}<div class="grow"><small>${t('รหัสเพื่อนของฉัน','My friend code')}</small><h2 class="selectable" id="my-id">${codeText(S.id)}</h2></div>${shareable()?round('copy-id',t('คัดลอกรหัส','Copy code'),'copy','frost'):''}${round('invite-leader',t('ให้เพื่อนยืมหัวหน้าทีม','Lend your Captain'),'share','gold')}</div>
 </div>`
const friendReturn=()=>S.matchReturn?'go:brief:'+S.matchReturn.join(':'):'go:home'
function friendRows(){
 const p=S.p
 const rows=p.friends.map(id=>S.links.find(u=>u.id===id)).filter(friendCard)
 if(!rows.length&&inviteCode()&&inviteCode()!==S.id)return ''
 if(!rows.length)return html`<article class="sheet stack mid"><h2>${t('เพิ่มเพื่อนคนแรก','Invite your first friend')}</h2>
 <p>${t('กรอกรหัสเพื่อน 10 ตัวเพื่อเทียบดาวกัน ในด่านเนื้อเรื่อง คุณเรียกหัวหน้าทีมของเพื่อนมาช่วยได้รอบละ 1 ครั้ง','Enter a friend’s 10-character code to compare stars. You can call their Captain once per Story battle.')}</p>
 ${button('invite-leader',t('ให้เพื่อนยืมหัวหน้าทีม','Lend your Captain'),'gold','share')}</article>`
 return [publicCard(p,S.id),...rows].map(c=>html`<article class="sheet friend-entry">
 <div class="flex">${faceOf(c.hero)}<div class="grow"><h3>${esc(tr(c.hero.name))} Lv.${Number(c.hero.level)}</h3><small>${esc(c.id)} ${c.id===S.id?t(' (ฉัน)',' (me)'):''}</small></div>${unitLabel(c.hero)}</div>
 <div class="row">${badge('star',fmt(c.stars))}${badge('team',fmt(c.crew))}${badge('tower',fmt(c.floor))}${badge('trophy',c.rating?fmt(c.rating):'—')}</div>
 ${c.id!==S.id?html`<div class="row">${button('helper:'+(p.helper===c.id?'':c.id),p.helper===c.id?t('คืนตัวละคร','Return'):t('ยืมตัวละคร','Borrow'),'grow '+(p.helper===c.id?'sea':'gold'),'helper')}${button('remove:'+c.id,t('ลบเพื่อน','Remove'),'trim','close')}</div>${button('go:duo:'+c.id,t('บุกบอสเป็นคู่','Raid together'),'frost trim full','swords')}`:''}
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
 const text=ready?(intro?t('ส่งมอสกับปิ๊ปลงสนามก่อน แล้วกด “ตัวช่วย” เพื่อเรียกหัวหน้าทีมของเพื่อน ใช้ได้รอบละ 1 ครั้ง','Deploy Moss and Pip first. Then tap Assist to call your friend’s Captain once per battle.')
  :t('ในด่านเนื้อเรื่อง กด “ตัวช่วย” เพื่อเรียกหัวหน้าทีมของเพื่อนมาได้รอบละ 1 ครั้ง','Tap Assist to call your friend’s Captain once per Story battle.'))
  :t('ยืมหัวหน้าทีมของเพื่อนมาช่วยในด่านเนื้อเรื่องได้รอบละ 1 ครั้ง','You can borrow this Captain once per Story battle.')
 return html`<article class="sheet loan-offer">
  <div class="loan-leader flex">${faceOf(u)}<div class="grow">
   <small>${ready?t('พร้อมช่วย','Ready to help'):t('คำชวนจาก','Invitation from')} ${codeText(c.id)}</small>
   <h2>${esc(tr(u.name))} <span>Lv.${Number(u.level)}</span></h2>
  </div></div>
  <p>${text}</p>
  ${ready?button('friend-flight:'+c.id,t('เริ่มด่าน ','Start stage ')+route,'gold','play','id="friend-flight"'):
    button('friend-accept',known?t('ยืมหัวหน้าทีม','Borrow Captain'):t('เพิ่มเพื่อนแล้วยืมตัว','Add friend & borrow'),'gold','helper')}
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
 if(id===S.id)return offer(html`<p class="sheet">${t('นี่คือลิงก์ของคุณ ส่งให้เพื่อนเปิดบนเครื่องของเขาได้เลย','This is your own invite. Share the link with a friend.')}</p>`)
 try{
  if(!connected())throw Error('offline')
  const {friends}=await request({op:'cards',ids:[id]},5500)
  if(!marker.isConnected||demo())return
  const card=friends?.find(c=>c.id===id&&friendCard(c))
  if(!card)return offer(html`<p class="sheet">${t('ไม่พบผู้เล่นคนนี้ ลองขอรหัสเพื่อนอีกครั้ง','Friend not found. Ask for a new invitation.')}</p>`)
  if(S.p.friends.includes(id)){rememberFriend(card);friendsReady(false)}
  offer(courierOffer(card))
 }catch{
  if(marker.isConnected)offer(html`<div class="sheet stack"><p>${t('เชื่อมต่ออินเทอร์เน็ตเพื่อดูหัวหน้าทีมของเพื่อน','Go online to see your friend’s Captain.')}</p>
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
 <p>${t('ออกจากโหมดทดลองก่อน จึงจะเพิ่มเพื่อนและยืมหัวหน้าทีมได้','Leave the demo to invite friends and borrow their Captains.')}</p>
 ${button('normal',t('กลับไปที่บัญชีของฉัน','Return to my account'),'gold','home')}</article>`
 page(t('เพื่อน','Friends'),html`<div class="content stack">
 ${demo()?normal:html`<div id="friend-offer" role="status">${inviteCode()?reading():query.has('friend')?html`<p class="sheet">${t('ลิงก์ชวนไม่ถูกต้อง ลองขอรหัสเพื่อน 10 ตัว','Invalid invitation. Ask for a 10-character friend code.')}</p>`:''}</div>
 <div id="friend-tag"></div>
 <div class="sheet stack"><div class="row"><input id="friend-id" class="grow" type="text" maxlength="13" placeholder="${t('รหัสเพื่อน 10 ตัว','Friend code')}" aria-label="${t('รหัสเพื่อน','Friend code')}" autocapitalize="characters" autocomplete="off">${button('friend-add',t('เพิ่ม','Add'),'gold','plus')}</div>
 <p class="small muted">${t('แชร์ได้เฉพาะรหัสเพื่อน เก็บรหัสเข้าสู่ระบบไว้คนเดียว','Use a 10-character friend code. Keep sign-in codes private.')}</p></div>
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
 counter:[t('แก้ทาง','Counter'),t('เลือกตัวละครที่ได้เปรียบคู่แข่ง','Deploy couriers to counter enemy roles.')],
 rush:[t('บุกเร็ว','Rush'),t('ส่งตัวที่วิ่งเร็วไปทำแต้มก่อน','Lead with runners and score early.')],
 hold:[t('ตั้งรับ','Hold'),t('ใช้ตัวที่ทนทานคุมสะพาน','Use guards to hold the bridge.')]
})
const rankName=n=>n>=1550?t('ปีกทอง','Gold wing'):n>=1250?t('เหยี่ยว','Falcon'):n>=1050?t('นกนางแอ่น','Swallow'):t('นกกระจอก','Sparrow')
function defense(){
 const p=S.p,has=p.defense.length===5
 return html`<section class="stack">
 <article class="sheet stack">
 <div class="row"><h2>${t('ทีมป้องกันของฉัน','My defense team')}</h2>${has?badge('check',t('เผยแพร่แล้ว','Active'),'light'):badge('info',t('ส่วนตัว','Private'))}</div>
 ${has?html`<div class="rival-team">${lineup(p,p.defense).map(u=>faceOf(u)).join('')}</div>
 <p class="small">${t('แผน','Strategy')} ${strategies()[p.style][0]}</p>`:''}
 <p>${t('เลือกแผนให้ AI เล่นแทนเมื่อมีคนมาท้าแข่ง พอบันทึกแล้ว ผู้เล่นอื่นจะเห็นทีมนี้และรหัสเพื่อนของคุณ','Pick a strategy for the AI to use when others challenge you. Saving makes your team and friend code visible to other players.')}</p>
 <div class="strategy-select">${Object.entries(strategies()).map(([k,[name,desc]])=>html`<button aria-pressed="${k===S.style}" data-do="style:${k}"><b>${name}</b><small>${desc}</small></button>`).join('')}</div>
 ${button('publish',S.judge?t('ลองตั้งทีมป้องกัน','Try defense setup'):t('ตั้งเป็นทีมป้องกัน','Set defense team'),'gold','shield')}
 ${has?button('withdraw',t('ซ่อนทีมป้องกัน','Hide defense'),'','lock'):''}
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
 <div class="row"><b>${a.test?t('ทีมฝึก ','Practice team ')+a.id.slice(-2):esc(a.id)}</b>
 ${badge('trophy',a.test?'—':fmt(a.rating||1000))}
 <small>${strategies()[a.style][0]}</small></div>
 <div class="rival-team">${a.defense.map(u=>faceOf(u)).join('')}</div>
 <div class="row"><small>${t('พลังทีม ','Power ')}${fmt(teamPower(a.defense))}</small>
 ${button('duel:'+a.id,a.test||S.judge?t('ซ้อม','Practice'):S.p.daily['versus'+a.id]?t('ประลองซ้ำ','Rematch'):t('ประลอง','Challenge'),'gold trim','swords')}</div>
 </article>`
const record=(c,i)=>html`<article class="sheet row standing">
 <b class="rank-num">${i+1}</b>${faceOf(c.hero)}<div class="grow"><b>${esc(c.id)}</b><p class="small">${c.wins}/${c.matches} ${rankName(c.rating)}</p></div>${badge('trophy',fmt(c.rating))}${c.pid?round('go:proof:'+c.pid,t('ตรวจผล','Verify'),'kub','frost'):''}
 </article>`
function arenaData(){
 const {players=[],board=[]}=S.lobby||{},p=S.p
 const el=$('arena-region')
 if(!el)return
 const practice=examples()
 if(S.arenaTab==='coach')el.innerHTML=defense()
 else if(S.arenaTab==='board')el.innerHTML=html`<div class="stack">
  <p class="note">${t('นับเฉพาะนัดที่เกมตรวจสอบและยืนยันผลแล้ว','Only matches verified by the server count toward rankings.')}</p>
  ${board.length?board.map(record).join(''):html`<div class="sheet stack mid"><h3>${t('ฤดูกาลใหม่เริ่มแล้ว','A new season')}</h3><p>${t('ยังไม่มีผลการแข่งขันที่ยืนยันแล้ว','No verified matches yet.')}</p>${button('go:arena',t('ประลอง','Challenge'),'gold','swords')}${button('go:proof:sample',t('ดูตัวอย่างใบรับรอง KUB','Sample match record'),'frost','kub')}</div>`}
  </div>`
 else el.innerHTML=html`<div class="stack">
  ${!p.defense.length&&!S.judge?html`<div class="sheet row"><b>${t('ตั้งทีมป้องกันก่อนแข่งจัดอันดับ','Set a defense team to play ranked matches.')}</b>${button('go:arena:coach',t('ตั้งทีม','Set up'),'gold trim','shield')}</div>`:''}
  ${p.active?html`<div class="sheet stack"><p>${t('แข่งต่อกับทีม ','Unfinished match against ')}${esc(p.active.other)}</p><div class="row">${button('resume-match',t('ประลองต่อ','Resume'),'grow gold','play')}${button('concede-confirm',t('ยอมแพ้','Concede'),'trim')}</div></div>`:''}
  <p class="note">${t('ใครส่งครบ 5 ฉบับก่อนชนะ ถ้าหมดเวลา ทีมที่ส่งได้มากกว่าชนะ ถ้าแต้มเท่ากันให้ดูว่าใครคุมสะพานนานกว่า ถ้ายังเสมอ ฝ่ายป้องกันชนะ','Deliver 5 letters first to win. When time runs out, the team with more deliveries wins. A tie goes to whoever held the bridge longer, then to the defender.')}</p>
  <p class="note">${S.judge?t('โหมดกรรมการใช้ทีมที่บันทึกไว้ ไม่คิดอันดับ','Demo matches use saved teams and don’t affect your rank.'):t('แข่งกับทีมป้องกันของผู้เล่นอื่น คิดอันดับเฉพาะนัดแรกที่เจอคู่แข่งแต่ละคนในวันนั้น ซ้อมได้ไม่จำกัด','Only your first match against each opponent each day counts toward your rank. Practice as often as you like.')}</p>
  ${players.length?html`<div class="rivals">${players.map(rival).join('')}</div>`:html`<div class="sheet mid">${S.lobbyLoading?t('กำลังหาคู่แข่ง…','Finding rivals…'):S.lobbyOffline?t('ออฟไลน์ ยังซ้อมได้','You’re offline. You can still practice.'):t('ยังไม่มีคู่แข่ง แชร์รหัสชวนเพื่อน','No rivals yet. Invite a friend.')}</div>`}
  <h2 class="note">${t('ทีมสำหรับซ้อม ไม่คิดอันดับ','Unrated practice')}</h2>
  <div class="rivals">${practice.map(rival).join('')}</div></div>`
 afterPaint(el)
}
view('arena',(tab='duel')=>{
 S.arenaTab=tab;S.matchReturn=null
 const p=S.p
 S.style=p.style
 page(t('ประลอง','Arena'),html`<div class="content stack">
 <div class="route-lead"><div><small>${p.season} ${t('ฤดูกาลละ 28 วัน','28-day season')}</small><h2>${S.judge?t('ลองแข่ง','Arena demo'):rankName(p.rating)+' '+fmt(p.rating)}</h2></div>
 <div>${t('ชนะ ','Wins ')}${p.seasonWins} / ${p.seasonMatches}</div></div>
 <div class="pill-toggle">${[['duel',t('ประลอง','Play')],['coach',t('ทีมป้องกัน','Defense')],['board',t('อันดับ','Ranks')]].map(([v,s])=>html`<button data-do="go:arena:${v}" class="${tab===v?'on':''}">${s}</button>`).join('')}</div>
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
 if(!S.p.defense.length){go('arena','coach');toast(t('ตั้งทีมป้องกันก่อนแข่งนัดแรก','Set a defense team before your first match.'));return}
 await transact({type:'pair',id})
 execute('resume-match')
})
// The profile keeps what a player sets up: friend code, wallet and settings.
// Progress, saves and match history sit one tap away on the statistics page.
const profileAccount=()=>guestTag()+walletSheet(S.p)
// The first open can finish after the page appears. Replace just the saved
// account details, keeping any wallet address being typed in the popup.
on('sync-profile',()=>{
 const account=$('profile-account')
 if(!account)return
 account.innerHTML=profileAccount()
 afterPaint(account)
})
view('profile',()=>{
 S.matchReturn=null
 page(t('บัญชีของฉัน','My account'),html`<div class="content stack">
 <div id="profile-account" class="stack">${profileAccount()}</div>
 <div class="row">${button('go:stats',t('ดูสถิติ','Stats'),'gold grow','trophy')}${button('settings',t('ตั้งค่า','Settings'),'grow','gear')}</div>
 ${button('go:title',t('กลับหน้าแรก','Title screen'),'','home')}
 </div>`,{theme:6,active:'home'})
})
view('stats',()=>{
 S.matchReturn=null
 const p=S.p
 page(t('สถิติ','Statistics'),html`<div class="content stack">
 <div class="sheet stack">
 <div class="row"><h3 id="link-state">${syncText()}</h3>${button('sync',t('ซิงก์','Sync'),'frost trim','replay')}</div>
 <p class="small muted" id="queue-note" ${S.busyNetwork?'':'hidden'}>${t('มีคนใช้เครือข่ายนี้มาก ลองเปลี่ยนเครือข่ายหรือกดซิงก์อีกครั้งภายหลัง ระหว่างนี้ยังเล่นด่านเนื้อเรื่องได้','This network is busy. You can keep playing Story. Switch networks or tap Sync later.')}</p>
 <div class="flight-stats">${badge('trophy',t('ชนะ ','Won ')+p.totals.wins)}${badge('post',fmt(p.totals.sent))}${badge('star',fmt(p.totalStars))}${badge('shield',p.totals.perfect)}</div>
 <div class="row">${button('go:friends',t('เพื่อน','Friends'),'grow','helper')}${button('go:album:0',t('โปสการ์ด','Postcards'),'grow','post')}</div>
 ${button('passport:'+p.team[0],t('สมุดเดินทางของ','Travel journal for ')+esc(tr(fromBook(p,p.team[0]).name)),'frost full','post')}
 ${button('go:notary',t('ประวัติ KUB','KUB records'),'sea full','kub')}
 </div>
 <div class="sheet stack"><h3>${t('บันทึกเกมไว้เล่นต่อ','Play on another device')}</h3>
 ${S.judge?html`<p>${t('โหมดทดลองเริ่มใหม่ทุกครั้งที่เปิด ทีมในบัญชีของคุณจะยังอยู่เหมือนเดิม','The demo starts fresh every time. Your own team stays safe.')}</p>${button('normal',t('กลับไปที่บัญชีของฉัน','Return to my account'),'gold','home')}`:html`<p class="small muted">${t('สร้างรหัสลับไว้เข้าสู่ระบบบนเครื่องอื่น รหัสเพื่อนใช้แทนไม่ได้','Create a private sign-in code to keep playing on another device. Your friend code won’t work for this.')}</p>
 <div class="row">${button('backup',t('สร้างรหัสลับ','Create code'),'gold grow','lock')}${button('login',t('เข้าสู่ระบบ','Sign in'),'grow','team')}</div>`}
 <div class="row">${button('cache-now',t('โหลดไว้เล่นออฟไลน์','Download for offline play'),'grow','download')}${S.install?button('install',t('ติดตั้ง','Install'),'grow frost','plus'):''}</div>
 <p id="file-count" class="small muted">${packLabel()}</p>
 </div>
 <div class="sheet stack"><div class="row"><h3>${t('ประวัติการเล่น','Recent matches')}</h3>${(S.judge?S.demoSaved:local('lastReplay',null))?button('watch:last',t('ดูรีเพลย์','Replay'),'trim','play'):''}</div>
 ${!p.history.length?button('go:map',t('เลือกด่าน','Choose stage'),'gold','send'):p.history.slice(0,12).map(h=>html`<div class="row history"><b>${tr(modes[h.mode])} ${h.mode==='campaign'?Math.floor(h.id/15)+1+'–'+(h.id%15+1)+' '+tr(TIERS[h.tier??0]):h.mode==='arena'?'':tr(TIERS[h.tier??0])}</b> ${h.won?stars(h.stars):badge('close',t('แพ้','Lost'))} <small>${(h.time/30).toFixed(1)}s ${fmt(h.score)}</small></div>`).join('')}</div>
 ${S.judge?'':button('judge',t('โหมดกรรมการ','Try demo'),'violet','ticket')}
 </div>`,{theme:6,active:'home',back:'go:profile'})
 cacheMessage('cache-count')
})
on('backup',()=>confirm(t('สร้างรหัสลับสำหรับเข้าสู่ระบบ','Create a sign-in code'),t('รหัสเดิมจะใช้ไม่ได้อีก เก็บรหัสใหม่ไว้เป็นความลับ ใครมีรหัสนี้จะเปิดบัญชีของคุณได้','Your old code will stop working. Keep the new one private. Anyone with it can access your account.'),'recovery'))
on('recovery',async()=>{
 const {code}=await transact({type:'recover'})
 dialog(t('ห้ามแชร์รหัสนี้กับใคร','Keep this code private'),html`<code id="recovery-output" class="selectable break" dir="ltr">${esc(code)}</code>
 <p>${t('รหัสนี้จะแสดงครั้งเดียว จดเก็บไว้ในที่ปลอดภัย','Save it securely. This code is shown only once.')}</p>
 ${button('copy-code',t('คัดลอก','Copy'),'gold','copy')}${button('close',t('เก็บแล้ว','Saved'),'','check')}`)
})
on('copy-code',()=>copy($('recovery-output').textContent))
on('login',()=>{
 dialog(t('เข้าสู่ระบบ','Sign in'),html`<p>${t('การเข้าสู่ระบบจะเปลี่ยนบัญชีที่ใช้อยู่ กรุณาเก็บรหัสของบัญชีเดิมไว้ก่อน','This switches accounts. Save the current account’s sign-in code first.')}</p>
 <input id="login-code" type="password" autocomplete="off" maxlength="90" placeholder="${t('รหัสลับ','Sign-in code')}" aria-label="${t('รหัสลับ','Sign-in code')}">
 ${button('signin',t('เข้าสู่ระบบ','Sign in'),'gold','lock')}`)
 $('login-code').addEventListener('keydown',e=>{if(e.key==='Enter')execute('signin')})
})
on('signin',async()=>{await signIn($('login-code').value);S.lobby=null;S.latest=null;save('lastReplay',null);go('home');toast(t('กลับมาแล้ว!','Welcome back!'))})
function packLabel(){
 const n=S.stored
 if(!('serviceWorker'in navigator))return t('เบราว์เซอร์นี้ยังบันทึกเกมไว้เล่นออฟไลน์ไม่ได้','This browser doesn’t support offline play.')
 if(!n)return t('ดาวน์โหลดภาพ เพลง และเสียงเก็บไว้ในเครื่องเพื่อเล่นโดยไม่ต้องต่อเน็ต','Save images, music and sound on this device.')
 return (n.have===n.total?t('พร้อมเล่นออฟไลน์','Ready to play offline'):t('บันทึกแล้ว','Saved'))+' '+n.have+' / '+n.total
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
 toast(ok?t('กำลังดาวน์โหลดไฟล์เกม','Downloading game files…'):t('ดาวน์โหลดยังไม่เสร็จ ลองใหม่เมื่อมีอินเทอร์เน็ต','Download incomplete. Go online and try again.'))
})
navigator.serviceWorker?.addEventListener('message',e=>{
 if(e.data?.type==='stored'){
   S.stored=e.data
   if($('file-count'))$('file-count').textContent=packLabel()
 }
})
