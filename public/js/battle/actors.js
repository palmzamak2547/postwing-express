import {talentFactor,rankFactor} from './training.js'
import { HZ, text } from './catalog.js'
import { ENEMIES, BOSSES } from './world.js'
import { FIELD, CAP, clamp, alive, seconds, quantize, pose, emit, random, ready, cooldown, recoverEnergy, accelerate, unitsOnSide } from './state.js'

// Actors are recycled after the full knock-out pose. Target UIDs let a delayed hit
// distinguish a reused actor slot from the original courier.
function actor(g,source,side,boost,boss,elite,owner,x) {
  const skill=source.skill??source.trait
  const lead=owner?.lead
  const hp=Math.max(1,Math.round(source.hp*boost*(lead==='guard'?1.12:1)))
  const rank=clamp(source.rank||1,1,10)
  const potency=talentFactor(rank,source.evolved)
  const uid=++g.uid
  const fx=owner?[]:source.fx
  const fly=!owner&&!!source.fly
  const periodTick=seconds(source.period)
  const u=g.free.pop()||{}
  Object.assign(u,{
    uid,id:source.id,role:source.role,side,boss,elite,fly,source,owner,fx,skill,
    rank,evolved:!!source.evolved,potency,phase:1,level:source.level||1,kind:source.kind??source.role,
    x,prevX:x,hp,maxHp:hp,atk:Math.max(1,Math.round(source.atk*boost*(lead==='area'?1.1:1)*rankFactor(rank))),
    speed:source.speed*(lead==='runner'?1.1:1),range:Math.round(source.range*(lead==='ace'?1.12:1)),
    periodTick,state:'spawn',sinceTick:g.tick,spawnTick:g.tick,hit:0,cast:0,windup:0,life:0,walk:0,
    recover:0,attackWait:0,target:null,targetUid:0,attackCount:0,damageTaken:0,contacts:0,
    sent:false,used:false,midway:false,vowed:false,healer:source.role==='medic'||fx.includes('mend'),
    pierce:skill==='pierce'||source.role==='trick',canAir:source.role==='ace'||skill==='dive',
    shield:0,armor:fx.includes('armor'),protect:0,root:0,slow:0,haste:0,mark:0,fire:0,burn:0,veil:0,
    jump:0,recoil:0,airTimer:0,fury:0,escortUid:0,
    variant:(random(g)%7)-3,trail:uid%3,
    // Bot and PVP deployments resolve through this same actor path.
    spawnWait:boss?11:7
  })
  if(skill==='ward')u.shield=Math.round(hp*.4*potency)
  if(fx.includes('barrier'))u.shield+=Math.round(hp*.34)
  if(fx.includes('veil'))u.veil=seconds(2.6)
  if(source.role==='guard')u.shield+=Math.round(hp*.10)
  if(boss && source.id===15)u.shield+=Math.round(hp*.12)
  g.units.push(u)
  emit(g,'spawn',u,u.hp,-1,{elite,fly})
  return u
}

const TIER_STRENGTH=[1,1.03,1.065]
export function enemy(g,id,elite=false,boss=false,x=FIELD,reduced=1) {
  if(!boss&&unitsOnSide(g,-1)>=CAP)return null
  const source=boss?BOSSES[id]:ENEMIES[id]
  const s=g.stage
  let boost=s.power*s.pressure*TIER_STRENGTH[s.tier]*(1-.15*g.relief)
  if(!s.active)boost*=.79+.013*s.index
  if(elite)boost*=1.38
  if(s.intro)boost=boss?.32:.62
  const u=actor(g,source,-1,boost*reduced,boss,elite,null,x)
  if(g.relief)u.atk=Math.max(1,Math.round(u.atk*(1-.2*g.relief)))
  if(boss){
    if(s.intro)u.hp=u.maxHp=475
    if(s.mode==='raid'){
      u.hp=u.maxHp=Math.round(u.hp*2.4)
      u.atk=Math.round(u.atk*1.15)
    }
    g.boss=u
    g.bossDead=false
    const wait=s.intro?seconds(2.9):seconds(2.5)
    g.nextWarnTick=Math.min(g.nextWarnTick,g.tick+wait)
  }
  if(elite)u.shield+=Math.round(u.maxHp*.2)
  return u
}

