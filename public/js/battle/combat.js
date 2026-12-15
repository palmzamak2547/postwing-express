import { HZ } from './catalog.js'
import { alive, seconds, clamp, pose, emit, recoverEnergy } from './state.js'
import { baseHit, damage, heal, move, knock } from './actors.js'

export function lineState(g) {
  let blue=0,red=0,front=0,back=1000
  const tick=g.tick
  for(const u of g.units){
    if(!alive(u))continue
    if(u.side===1){
      blue++
      if(u.x>front)front=u.x
    } else {
      red++
      if(!u.fly&&u.x<back)back=u.x
    }
    u.protect=0
  }
  g.allyCount=blue
  g.enemyCount=red
  g.front=front
  g.back=back
  g.stats.peak=Math.max(g.stats.peak,blue+red)
  g.bridge=front>490&&back>490
  if(g.enemy){
    g.enemy.bridge=back<500&&front<500
    g.bridge=front>=500&&back>=500
    if(g.enemy.bridge)g.enemy.held++
  }
  if(g.bridge)g.held++
  for(const u of g.units){
    if(!alive(u))continue
    if(u.role==='guard'||u.skill==='clover'){
      const clover=u.skill==='clover'
      const range=clover?190:105
      const strength=clover?.2*u.potency:.11
      for(const v of g.units)if(v!==u&&v.side===u.side&&Math.abs(v.x-u.x)<range)v.protect=Math.max(v.protect,strength)
    }
    if(!u.owner && g.stage.rule==='clock' && tick>0&&tick%240===0)u.haste=seconds(2.2)
    if(tick>0 && tick%150===0 && u.owner?.lead==='medic')heal(g,u,u.maxHp*.075,null)
  }
}

function selectTarget(g,u) {
  const side=u.side
  const fog=g.stage.rule==='shade' && u.owner && !u.protect && u.role!=='guard'
  const range=Math.max(30,u.range*(fog?.7:1)+u.variant)
  const scope=u.fx.includes('scope') || (u.skill==='scope'&&u.attackCount===0)
  const reach=scope?range+95:range
  const bypass=u.fly&&!u.boss
  let target=null,friend=null
  let priority=-Infinity,missing=.08
  for(const v of g.units) {
    if(!alive(v))continue
    if(v.side===side){
      if(!u.healer || v===u)continue
      const need=1-v.hp/v.maxHp
      if(need>missing&&Math.abs(v.x-u.x)<=range) {
        friend=v
        missing=need
      }
      continue
    }
    if(bypass||v.veil>0||(v.fly&&!u.canAir))continue
    const d=(v.x-u.x)*side
    const gap=Math.abs(d)
    if(gap>reach || (d < -36 && !v.fly))continue
    let score=scope?gap:-gap
    if(v.fly&&u.canAir)score+=800
    if(v.boss&&u.skill==='nimbus')score+=230
    if(score>priority) {
      priority=score
      target=v
    }
  }
  if(friend)return friend
  if(!u.owner && u.x<=Math.max(25,range*.65) && (!target||bypass))return g
  if(target&&u.fx.includes('jump')&&!u.used){
    u.used=true
    u.jump=seconds(.54)
    emit(g,'talent',u)
    return null
  }
  return target
}

function special(u) {
  switch(u.skill){
    case 'fenn': case 'gust': case 'scope': return u.attackCount===1
    case 'flurry': case 'vesper': case 'gravity': return u.attackCount%3===0
    case 'echo':return u.attackCount%4===0
    default:return u.attackCount%((u.evolved||u.boss)?3:4)===0
  }
}
function beginAttack(g,u,target) {
  u.target=target
  u.targetUid=target.uid
  if(target===g)u.targetUid=-1
  u.attackCount++
  const talent=special(u)
  const ready=talent?'talent':'attack'
  pose(g,u,ready)
  u.sinceTick=g.tick
  const time=u.periodTick
  let factor=1
  if(u.haste>0)factor*=.79
  if(u.fury>0)factor*=.86
  if(u.boss)factor*=1-.08*(u.phase-1)
  if(u.fx.includes('frenzy')&&g.enemyCount>=3)factor*=.75
  if(!u.owner&&g.enraged)factor*=.65
  if(u.skill==='tempo'||u.fx.includes('tempo'))factor*=1-(1-u.hp/u.maxHp)*.33
  u.attackWait=Math.max(10,Math.round(time*factor))
  u.cast=u.windup=clamp(Math.round(u.attackWait*.27)+(talent?1:0),4,13)
  u.recover=clamp(Math.round(u.attackWait*.23),4,12)
  emit(g,ready,u,u.atk,-1,{target:u.targetUid,tx:target.x??0,cast:u.cast,heal:target.side===u.side})
}

function power(g,u,v) {
  let atk=u.atk
  const p=u.potency
  if(g.enraged&&(!u.owner||g.enemy))atk*=1.5
  if(u.fury)atk*=1+.28*p
  if(u.boss)atk*=1+(u.phase-1)*.135
  if(v.fly&&u.canAir)atk*=1.32
  if(u.attackCount===1&&u.fx.includes('lunge'))atk*=1.75
  if(u.owner?.bonds[2]&&u.role==='area'&&v.slow>0)atk*=1.25
  switch(u.skill) {
    case 'fenn':if(u.attackCount===1)atk*=1+2*p;break
    case 'nimbus':if(v.boss)atk*=1+.55*p;break
    case 'sol':if(v.hp*2<v.maxHp)atk*=1+.45*p;break
    case 'dive':if(v.fly)atk*=1+.5*p;break
    case 'vesper':if(u.attackCount%3===0)atk*=1+p;break
    case 'pierce':if(v.armor||v.shield>0)atk*=1+.28*p;break
    case 'gale':atk*=1+.3*(p-1);break
  }
  return atk
}

