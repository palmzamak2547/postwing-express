import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {ed25519} from '@noble/curves/ed25519'
import {base58} from '@scure/base'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
import {commit} from '../chain/protocol.js'
import {rehearsal} from '../public/js/express-archive.js'
import {EXPRESS_VERSION,passId,relayAddress,relayConfig,relayMessage} from '../public/js/express-core.js'
import {flightPlan} from '../public/js/director.js'
import {MAX_LOG,replay,result} from '../public/js/battle.js'
import {simulateRelay,replayMatches,verifyRelayMark} from '../server/express.js'

// Use only the public rehearsal board. No wallets, game store, live clocks or RPC calls.
const board=()=>structuredClone(rehearsal)
const wire=value=>JSON.parse(JSON.stringify(value))
const guided=(b,leg)=>simulateRelay(b,leg,flightPlan(relayConfig(b,leg)))

test('both venue legs are certified and reproduce the browser flight on the server',()=>{
  const b=board(),courses=new Set()
  for(const leg of [0,1]){
    const config=relayConfig(b,leg)
    assert.equal(config.stage.certified,true)
    assert.equal(config.stage.id,[13,88][leg])
    assert.equal(config.stage.target,[5,7][leg])
    assert.deepEqual(config.team.map(u=>u.id),[0,1,2,3,16])
    const inputs=flightPlan(config),local=replay(config,inputs)
    const run=simulateRelay(b,leg,wire(inputs))
    assert.equal(run.version,EXPRESS_VERSION)
    assert.equal(run.leg,leg)
    assert.equal(run.guided,true)
    assert.equal(run.assisted,true)
    assert.equal(run.result.outcome,'win')
    assert.equal(run.result.delivered,config.stage.target)
    assert.deepEqual(run.inputs,inputs)
    assert.deepEqual(run.result,wire(result(local)))
    assert.equal(run.course,commit('relay/course',wire(config)))
    assert.equal(replayMatches(wire({...b,replay:run})),true)
    courses.add(run.course)
  }
  assert.equal(courses.size,2)
  assert.deepEqual(b,rehearsal)
})

test('KUB selects the island, the joint seed sets the waves and source labels do not change play',()=>{
  const original=relayConfig(rehearsal,0),kub=board(),sol=board(),live=board()
  // Synthetic variants exercise the course builder, not signed chain evidence.
  kub.kub.seed++
  sol.sol.seed++
  const island=relayConfig(kub,0),waves=relayConfig(sol,0)
  assert.notEqual(island.stage.id,original.stage.id)
  assert.equal(island.seed,original.seed)
  assert.equal(waves.stage.id,original.stage.id)
  assert.notEqual(waves.seed,original.seed)
  assert.notEqual(waves.stage.motif,original.stage.motif)
  live.kub.source=live.sol.source=live.usdt.source='rpc'
  assert.deepEqual(relayConfig(live,0),original)
  assert.equal(replayMatches({...live,replay:guided(rehearsal,0)}),true)
})

test('a real transfer selects one optional courier, and both legs remain winnable without a transfer',()=>{
  const empty=board(),alternate=board()
  empty.usdt.transfer=null
  alternate.usdt.transfer.tx='0x'+'ab'.repeat(32)
  const config=relayConfig(rehearsal,0)
  assert.equal(config.helper.id,9)
  assert.notEqual(relayConfig(alternate,0).helper.id,config.helper.id)
  for(const leg of [0,1]){
    const alone=relayConfig(empty,leg)
    assert.equal(alone.helper,null)
    assert.deepEqual(alone.stage,relayConfig(rehearsal,leg).stage)
    const run=guided(empty,leg)
    assert.equal(run.result.outcome,'win')
    assert.equal(run.guided,true)
    assert.equal(run.assisted,false)
    assert.equal(replayMatches({...empty,replay:run}),true)
    assert.throws(()=>simulateRelay(empty,leg,[[0,5]]),/input/)
  }
  assert.throws(()=>simulateRelay(rehearsal,0,[[0,5],[1,5]]),/input/)
})

test('a different winning log is independent, whether or not it uses the rescue courier',()=>{
  // These legal inputs differ from the two rehearsal plans. The second flight skips the helper.
  const logs=[
    [[0,11],[2,5],[180,9],[225,7],[405,10],[405,8]],
    [[0,11],[171,9],[234,7],[540,10],[540,8],[585,7]]
  ]
  for(const leg of [0,1]){
    const own=simulateRelay(rehearsal,leg,logs[leg]),guide=guided(rehearsal,leg)
    assert.equal(own.result.outcome,'win')
    assert.equal(own.guided,false)
    assert.equal(own.assisted,leg===0)
    assert.equal(own.course,guide.course)
    assert.notEqual(own.result.digest,guide.result.digest)
    assert.equal(replayMatches({...rehearsal,replay:own}),true)
  }
  const idle=simulateRelay(rehearsal,0,[])
  assert.equal(idle.result.outcome,'loss')
  assert.equal(idle.assisted,false)
  assert.equal(idle.guided,false)
})