export function heal(g,u,amount,from) {
  if(!alive(u))return 0
  if(g.stage.rule==='frost'&&u.slow>0)u.slow=0
  const extra=u.owner?.bonds[0]&&u.role==='guard'?1.35:1
  // A broken phase stays broken. Healing preserves the current health segment.
  const ceiling=u.boss?Math.ceil(u.maxHp*(4-u.phase)/3):u.maxHp
  const actual=Math.min(ceiling-u.hp,Math.round(amount*extra*(g.enraged?.66:1)))
  if(actual<=0)return 0
  u.hp+=actual
  if(u.side===1)g.stats.healing+=actual
  emit(g,'heal',u,actual,-1,{from:from?.uid??0})
  return actual
}
export function repair(g,amount) {
  if(g.enemy || amount<=0 || g.hp<=0)return
  const points=Math.min(g.maxHp-g.hp,Math.round(amount))
  if(points<=0)return
  g.hp+=points
  emit(g,'heal',null,points)
}
export function knock(u,amount) {
  if(!alive(u))return
  const force=amount*(u.boss?.24:u.elite?.58:1)
  u.recoil=clamp(u.recoil+force,0,160)
}
export function deploy(g,k,s=g) {
  if(!ready(g,k,s))return false
  const side=s===g?1:-1
  const spec=k===5?g.helper:s.team[k]
  if(k===5)g.usedHelper=true
  else {
    s.energy-=spec.cost
    s.wait[k]=s.total[k]=cooldown(s,k)
    if(side===1)g.stats.energySpent+=spec.cost
  }
  const u=actor(g,spec,side,1,false,false,s,side===1?0:FIELD)
  if(side===1) {
    const c=g.commander
    c.roles[spec.role]++
    c.streak=c.last===k?c.streak+1:1
    c.last=k
    c.lastSpawn=g.tick
    c.calls++
    if(g.tick<seconds(7))c.early++
    g.stats.deploys++
    if(g.stats.firstDeploy<0)g.stats.firstDeploy=g.tick
  }
  const p=u.potency
  switch(u.skill) {
    case 'taiko':
      for(const a of g.units)if(a.side===side&&a!==u)a.haste=Math.max(a.haste,seconds(3*p))
      break
    case 'rivet':
      if(side===1)repair(g,Math.round(g.maxHp*.052*p))
      if(g.enemy)u.shield+=Math.round(u.maxHp*.32*p)
      break
    case 'zip':accelerate(s,.08*p);break
    case 'pulse':for(const a of g.units)if(a.side!==side)knock(a,44*p);break
    case 'bell':for(const a of g.units)if(a.side===side){a.root=0;a.slow=0;a.fire=0}break
    case 'ward':break
    default:return true
  }
  emit(g,'talent',u)
  return true
}
function finalStance(g,u){
  const next=()=>Math.min(FIELD,u.x+90)
  const wing=(id=u.source.escort,scale=.74)=>enemy(g,id,false,false,next(),scale)
  const ward=part=>{u.shield+=Math.round(u.maxHp*part)}
  switch(u.id){
    case 0:u.haste=seconds(3);break
    case 1:wing(5,.7);wing(5,.62);break
    case 2:u.armor=true;break
    case 3:u.veil=seconds(1.5);break
    case 4:ward(.12);u.fx=['drain','slow'];break
    case 5:for(const v of g.units)if(v.side<0&&v!==u)heal(g,v,v.maxHp*.45,u);break
    case 6:u.jump=seconds(.46);break
    case 7:u.periodTick=Math.round(u.periodTick*.75);break
    case 8:wing(41);break
    case 9:u.range+=35;u.fx=['splash','slow'];break
    case 10:knock(u,150);ward(.08);break
    case 11:ward(.14);break
    case 12:ward(.055+.001*Math.min(110,g.energy));break
    case 13:u.fx=['burn','renew'];break
    case 14:wing(14,.61);u.range+=45;break
    case 15:u.armor=false;ward(.15);u.haste=seconds(4);break
    case 16:u.fly=true;u.airTimer=seconds(3.5);break
    case 17:wing(g.commander.memory??u.source.escort);break
  }
}
export function unseal(g,u) {
  if(!alive(u)||!u.boss||!u.escortUid)return
  u.escortUid=0
  u.shield=0
  u.mark=Math.max(u.mark,seconds(3.6))
  emit(g,'phase',u,5,-1,{label:text('เกราะแตก! บุกเลย!','Ward broken! Push!')})
}
export function updatePhase(g,u) {
  const phase=u.hp*3<u.maxHp?3:u.hp*3<2*u.maxHp?2:1
  if(phase<=u.phase)return
  u.phase=phase
  const escort=ENEMIES[u.source.escort]
  const label=g.stage.intro?text('ดุ๊กเร่งฝีเท้า','Duke revs up'):phase===2?
    text('เรียก'+escort.name.th,'Calls '+escort.name.en):u.source.stance
  emit(g,'phase',u,phase,-1,{label})
  if(!g.stage.intro){
    if(phase===3)finalStance(g,u)
    if(phase===2 || g.stage.bossWard){
      const support=enemy(g,u.source.escort,!!g.stage.bossWard,false,Math.min(FIELD,u.x+85),phase===2?.82:1)
      if(support && g.stage.bossWard) {
        u.escortUid=support.uid
        u.shield+=Math.round(g.stage.bossWard*u.maxHp)
        emit(g,'talent',support,u.shield,-1,{target:u.uid,tx:u.x,cast:9,heal:true})
      }
    }
  }
  if(!g.warning)g.nextWarnTick=Math.max(g.lastWarnTick+seconds(5.7),Math.min(g.nextWarnTick,g.tick+seconds(1.8)))
}
function knockout(g,u,source) {
  u.hp=0
  u.cast=0
  u.life=15
  u.target=null
  pose(g,u,'ko')
  emit(g,'ko',u)
  if(u.side===1)g.stats.lost++
  else g.stats.kills++
  if(u.uid===g.boss?.escortUid)unseal(g,g.boss)
  if(source?.skill==='harvest' && source.owner)recoverEnergy(source.owner,5*source.potency)
  if(u.boss){
    g.bossDead=true
    g.boss=null
    if(g.warning?.uid===u.uid)g.warning=null
    g.nextWarnTick=g.stage.active?g.tick+seconds(7):g.nextStamp?g.tick+seconds(3):Infinity
    g.echoTick=0
  }
  if(u.skill==='mender')for(const a of g.units)if(a.side===u.side&&alive(a))heal(g,a,a.maxHp*.16*u.potency,u)
  for(const a of g.units)if(a.side===u.side && a.skill==='rally' && Math.abs(a.x-u.x)<200)a.fury=seconds(4*a.potency)
  if(u.fx.includes('split')){
    const x=u.x
    enemy(g,0,false,false,x,.88)
    enemy(g,0,false,false,Math.min(FIELD,x+34),.81)
  }
}
export function damage(g,u,amount,source=null,kind='hit') {
  if(!alive(u)||amount<=0)return 0
  const p=u.potency
  let multiplier=1
  if(u.owner && u.owner.shelterTick>g.tick)multiplier*=.26
  if(u.role==='guard')multiplier*=.91
  if(u.skill==='moss')multiplier*=1-.3*p
  if(u.protect)multiplier*=1-u.protect
  if(u.mark)multiplier*=1.24
  if(u.armor&&!source?.pierce)multiplier*=.50
  if(g.stage.rule==='dawn' && !u.owner && (g.tick%600)<300 && !source?.pierce)multiplier*=.84
  let hit=Math.max(1,Math.round(amount*multiplier))
  if(u.shield>0){
    const absorbed=Math.min(u.shield,source?.pierce?Math.floor(hit*.22):hit)
    u.shield=Math.max(0,u.shield-(source?.pierce?hit*2:absorbed))
    hit-=absorbed
  }
  if(hit>0 && u.skill==='vow' && !u.vowed && hit>=u.hp) {
    u.vowed=true
    hit=u.hp-1
    u.shield+=Math.round(u.maxHp*.23*p)
    emit(g,'talent',u)
  }
  hit=Math.min(u.hp,hit)
  u.hp-=hit
  u.damageTaken+=hit
  u.hit=5
  if(u.side===-1)g.stats.damage+=hit
  if(source&&kind==='hit'){
    u.contacts++
    if(g.stage.rule==='frost'&&u.owner&&u.contacts%3===0)u.slow=Math.max(u.slow,seconds(2))
  }
  emit(g,'hit',u,hit,-1,{from:source?.uid??0,kind})
  if(!u.hp)knockout(g,u,source)
  else {
    if(u.boss)updatePhase(g,u)
    if(u.cast===0&&u.recover===0&&u.state!=='spawn')pose(g,u,'hit')
  }
  if(source&&kind==='hit'&&alive(source) && (u.skill==='thorn'||u.fx.includes('thorn')) && hit>0)
    damage(g,source,hit*(u.owner?.29*p:.15),null,'return')
  return hit
}
export function baseHit(g,u,amount,kind='direct') {
  if(g.enemy || g.hp<=0)return
  const points=Math.min(g.hp,Math.max(1,Math.round(amount*(g.shelterTick>g.tick?.23:1))))
  g.hp-=points
  const stats=g.stats
  stats.baseDamage+=points
  stats.lastHit=g.tick
  if(stats.firstHit<0)stats.firstHit=g.tick
  if(kind==='direct') {
    stats.breaches++
    if(u?.fly)stats.air+=points
  } else stats.warningHits+=points
  emit(g,'base',null,points,-1,{from:u?.uid??0,kind})
}

