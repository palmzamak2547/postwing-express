import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { act, createBattle, controls, drain, step, replay, result, coach, HZ, MAX_LOG, ROLES, TALENTS, bonuses } from '../public/js/battle.js'
import { stage, ENEMIES, BOSSES, ISLANDS, ROUTES } from '../public/js/stages.js'
import { direct } from '../public/js/director.js'
import { ROSTER, resolveUnit } from '../public/js/roster.js'
import { damage, enemy, heal } from '../public/js/battle/actors.js'
import { adaptive, assist, BLIND, builds, pilot, run, teamAt } from '../scripts/bots/players.mjs'

const config=(id=0,tier=0,extra={})=>{
  const s=stage(id,tier)
  return {stage:s,team:teamAt(s),seed:0x1234abcd,...extra}
}
const waitUntil=(g,predicate)=>{
  while(!predicate(g)&&g.outcome==='playing')step(g)
  assert.ok(predicate(g),'battle ended before expected event')
}
const names=(list)=>{for(const v of list)for(const lang of ['th','en']){
  assert.ok(v.name[lang]?.length)
  assert.ok(v.desc[lang]?.length)
}}

test('all shipped actors and routes are named and their scripts are distinct',()=>{
  assert.equal(HZ,30)
  assert.equal(ROUTES,180)
  assert.equal(ROSTER.length,72)
  assert.equal(Object.keys(TALENTS).length,40)
  assert.equal(ISLANDS.length,12)
  assert.equal(BOSSES.length,18)
  assert.equal(ENEMIES.length,60)
  const a=new Set(),b=new Set(),e=new Set(),titles=new Set()
  for(let id=0;id<ROUTES;id++)for(let tier=0;tier<3;tier++) {
    const s=stage(id,tier)
    assert.ok(s.hint.en&&s.hint.th&&s.name.en&&s.name.th)
    assert.ok(s.par>0&&s.par<s.limit)
    assert.ok(s.counters.every(role=>Object.hasOwn(ROLES,role)))
    assert.equal(s.island,Math.floor(id/15))
    assert.equal(s.index,id%15)
    a.add(JSON.stringify(s.waves))
    titles.add(s.name.th)
    let prev=-1
    for(const w of s.waves)for(const item of w.spawns){
      assert.ok(Number.isInteger(item.at)&&item.at>=prev&&item.at<s.limit*HZ)
      prev=item.at
      if(item.adapt)continue
      if(item.boss){assert.equal(item.id,s.boss);b.add(item.id)}
      else {assert.ok(ENEMIES[item.id]);e.add(item.id)}
    }
  }
  assert.equal(a.size,540)
  assert.equal(titles.size,180)
  assert.equal(e.size,60)
  assert.equal(b.size,18)
  names([...ISLANDS,...ENEMIES,...BOSSES,...Object.values(ROLES),...Object.values(TALENTS)])
})

test('all 72 couriers and their evolved forms have deployable roles, talents and growth',()=>{
  const used=new Set(),roles=new Set()
  for(const {id} of ROSTER){
    const base=resolveUnit(id)
    const evolved=resolveUnit(id,{level:60,rank:10,gear:12,evolved:true,gearType:'bell'})
    assert.ok(base.hp<evolved.hp&&base.atk<evolved.atk)
    used.add(base.skill);roles.add(base.role)
    const rest=[0,1,2,3,16,17].filter(n=>n!==id).slice(0,4).map(n=>resolveUnit(n))
    for(const u of [base,evolved]){
      const g=createBattle(config(0,0,{team:[u,...rest]}))
      assert.ok(act(g,0))
      assert.equal(g.units[0].skill,u.skill)
      assert.equal(g.units[0].evolved,u.evolved)
      step(g,130)
      assert.ok(g.units.every(a=>Number.isFinite(a.hp+a.x+a.atk)))
    }
  }
  assert.equal(roles.size,Object.keys(ROLES).length)
  assert.equal(used.size,Object.keys(TALENTS).length)
})
test('lead and pair bonuses use the chosen order and unique roles',()=>{
  const t=teamAt(stage(0))
  assert.ok(bonuses(t).length>=4)
  const lead=bonuses(t)[0]
  assert.notDeepEqual(bonuses(t.slice().reverse())[0],lead)
  assert.equal(bonuses(t.slice().fill(t[0])).length,1)
})