function status(g,u,v) {
  const fx=u.fx
  const p=u.potency
  if(u.role==='trick')v.slow=Math.max(v.slow,seconds(.75))
  if(u.skill==='floe')v.slow=Math.max(v.slow,seconds(2*p))
  if(u.skill==='gust'&&u.attackCount===1)knock(v,87*p)
  if(u.skill==='gravity'&&u.attackCount%3===0)v.root=Math.max(v.root,seconds((v.boss?.45:1.65)*p))
  if(u.skill==='mark')v.mark=Math.max(v.mark,seconds(2*p))
  if(fx.includes('slow'))v.slow=Math.max(v.slow,seconds(1.45))
  if(fx.includes('root'))v.root=Math.max(v.root,seconds(.73))
  if(fx.includes('steal')&&v.owner)recoverEnergy(v.owner,-2.2)
  if(fx.includes('push'))knock(v,32)
  if(fx.includes('burn') || u.skill==='blaze'){
    v.fire=seconds(2.35)
    v.burn=Math.max(v.burn,Math.round(u.atk*(u.owner?.19*p:.14)))
  }
}

function resolve(g,u) {
  const v=u.target
  u.target=null
  if(!v)return
  if(v===g){
    baseHit(g,u,u.atk*(g.enraged?1.42:1)*(u.fx.includes('burn')?1.25:1))
    return
  }
  if(v.uid!==u.targetUid||!alive(v))return
  if(v.side===u.side) {
    heal(g,v,u.atk*(u.skill==='lumi'?4.05*u.potency:2.75),u)
    if(u.fx.includes('cover'))v.shield=Math.min(v.maxHp,v.shield+Math.round(u.atk*1.8))
    if(u.fx.includes('haste'))v.haste=seconds(2.3)
    return
  }
  const atk=power(g,u,v)
  const points=damage(g,v,atk,u)
  if(!alive(u))return
  if(alive(v))status(g,u,v)
  if(u.skill==='bao')heal(g,u,u.maxHp*.073*u.potency,u)
  if(u.fx.includes('drain'))heal(g,u,points*.52,u)
  if(u.skill==='flurry'&&u.attackCount%3===0&&alive(v))damage(g,v,atk*.73*u.potency,u,'echo')
  const echo=u.skill==='echo'&&u.attackCount%4===0
  if(u.role==='area'||u.fx.includes('splash')||echo) {
    const gale=u.skill==='gale'
    const span=gale?146:echo?165:112
    let limit=gale?3:echo?4:2
    for(const a of g.units){
      if(!limit||!alive(u))break
      if(a.uid===v.uid||a.side===u.side||!alive(a))continue
      if(Math.abs(a.x-v.x)>span)continue
      const scale=(echo?.92*u.potency:.8)*(a.fly?.6:1)
      damage(g,a,atk*scale,u,'splash')
      if(alive(a))status(g,u,a)
      limit--
    }
  }
}

function upkeep(g,u){
  u.prevX=u.x
  if(u.hit>0)u.hit--
  if(u.slow>0)u.slow--
  if(u.haste>0)u.haste--
  if(u.fury>0)u.fury--
  if(u.root>0)u.root--
  if(u.veil>0)u.veil--
  if(u.mark>0)u.mark--
  if(u.jump>0)u.jump--
  if(u.airTimer>0 && --u.airTimer===0)u.fly=false
  if(u.attackWait>0)u.attackWait--
  if(u.fire>0){
    u.fire--
    if(u.fire%HZ===0)damage(g,u,u.burn,null,'burn')
    if(!u.fire)u.burn=0
    if(!alive(u))return
  }
  const age=g.tick-u.spawnTick
  if(age>0&&age%HZ===0&&(u.skill==='renew'||u.fx.includes('renew')))
    heal(g,u,Math.round(u.maxHp*.052*u.potency),u)
  if(u.skill==='drip'&&age>0&&age%36===0){
    for(const a of g.units)if(a.side===u.side&&Math.abs(a.x-u.x)<168)heal(g,a,u.atk*.82*u.potency,u)
    emit(g,'talent',u)
  }
}

export function updateActors(g) {
  const initial=g.units.length
  for(let i=0;i<initial;i++){
    const u=g.units[i]
    if(!alive(u)){u.prevX=u.x;u.life--;continue}
    upkeep(g,u)
    if(!alive(u))continue
    if(u.spawnWait>0) {
      u.spawnWait--
      continue
    }
    if(u.cast>0){
      if(--u.cast===0)resolve(g,u)
    }else if(u.recover>0)u.recover--
    else if(u.jump>0)pose(g,u,'move')
    else {
      const target=selectTarget(g,u)
      if(target){
        if(u.attackWait<=0)beginAttack(g,u,target)
        else pose(g,u,u.hit>2?'hit':'idle')
      } else pose(g,u,u.root||u.recoil>.5?'hit':'move')
    }
    if(alive(u))move(g,u)
  }
  // Preserve spawn order to avoid target jitter and replay discrepancies.
  let write=0
  for(const u of g.units) {
    if(!alive(u)&&u.life<=0)g.free.push(u)
    else g.units[write++]=u
  }
  g.units.length=write
}