function deliver(g,u) {
  const team=u.owner
  const first=team.delivered===0
  const express=g.stage.urgent&&u.role==='runner'
  const value=Math.min(g.target-team.delivered,1+(u.skill==='beacon'&&first?1:0)+(express?1:0))
  if(value<=0)return
  team.delivered+=value
  u.sent=true
  u.life=14
  pose(g,u,'victory')
  if(u.side===1) {
    g.seal=g.target-team.delivered
    g.lastCarrier=u.source
    g.mailLog.push({tick:g.tick,carrier:u.source,count:value})
    if(first)g.stats.firstDelivery=g.tick
  } else g.hp=g.target-team.delivered
  emit(g,'deliver',u,value)
  const p=u.potency
  if(u.skill==='kibo')recoverEnergy(team,12*p)
  if(u.skill==='surge')accelerate(team,.19*p)
  if(u.skill==='relay'||g.stage.rule==='parade')for(const a of g.units)if(a.side===u.side)a.haste=seconds((u.skill==='relay'?4:2)*p)
  if(u.skill==='parcel')for(const a of g.units)if(a.side===u.side)a.shield=Math.min(a.maxHp,a.shield+Math.round(a.maxHp*.18*p))
}

export function move(g,u) {
  let next=u.x
  let striding=false
  if(u.recoil>.5){
    const delta=u.recoil*.27+1
    next-=u.side*delta
    u.recoil=Math.max(0,u.recoil-delta)
  }
  if((u.state==='move'||u.jump>0) && u.root===0 && u.recoil<.5) {
    const age=g.tick-u.spawnTick
    const ally=!!u.owner
    let speed=u.speed
    if(u.skill==='pip'&&age<seconds(4))speed*=1+.4*u.potency
    if(u.skill==='dash'&&u.attackCount>0&&u.attackWait>0)speed*=1+.55*u.potency
    if(u.fx.includes('dash')&&age<seconds(2.5))speed*=1.55
    if(u.fx.includes('pack')&&g.enemyCount>=3)speed*=1.21
    if(u.haste)speed*=1.33
    if(u.slow)speed*=.5
    if(u.jump>0)speed*=2.5
    if(u.role==='runner'&&(u.side===1?u.x>500:u.x<500))speed*=1.18
    if(g.enraged&&(!ally||g.enemy))speed*=1.28
    switch(g.stage.rule) {
      case 'sun':if(ally&&u.midway)speed*=1.15;break
      case 'tide':if(!u.fly&&u.x>350&&u.x<650)speed*=.72;break
      case 'wind':if(g.tick%240>=117)speed*=u.fly?1.32:ally&&u.role!=='runner'?.74:1;break
      case 'sap':if(ally&&u.hp*2<u.maxHp)speed*=.55;break
      case 'parade':if(u.fly)speed*=1.28;break
      case 'orbit':if(!u.fly&&Math.abs(u.x-500)<230)speed*=(u.x-500)*u.side<0?1.45:.64;break
      case 'dawn':if(!ally&&g.tick%600>=300)speed*=1.25;break
    }
    striding=true
    next+=speed/HZ*u.side
  }
  u.x=quantize(clamp(next,0,FIELD))
  if(striding){
    const distance=(u.x-u.prevX)*u.side
    if(distance>0)u.walk+=distance
    else if(u.x===0||u.x===FIELD)pose(g,u,'idle')
  }
  if(!u.midway && (u.x-500)*u.side>=0) {
    u.midway=true
    if(u.owner?.bonds[1]&&u.role==='runner')u.shield+=Math.round(u.maxHp*.2)
    if(!u.owner&&g.stage.rule==='reef')u.shield+=Math.round(u.maxHp*.27)
  }
  if(u.owner&&alive(u)&&((u.side===1&&u.x>=FIELD)||(u.side===-1&&u.x<=0)))deliver(g,u)
}