test('intro boss is visible and all five blind policies can learn without penalties',()=>{
  for(const name of BLIND){
    const r=run(stage(0),name,{seed:1,verify:true})
    assert.equal(r.outcome,'win',name)
    assert.ok(r.ticks<30*HZ,name)
  }
  const g=createBattle(config())
  act(g,1)
  step(g,15)
  act(g,0)
  act(g,11)
  waitUntil(g,()=>g.boss)
  assert.equal(g.boss.id,0)
  waitUntil(g,()=>g.warning)
  assert.equal(g.warning.endTick-g.warning.startTick,69)
  assert.equal(g.warning.endTick-g.warning.perfectTick,24)
  step(g,g.warning.perfectTick-g.tick+3)
  assert.equal(act(g,7),true)
  assert.ok(drain(g).some(e=>e.type==='perfect'))
  assert.equal(drain(g).length,0)
  step(g,3000)
  assert.equal(g.outcome,'win')
  assert.equal(g.stats.perfect,1)
  assert.equal(g.seal,0)
  assert.equal(g.bossDead,true)
  assert.ok(g.tick<30*HZ)
  assert.deepEqual(result(replay(config(),g.inputs)),result(g))
})

test('counter window accepts both boundaries and distinguishes a regular guard',()=>{
  for(const [offset,perfect] of [[-1,0],[0,1],[23,1],[24,0]]) {
    const g=createBattle(config(15))
    waitUntil(g,()=>g.warning)
    const deadline=g.warning.perfectTick+offset
    step(g,deadline-g.tick)
    assert.ok(act(g,7))
    assert.equal(g.stats.perfect,perfect)
    step(g,32)
    assert.equal(g.stats.blocked,1)
    assert.equal(g.stats.missed,0)
    assert.equal(g.stats.perfect,perfect)
  }
})

test('the coach uses the same tenth of a second as the result screen',()=>{
  const g=replay(config(1),[[0,11]])
  assert.equal(g.outcome,'win')
  for(const tick of [g.tick,450,453,456,g.stage.par*HZ+4]){
    const sample={...g,tick}
    const before=result(sample)
    const message=coach(sample)
    const shown=(before.ticks/HZ).toFixed(1)
    assert.ok(message.th.includes(shown+' วิ'))
    assert.ok(message.en.includes(shown+'s'))
    assert.deepEqual(result(sample),before)
  }
})

test('a matching specialist can reflect, with no duplicate refund from a second button',()=>{
  for(const [id,counter] of [[1,8],[2,9],[3,10]]){
    const s=stage(id*15+14,0,'raid',id)
    const cfg=config(0,0,{stage:s,team:teamAt(s)})
    const g=createBattle(cfg)
    waitUntil(g,()=>g.warning)
    if(g.warning.nextCounter){
      assert.equal(g.warning.counter,7)
      assert.equal(g.warning.nextCounter,counter)
      act(g,7)
      step(g,72)
      waitUntil(g,()=>g.warning)
    }
    assert.equal(g.warning.counter,counter)
    step(g,g.warning.perfectTick+1-g.tick)
    assert.equal(act(g,counter),true)
    assert.equal(g.stats.perfect,1)
    assert.equal(g.warning.reply,counter)
    assert.ok(g.wait[counter]<g.total[counter])
    act(g,7)
    assert.equal(g.stats.perfect,1)
    const check=replay(cfg,g.inputs)
    step(g,10000)
    assert.deepEqual(result(check),result(g))
  }
})
test('initial warnings recommend an achievable counter, including the 12-15 opening',()=>{
  let firstGuard=0
  for(const tier of [0,1,2])for(const id of [45,59,120,134,165,179]){
    const g=createBattle(config(id,tier))
    waitUntil(g,()=>g.warning)
    const {counter,nextCounter,startTick,perfectTick,endTick}=g.warning
    assert.ok(g.wait[counter]<=perfectTick-g.tick)
    if(nextCounter===10){
      firstGuard++
      assert.equal(counter,7)
      assert.ok(g.wait[10]>=endTick-g.tick)
    }
    if(id===179)assert.equal(nextCounter,10)
    assert.equal(endTick-startTick,69)
    step(g,perfectTick+4-g.tick)
    assert.ok(act(g,counter))
    assert.equal(g.stats.perfect,1)
  }
  assert.ok(firstGuard>=3)
})
test('the published arena ticket can still be played offline',()=>{
  const sample=JSON.parse(readFileSync(new URL('../public/data/sample.json',import.meta.url),'utf8'))
  const {config,inputs,result:expected}=sample.match
  assert.deepEqual(result(replay(config,inputs)),expected)
})

