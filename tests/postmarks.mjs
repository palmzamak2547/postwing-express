import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {act,step,scoreDetails,createBattle,coach,result,replay,drain,warningFraction} from '../public/js/battle.js'
import {stage} from '../public/js/stages.js'
import {pilot,saving,teamAt,run,assist} from '../scripts/bots/players.mjs'

const seed=20261215
test('every marked crossing asks for distinct skills in a reachable order, with an optional role for each',()=>{
  const combos=new Set(),pulses=new Set()
  for(let id=0;id<180;id++)for(let tier=0;tier<3;tier++){
    const s=stage(id,tier)
    if(id<2){assert.equal(s.postmark,undefined);continue}
    if(id<15){
      assert(s.postmark.lesson)
      assert.equal(s.postmark.order.length,[9,11,13,14].includes(id)?2:1)
      assert.equal(s.postmark.bonus,tier===0&&[2,3,5,7,10,12].includes(id))
      assert.notEqual(s.postmark.order[0],10)
      continue
    }
    const {order,beats}=s.postmark
    assert([2,3].includes(order.length))
    assert.notEqual(order[0],10)
    assert(order.every((code,i)=>[7,8,9,10].includes(code)&&s.counters[i]))
    assert.equal(new Set(order).size,order.length)
    assert.equal(beats.length,4)
    combos.add(order.join(' '))
    pulses.add(beats.join(' '))
  }
  assert(combos.size>=12)
  assert.equal(pulses.size,8)
  for(const mode of ['raid','daily','event','weekly','tower','arena'])assert.equal(stage(89,1,mode,2).postmark,undefined)
})
test('harbor hints are optional before the first boss and idle dispatch cannot finish later stamp lessons',()=>{
  for(const id of [2,3,4,5,6,7,8,9,10,11,12,13,14]){
    const s=stage(id),o={seed,verify:true}
    const auto=run(s,'auto',o)
    assert.equal(auto.outcome,s.postmark.bonus?'win':'loss')
    assert(auto.stars<=2)
    assert.equal(run(s,assist,o).stars,3)
    if(s.postmark.bonus)assert.equal(run(s,assist,{...o,level:60}).stars,3)
  }
  const s=stage(4),cfg={stage:s,team:teamAt(s),seed},g=createBattle(cfg)
  act(g,11)
  while(g.outcome==='playing'&&(!g.bossDead||g.delivered<g.target||g.warning))step(g)
  assert.equal(g.outcome,'playing')
  const arrival=g.tick
  while(g.outcome==='playing'&&(!g.warning||g.tick<g.warning.perfectTick))step(g)
  assert(g.tick-arrival<=30*5.2)
  assert.equal(g.warning.ink,7)
  assert(act(g,7))
  step(g,2)
  assert.equal(g.outcome,'win')
  assert.deepEqual(result(replay(cfg,g.inputs)),result(g))
})
test('relaxed flights accept the named button on amber without a perfect bonus, never idle dispatch',()=>{
  const s=stage(15),options={seed,practice:true,verify:true}
  const early=run(s,g=>{
    if(!g.tick)act(g,11)
    const w=g.warning
    if(w&&!w.stamped&&g.tick>=w.startTick+9)act(g,w.ink||7)
    if(!saving(g,9)&&g.hp<.75*g.maxHp)act(g,9)
    if(!w&&g.enemyCount>=3){
      if(!saving(g,8))act(g,8)
      if(!saving(g,10))act(g,10)
    }
  },options)
  assert.equal(run(s,'auto',options).outcome,'loss')
  assert.equal(early.outcome,'win')
  assert.equal(early.perfect,0)
  assert(early.stats.blocked>=2)
})
test('the advertised cost matches the first warning and coaching names the real cause and the next counter',()=>{
  for(let tier=0;tier<3;tier++){
    const s=stage(15,tier),cfg={stage:s,team:teamAt(s),seed}
    const g=createBattle(cfg)
    act(g,11)
    while(!g.stats.warningHits&&g.outcome==='playing')step(g)
    assert.equal(g.stats.warningHits,Math.round(g.maxHp*warningFraction(s)))
    step(g,5000)
    assert.equal(g.outcome,'loss')
    assert(g.stats.warningHits>g.maxHp/2)
    const tip=coach(g)
    assert(tip.th.includes(String(g.stats.warningHits))&&tip.th.includes('ตรา'))
    assert(tip.en.includes(String(g.stats.warningHits))&&tip.en.includes('stamp'))
    assert(tip.en.includes(['Guard','Gust','Heal','Express'][g.nextStamp-7]))
    // A small detachment of flyers should not hide much larger warning damage.
    assert.equal(coach({...g,stats:{...g.stats,air:Math.round(g.maxHp*.19)}}).th,tip.th)
  }
})
test('green guard still protects on a specialist turn but cannot sign the wrong stamp',()=>{
  const s=stage(15),base={stage:s,team:teamAt(s),seed,practice:true}
  const g=createBattle(base)
  act(g,11)
  for(let i=0;i<2;i++){
    while(g.outcome==='playing'&&(!g.warning||g.warning.perfect||g.tick<g.warning.perfectTick+4))step(g)
    assert.equal(g.outcome,'playing')
    assert(act(g,7))
    assert(g.warning.perfect)
    assert.equal(g.stamps,1)
    if(i===0)assert(g.warning.stamped)
    else assert(!g.warning.stamped)
  }
  step(g,5000)
  assert.equal(g.outcome,'loss')
  assert.equal(g.nextStamp,s.postmark.order[1])
  assert.match(coach(g).en,/stamp/)
  assert.deepEqual(result(replay(base,g.inputs)),result(g))
})
test('each signal prints once, eligible teammates trigger a three-second convoy, and final carriers stay in the log',()=>{
  const s=stage(15),cfg={stage:s,team:teamAt(s),seed}
  const g=createBattle(cfg)
  let convoy=false
  while(g.outcome==='playing'){
    pilot(g)
    for(const e of drain(g))if(e.type==='perfect'&&e.convoy){
      assert(g.units.some(u=>u.side===1&&u.haste>=90))
      convoy=true
    }
    step(g,9)
  }
  assert(convoy)
  assert.equal(g.nextStamp,0)
  assert.equal(g.stamps,s.postmark.order.length)
  assert.equal(g.outcome,'win')
  assert.equal(g.lastCarrier.id,g.mailLog.at(-1).carrier.id)
  assert.equal(g.mailLog.reduce((n,e)=>n+e.count,0),g.delivered)
  const before=scoreDetails(g)
  assert.equal(before.parts.mastery,(before.stars-1)*600)
  assert.equal(Object.values(before.parts).reduce((a,b)=>a+b,0),before.score)
  assert.deepEqual(result(replay(cfg,g.inputs)),result(g))
})
test('bundled signed proof results are byte-for-byte compatible with today’s scorer',()=>{
  const proof = name=>JSON.parse(readFileSync(new URL('../docs/evidence/'+name+'.json',import.meta.url),'utf8'))
  for(const m of [proof('PvP').evidence.match,proof('Borrow').match]){
    const g=replay(m.config,m.inputs)
    assert.deepEqual(JSON.parse(JSON.stringify(result(g))),m.result)
    const {parts,score}=scoreDetails(g)
    assert.equal(parts.mastery,0)
    assert.equal(Object.values(parts).reduce((a,b)=>a+b,0),score)
  }
})