test('malformed routes, out-of-order moves, impossible actions and oversized logs fail closed',()=>{
  for(const leg of [-1,2,'1',1.5,null])assert.throws(()=>relayConfig(rehearsal,leg),/input/)
  for(const log of [null,{},[[0]],[[0,12]],[[-1,5]],[[2,11],[1,5]],[[1.5,5]],
    [[1_000_000,5]],Array(MAX_LOG+1).fill([0,11])]){
    assert.throws(()=>simulateRelay(rehearsal,0,log),/input/)
  }
  assert.equal(passId('TESTFLIGHT23456789'),true)
  for(const bad of [null,'','testflight23456789','A'.repeat(17),'A'.repeat(19),'0'.repeat(18)]){
    assert.equal(passId(bad),false)
  }
})

test('a replay rejects edited headers, helper selection, commands, score and course commitment',()=>{
  const ticket={...board(),replay:guided(rehearsal,0)}
  assert.equal(replayMatches(ticket),true)
  for(const alter of [
    t=>t.kub.seed++,t=>t.kub.hash='0x'+'ab'.repeat(32),t=>t.kub.chainId=25925,
    t=>t.sol.seed++,t=>t.sol.blockhash=t.sol.previousBlockhash,t=>t.sol.digest=t.kub.hash,
    t=>t.usdt.transfer=null,t=>t.usdt.transfer.tx='0x'+'ab'.repeat(32),
    t=>t.replay.inputs[1][0]=2,t=>t.replay.inputs.pop(),t=>t.replay.inputs=null,
    t=>t.replay.leg=1,t=>t.replay.version++,t=>t.replay.guided=false,t=>t.replay.assisted=false,
    t=>t.replay.result.score++,t=>t.replay.result.digest='00000000',t=>t.replay.course=t.sol.digest
  ]){
    const edited=structuredClone(ticket)
    alter(edited)
    assert.equal(replayMatches(edited),false,String(alter))
  }
  for(const bad of [undefined,null,{},rehearsal])assert.equal(replayMatches(bad),false)
})

// Sign only in memory with new throwaway test identities. No environment keys or transactions.
const digest=commit('express/test-flight',rehearsal)
const otherDigest=commit('express/other-flight',rehearsal)
test('an EIP-191 witness must sign this exact flight, address and USDT action',async()=>{
  const owner=privateKeyToAccount(generatePrivateKey()),other=privateKeyToAccount(generatePrivateKey())
  const {address}=owner
  assert.equal(relayAddress(address),true)
  assert.equal(relayAddress(address.slice(2)),false)
  const message=relayMessage(digest,'usdt',address)
  assert.match(message,/USDT holder seal/)
  assert.match(message,/No transfer, approval or wallet access/)
  const signature=await owner.signMessage({message})
  assert.equal(await verifyRelayMark('usdt',address,signature,digest),true)
  assert.equal(await verifyRelayMark('usdt',address,signature,otherDigest),false)
  assert.equal(await verifyRelayMark('usdt',other.address,signature,digest),false)
  assert.equal(await verifyRelayMark('unknown',address,signature,digest),false)
  const wrongAction=await owner.signMessage({message:relayMessage(digest,'sol',address)})
  const impostor=await other.signMessage({message})
  for(const bad of [wrongAction,impostor,signature.slice(0,-2),'0x'+'00'.repeat(65),null]){
    assert.equal(await verifyRelayMark('usdt',address,bad,digest),false)
  }
})

test('Solana witness verification binds the exact UTF-8 message and rejects substituted signatures',async()=>{
  const key=randomBytes(32),other=randomBytes(32)
  const address=base58.encode(ed25519.getPublicKey(key))
  const message=Buffer.from(relayMessage(digest,'sol',address),'utf8')
  const signed=ed25519.sign(message,key),sig=base58.encode(signed)
  assert.equal(await verifyRelayMark('sol',address,sig,digest),true)
  assert.equal(await verifyRelayMark('sol',address,'0x'+Buffer.from(signed).toString('hex'),digest),true)
  assert.equal(await verifyRelayMark('sol',address,sig,otherDigest),false)
  assert.equal(await verifyRelayMark('sol',base58.encode(ed25519.getPublicKey(other)),sig,digest),false)
  const wrongAction=Buffer.from(relayMessage(digest,'usdt',address),'utf8')
  for(const bad of [base58.encode(ed25519.sign(wrongAction,key)),base58.encode(ed25519.sign(message,other)),
    '0x'+'00'.repeat(64),null]){
    assert.equal(await verifyRelayMark('sol',address,bad,digest),false)
  }
})