test('a broken phase stays broken and a fallen escort removes its own ward',()=>{
  const g=createBattle(config(89))
  const boss=enemy(g,g.stage.boss,false,true)
  for(const phase of [2,3]){
    while(boss.phase<phase)damage(g,boss,Math.floor(boss.maxHp/10))
    assert.equal(boss.phase,phase)
    assert.ok(boss.shield>0)
    const escort=g.units.find(u=>u.uid===boss.escortUid)
    assert.equal(escort.id,BOSSES[boss.id].escort)
    heal(g,boss,boss.maxHp)
    assert.equal(boss.hp,Math.ceil(boss.maxHp*(4-phase)/3))
    assert.equal(heal(g,boss,boss.maxHp),0)
    damage(g,escort,escort.maxHp*10)
    assert.equal(escort.hp,0)
    assert.equal(boss.escortUid,0)
    assert.equal(boss.shield,0)
    assert.ok(boss.mark>0)
    assert.equal(drain(g).filter(e=>e.type==='phase'&&e.amount===5).length,1)
  }
})

test('a timed specialist breaks a real linked ward before the escort falls',()=>{
  const s=stage(89)
  const cfg={stage:s,team:teamAt(s,builds.break),seed:20261215}
  const g=createBattle(cfg)
  let reflected=false
  while(g.outcome==='playing'){
    const uid=g.boss?.escortUid
    const escort=uid&&g.units.find(u=>u.uid===uid)
    pilot(g,'counter')
    if(escort&&g.warning?.perfect&&g.warning.reply===8){
      assert.equal(g.boss.escortUid,0)
      assert.ok(escort.hp>0)
      assert.ok(drain(g).some(e=>e.type==='phase'&&e.tick===g.tick&&e.amount===5))
      reflected=true
    }
    step(g,9)
  }
  assert.equal(reflected,true)
  assert.equal(g.outcome,'win')
  assert.deepEqual(result(replay(cfg,g.inputs)),result(g))
})

test('the commander reads actual deployments for the same route and seed',()=>{
  for(const [slot,category] of [[0,'rush'],[1,'wall'],[2,'sustain'],[null,'wait']]){
    const cfg=config(15)
    const g=createBattle(cfg)
    while(!g.commander.seen&&g.outcome==='playing'){
      if(slot!==null&&g.team[slot]&&g.commander.calls<2&&g.tick>6*HZ)act(g,slot)
      if(g.warning&&g.tick>=g.warning.perfectTick)act(g,7)
      step(g,3)
    }
    assert.equal(g.commander.category,category)
    const hint=drain(g).find(e=>e.type==='adapt')
    assert.ok(hint.label.en&&hint.label.th&&ROLES[hint.counter])
    assert.equal(hint.id,g.commander.memory)
    const verified=replay(cfg,g.inputs)
    step(g,10000)
    assert.deepEqual(result(g),result(verified))
  }
})

test('resource, cooldown, helper call, no double-spend and no state edit by rejected actions',()=>{
  const cfg=config(0,0,{helper:resolveUnit(6)})
  const g=createBattle(cfg)
  const old=controls(g)
  assert.equal(old.length,12)
  assert.equal(act(g,0),true)
  assert.equal(g.energy,64-old[0].cost)
  const balance=g.energy
  assert.equal(act(g,0),false)
  assert.equal(g.energy,balance)
  assert.ok(controls(g)[0].wait>0)
  assert.equal(act(g,5),true)
  assert.equal(act(g,5),false)
  const [before,max]=[g.rate,g.capacity]
  assert.ok(act(g,6))
  assert.ok(g.rate>before&&g.capacity>max)
  assert.equal(g.inputs.length,3)
  step(g,old[0].total)
  assert.equal(controls(g)[0].wait,0)
  step(g,5000)
  assert.equal(g.inputs.length,3)
  assert.ok(g.energy<=g.capacity)
  assert.equal(act(g,11),false)
  assert.deepEqual(result(replay(cfg,g.inputs)),result(g))
})

test('zero and uint32 ceiling seeds replay identically across render step sizes',()=>{
  for(const seed of [0,1,0xffffffff]){
    const cfg=config(18,0,{seed})
    const a=createBattle(cfg),b=createBattle(cfg)
    for(const g of [a,b]){act(g,1);act(g,0);act(g,11)}
    while(a.outcome==='playing'){step(a);drain(a)}
    step(b,10000)
    const final=result(a)
    assert.deepEqual(result(b),final)
    assert.deepEqual(result(replay(cfg,a.inputs)),final)
    const frozen=b.tick
    step(b,10)
    assert.equal(b.tick,frozen)
  }
})
test('impossible logs, impossible configurations and unsupported data are rejected',()=>{
  const cfg=config()
  for(const bad of [null,{},[null],[[0]],[[0,0,0]],[['0',1]],[[0,'0']],[[0,-1]],[[0,12]],
      [[-1,0]],[[1.5,0]],[[.1,2]],[[42,1],[16,2]],[[0,1],[0,1]],[[0,5]],[[0,11],[0,11]],
      [[0,0],[0,1],[0,2]],[[cfg.stage.limit*HZ,1]],new Array(MAX_LOG+1).fill([0,0])])
    assert.throws(()=>replay(cfg,bad))
  const end=replay(cfg,[[0,11]])
  assert.throws(()=>replay(cfg,[[0,11],[end.tick,1]]))
  for(const u of [{rank:'1'},{level:2000},{atk:NaN},{role:'toString'},{cost:-1},{skill:'__proto__'}])
    assert.throws(()=>createBattle({...cfg,team:[{...cfg.team[0],...u},...cfg.team.slice(1)]}))
  assert.throws(()=>createBattle({...cfg,team:cfg.team.map(()=>cfg.team[1])}))
  assert.throws(()=>createBattle({...cfg,seed:-1}))
  const invalid=[{groups:['Z','B']},{groups:['A','#','#']},{groups:['X<script>','!']},
    {limit:900},{target:1000},{name:{th:'ok',en:'<script>'}},{rule:'other'},{boss:23}]
  for(const pack of invalid)assert.throws(()=>stage(1,0,'event',3,pack))
  for(const [id,tier] of [[-1,0],[180,0],[1,3],[1.5,0]])assert.throws(()=>stage(id,tier))
})
test('a forged identifier is data, cosmetic fields cannot confer enemy mechanics',()=>{
  const cfg=config()
  const forged=resolveUnit('f-17',{level:1},{...ROSTER[0],fx:['jump','armor'],fly:true})
  cfg.team[0]=forged
  const g=createBattle(cfg)
  assert.ok(act(g,0))
  assert.equal(g.units[0].id,'f-17')
  assert.equal(g.units[0].fly,false)
  assert.deepEqual(g.units[0].fx,[])
  step(g,3000)
  assert.deepEqual(result(g),result(replay(cfg,g.inputs)))
})
test('bot assist and a required tactical read have different outcomes',()=>{
  const s=stage(15)
  for(const p of BLIND)assert.equal(run(s,p,{seed:20261215}).outcome,'loss',p)
  assert.equal(adaptive(s,'break','tempo',{seed:20261215,verify:true}).outcome,'win')
  const missed=replay(config(15),[[0,11]])
  assert.ok(missed.stats.missed>=1)
  assert.ok(coach(missed).th.length>8&&coach(missed).en.length>8)
})
test('express routes announce the time and double runner letters without requiring a runner',()=>{
  for(let t=0;t<3;t++){
    const rides=Array.from({length:ROUTES},(_,id)=>stage(id,t)).filter(s=>s.urgent)
    assert.equal(rides.length,14)
    for(const s of rides){
      assert.equal(s.counters[0],'runner')
      assert.ok(s.hint.th.includes(String(s.limit))&&s.hint.en.includes(String(s.limit)))
      assert.ok(s.par<s.limit&&s.limit<90)
      assert.equal(stage(s.id,t,'tower',s.id+1).urgent,false)
    }
  }
  const s=stage(22)
  const r=adaptive(s,'scout','flank',{seed:20261215,trace:true,verify:true})
  const b=adaptive(s,'break','flank',{seed:20261215,trace:true,verify:true})
  assert.equal(r.delivered,s.target)
  assert.equal(b.delivered,s.target)
  assert.ok(r.events.some(e=>e.type==='deliver'&&e.id===0&&e.amount===2))
  assert.ok(b.events.filter(e=>e.type==='deliver').every(e=>e.amount===1))
  assert.ok(b.ticks>r.ticks)
})

test('new wave packs on the introductory backdrop schedule all waves at finite times',()=>{
  const s=stage(0,0,'campaign',0,{groups:['A','BB','C','D','E','A?']})
  assert.equal(s.waves.length,6)
  assert.ok(s.waves.every(w=>Number.isInteger(w.at)&&w.spawns.every(v=>Number.isInteger(v.at))))
})
test('movement phase accumulates traveled distance and actors are retired only after their poses',()=>{
  const g=createBattle(config())
  act(g,0)
  step(g,29)
  const u=g.units.find(a=>a.side===1)
  assert.ok(u.x>0)
  assert.equal(u.walk,u.x)
  assert.ok(u.x-u.prevX>0&&u.x-u.prevX<8)
  waitUntil(g,()=>g.units.some(a=>a.state==='ko'))
  const falling=g.units.find(a=>a.state==='ko')
  const uid=falling.uid
  assert.ok(falling.life>=13)
  step(g,5)
  assert.ok(g.units.some(a=>a.uid===uid))
  step(g,15)
  assert.ok(!g.units.some(a=>a.uid===uid))
})

test('all boss identities have live telegraphs, escorts and distinct stances',()=>{
  let seen=new Set()
  for(let id=0;id<BOSSES.length;id++){
    const s=stage(id%12*15+14,0,'raid',id)
    const g=createBattle({stage:s,team:teamAt(s),seed:42})
    waitUntil(g,()=>g.warning)
    assert.equal(g.warning.boss,id)
    assert.equal(g.warning.name.en,BOSSES[id].warning.en)
    assert.ok(ENEMIES[BOSSES[id].escort])
    seen.add(BOSSES[id].stance.en)
  }
  assert.equal(seen.size,BOSSES.length)
})
test('three coached arena styles run from legal symmetric starts and are replayable',()=>{
  const cfg=config(0,0,{stage:stage(15,0,'arena',14)})
  for(const style of ['rush','hold','counter']){
    const opponent={...cfg,defense:cfg.team,style}
    const g=createBattle(opponent)
    assert.throws(()=>createBattle({...opponent,practice:true}))
    assert.throws(()=>createBattle({...opponent,helper:cfg.team[0]}))
    assert.equal(g.hp,g.target)
    assert.equal(g.enemy.energy,g.energy)
    while(g.outcome==='playing'){assist(g);step(g,9)}
    assert.ok(g.stats.perfect>0)
    assert.ok(g.tick<=g.stage.limit*HZ)
    assert.deepEqual(result(g),result(replay(opponent,g.inputs)))
  }
})
test('counter defense uses an observed Express and can be baited by waiting',()=>{
  const s=stage(0,0,'arena',20802)
  const cfg={stage:s,team:teamAt(s),defense:teamAt(s),style:'counter',seed:20261215}
  const g=createBattle(cfg)
  act(g,11)
  step(g,9*HZ)
  assert.ok(g.enemy.shelterTick>g.tick)
  assert.equal(g.enemy.expectedExpress,undefined)
  step(g,g.enemy.shelterTick-g.tick+1)
  assert.ok(act(g,10))
  assert.equal(g.enemy.expectedExpress,g.tick+19*HZ)
  step(g,5000)
  assert.deepEqual(result(g),result(replay(cfg,g.inputs)))
  assert.equal(s.engineVersion,2)
  const {engineVersion,...original}=s
  const old=JSON.stringify(original)
  assert.deepEqual(result(g),result(replay({...cfg,stage:original},g.inputs)))
  assert.equal(JSON.stringify(original),old)
  assert.throws(()=>replay({...cfg,stage:{...s,engineVersion:3}},g.inputs))
})
test('historical relaxed flights keep their original early guard outcome without stamps',()=>{
  const {postmark,...s}=stage(15)
  const settings={seed:20261215,practice:true,verify:true}
  const idle=run(s,'auto',settings)
  const early=run(s,g=>{
    if(!g.tick)act(g,11)
    if(g.warning&&g.tick>=g.warning.startTick+9)act(g,7)
    if(g.hp<.75*g.maxHp)act(g,9)
    if(!g.warning&&g.enemyCount>=3){act(g,8);act(g,10)}
  },settings)
  assert.equal(idle.outcome,'loss')
  assert.equal(early.outcome,'win')
  assert.equal(early.perfect,0)
  assert.ok(early.stats.blocked>0)
})
test('a returning overlevelled squad retains its earned stats and easier guard',()=>{
  const s=stage(15)
  for(const [gap,factor]of [[0,1],[34,1],[40,.5],[46,0],[55,0]]){
    const team=teamAt(s,undefined,s.level+gap)
    const g=createBattle(config(15,0,{team,practice:true}))
    const base=createBattle(config(15,0,{team}))
    assert.equal(g.relief,factor)
    assert.equal(base.relief,0)
    assert.ok(g.rate>=base.rate)
    assert.equal(g.practice,true)
    assert.deepEqual(g.team,base.team)
    for(const a of [g,base]){
      waitUntil(a,()=>a.warning)
      assert.ok(act(a,7))
      step(a,70)
    }
    assert.ok(g.stats.warningHits<base.stats.warningHits)
  }
  const home=stage(0)
  assert.equal(createBattle(config(0,0,{team:teamAt(home,undefined,60),practice:true})).relief,1)
  const late=stage(54)
  const returning={level:60,seed:5,practice:true,verify:true}
  assert.equal(run(late,'mash',returning).outcome,'loss')
  assert.equal(adaptive(late,'scout','tempo',returning).outcome,'win')
})
test('director evaluates the same generated route against blind and timed dispatch',()=>{
  const team=teamAt(stage(14))
  for(const mode of ['daily','weekly','event']){
    const s=direct(mode,20802,team,0)
    assert.ok(s.trials.length>=1&&s.trials.length<=5)
    assert.equal(s.reference.timed.win,true)
    assert.equal(s.reference.idle.win,false)
    assert.equal(s.certified,true)
    assert.deepEqual(s,direct(mode,20802,team,0))
    const higher=team.map(u=>({...u,level:u.level+1}))
    assert.equal(direct(mode,20802,higher,0).level,s.level+1)
    assert.notEqual(s.directorSeed,direct(mode,20803,team,0).directorSeed)
  }
})
test('tower difficulty extends beyond roster level limits and campaign remains accessible in practice',()=>{
  assert.equal(stage(0,0,'tower').floor,1)
  assert.equal(stage(19,0,'tower',20).limit,110)
  const high=stage(0,0,'tower',600),low=stage(0,0,'tower',5)
  assert.ok(high.pressure>low.pressure&&high.power>=low.power)
  const first=stage(4,0,'tower',5),later=stage(4,0,'tower',185)
  assert.notEqual(first.boss,later.boss)
  assert.notDeepEqual(first.waves,later.waves)
  const remote=stage(0,0,'tower',1000000)
  assert.equal(remote.level,60)
  assert.ok(remote.pressure<1.6)
  const a=config(179)
  const b={...a,practice:true}
  for(const cfg of [a,b]){
    const g=createBattle(cfg)
    step(g,30)
    assert.ok(g.units.length>0)
  }
  const g=createBattle(a),h=createBattle(b)
  step(g,1);step(h,1)
  assert.ok(h.units[0].hp<g.units[0].hp)
  assert.ok(h.energy>g.energy)
})
