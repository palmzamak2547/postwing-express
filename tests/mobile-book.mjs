// Handcrafted read-only RPC fixture. No provider, wallet keys or network writes.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {encodeAbiParameters,encodeEventTopics,encodeFunctionData,encodeFunctionResult,getAddress,
  getContractAddress,keccak256,parseAbi,toHex,zeroHash} from 'viem'
import {bookArtifact as book} from '../server/express-book-artifact.js'
import {bookRegister,verifyBookTx,verifyMobileTx} from '../server/express-book.js'
import ticket from '../docs/evidence/express-2026-12-15.json' with {type:'json'}

const {record,seal} = ticket
const registration = await bookRegister(record,seal)
const factory = '0x4e59b44847b379578588920cA78FbF26c0B4956C'
const factoryCode = '0x7fffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffe03601600081602082378035828234f58015156039578182fd5b8082525050506014600cf3'
const salt = keccak256(toHex('test fixture'))
const address = getContractAddress({opcode:'CREATE2',from:factory,salt,bytecode:book.data})
const plan = {address,factory,factoryCode,data:salt+book.data.slice(2)}
// The pinned Istanbul artifact appends runtime immediately after the init code's
// REVERT/INVALID pair. Check the recovered bytes, never stub the hash comparison.
const runtime = '0x'+book.data.slice(book.data.indexOf('fdfe')+4)
assert.equal(keccak256(runtime),book.runtimeHash)
const account = n=>getAddress(toHex(n,{size:20}))
const wallet = account(101), relay = account(102), router = account(103)
const hash = keccak256(toHex('receipt'))
const blockHash = keccak256(toHex('receipt block'))
const position = {transactionHash:hash,blockNumber:'0x64',blockHash,transactionIndex:'0x1'}
const route = (to,data)=>encodeFunctionData({
  abi:parseAbi(['function relay(address wallet,address target,bytes payload)']),
  functionName:'relay',args:[wallet,to,data]
})
function logFor(submitter) {
  const msg = seal.typedData.message, event = book.abi.find(x=>x.name==='Registered')
  const topics = encodeEventTopics({abi:book.abi,eventName:'Registered',
    args:{digest:seal.digest,submitter,runHash:keccak256(toHex(msg.runId))}})
  const data = encodeAbiParameters(event.inputs.filter(x=>!x.indexed),
    [registration.score,false,msg.replay,msg.blockNumber,msg.solSlot,msg.usdtEvent])
  return {...position,address,topics,data,removed:false,logIndex:'0x3'}
}

function fixture(t) {
  const ctx = {}
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    if(ctx.offline)throw Error('unavailable')
    assert.equal(url,'https://rpc.kubchain.io')
    return Response.json(JSON.parse(options.body).map(({id,method,params})=>{
      const [arg,block] = params
      let result
      switch(method){
        case 'eth_chainId': result='0x60';break
        case 'eth_blockNumber': result=ctx.head;break
        case 'eth_getBlockByNumber':
          result=arg==='0x0'?{number:'0x0',hash:record.kub.genesisHash}:ctx.header
          if(block===true)result={...result,transactions:result.transactions.map(h=>
            h===hash?ctx.tx:{hash:h,input:'0x'})}
          break
        case 'eth_getTransactionByHash': result=ctx.tx;break
        case 'eth_getTransactionReceipt': result=ctx.receipt;break
        case 'eth_getCode':
          assert.ok([factory,address].includes(arg))
          result=arg===factory?ctx.factoryCode:block==='0x63'?ctx.before:ctx.code
          break
        case 'eth_call':
          assert.equal(arg.to,address)
          assert.equal(arg.data,encodeFunctionData({abi:book.abi,functionName:'entries',args:[seal.digest]}))
          result=encodeFunctionResult({abi:book.abi,functionName:'entries',result:ctx.entry})
          break
        default:throw Error('unexpected RPC')
      }
      return {id,jsonrpc:'2.0',result:ctx.edit?ctx.edit(method,result,params):result}
    }).reverse())
  })
  return (kind='register',wrapped=true)=>{
    const deploy = kind==='deploy', target=deploy?factory:address, data=deploy?plan.data:registration.data
    const to = wrapped?router:target, from = wrapped?relay:wallet
    const log=logFor(wallet)
    const other={...log,address:router,logIndex:'0x2'}
    Object.assign(ctx,{
      edit:null,offline:false,head:'0x66',before:'0x',code:runtime,factoryCode,
      header:{number:'0x64',hash:blockHash,transactions:[zeroHash,hash]},
      tx:{...position,hash,from,to,input:wrapped?route(target,data):data,chainId:'0x60',value:'0x0',v:'0xe3',type:'0x0'},
      receipt:{...position,from,to,contractAddress:null,status:'0x1',
        logs:[...(wrapped?[other]:[]),...(deploy?[]:[log])]},
      input:{kind,plan,from:wallet,record,seal,txHash:hash},entry:[wallet,registration.score,false]
    })
    return ctx
  }
}

test('a relayed flight is credited to the actual KUB smart account, not its relay',async t=>{
  const init=fixture(t)
  for(const wrapped of [true,false]){
    const c=init('register',wrapped)
    const r=await verifyMobileTx(c.input)
    assert.equal(r.status,'confirmed')
    assert.equal(r.from,wallet)
    assert.equal(r.score,registration.score)
    assert.equal(r.holder,false)
    assert.equal(r.digest,seal.digest)
    assert.equal(r.address,address)
    assert.equal(r.confirmations,3)
    assert.equal((await verifyMobileTx({...c.input,from:undefined})).from,wallet)
    assert.equal((await verifyBookTx({...c.input,address})).confirmed,!wrapped)
  }
})

test('CREATE2 verifies exact init code, salt, runtime, factory and first appearance',async t=>{
  const init=fixture(t)
  for(const wrapped of [true,false]){
    const c=init('deploy',wrapped)
    const r=await verifyMobileTx(c.input)
    assert.equal(r.status,'confirmed')
    assert.equal(r.address,address)
    assert.equal(r.from,wrapped?relay:wallet)
    assert.equal(r.score,undefined)
    assert.equal((await verifyMobileTx({...c.input,kind:'register'})).confirmed,false)
  }
  for(const change of [
    c=>{c.before=runtime},
    c=>{c.input.from=account(211)},
    c=>{c.edit=(m,r,p)=>m==='eth_getBlockByNumber'&&p[1]===true?
      {...r,transactions:[{...c.tx,hash:blockHash},c.tx]}:r},
    c=>{c.factoryCode='0x00'},
    c=>{c.code='0x'},
    c=>{c.input.plan={...plan,address:router}},
    c=>{c.input.plan={...plan,data:zeroHash+book.data.slice(2)}},
    c=>{c.tx.input=route(factory,book.data)},
    c=>{c.tx.input=route(router,plan.data)},
    c=>{c.tx.input=route(factory,plan.data.slice(0,-2)+'00')},
  ]){
    const c=init('deploy')
    change(c)
    assert.equal((await verifyMobileTx(c.input)).status,'invalid',String(change))
  }
})

test('invalid relay contents, altered proof, events and receipt mismatches are rejected',async t=>{
  const init=fixture(t)
  for(const change of [
    c=>{c.input.from=relay},
    c=>{c.input.record={...record,id:'another-flight'}},
    c=>{c.input.txHash=zeroHash},
    c=>{c.tx.input=route(factory,registration.data)},
    c=>{c.tx.input=route(address,'0x00')},
    c=>{c.tx.value='0x1'},
    c=>{c.tx.chainId='0x1'},
    c=>{c.tx.v='0x1b'},
    c=>{c.tx.hash=blockHash},
    c=>{c.code='0x12'},
    c=>{c.entry[1]++},
    c=>{c.entry[2]=true},
    c=>{c.entry[0]=router},
    c=>{c.receipt.status='0x0'},
    c=>{c.receipt.from=wallet},
    c=>{c.receipt.to=factory},
    c=>{c.receipt.transactionHash=blockHash},
    c=>{c.receipt.blockHash=hash},
    c=>{c.receipt.logs.pop()},
    c=>{c.receipt.logs.push(logFor(wallet))},
    c=>{c.receipt.logs[1]=logFor(relay)},
    c=>{c.receipt.logs[1].transactionIndex='0x0'},
    c=>{c.receipt.logs[1].removed=true},
    c=>{c.receipt.logs[1].topics[1]=zeroHash},
    c=>{c.receipt.logs[1].address=router},
    c=>{c.receipt.logs[1].data+='00'},
    c=>{c.header.transactions.reverse()},
    c=>{c.header.hash=zeroHash},
    c=>{c.edit=(m,r)=>m==='eth_chainId'?'0x1':r},
    c=>{c.edit=(m,r,p)=>m==='eth_getBlockByNumber'&&p[0]==='0x0'?{...r,hash:zeroHash}:r}
  ]){
    const c=init()
    change(c)
    assert.equal((await verifyMobileTx(c.input)).status,'invalid',String(change))
  }
})

test('missing, not yet settled and offline responses never produce a proof',async t=>{
  const init=fixture(t)
  for(const kind of ['deploy','register']){
    const c=init(kind)
    c.head='0x65'
    assert.equal((await verifyMobileTx(c.input)).confirmations,2)
    c.receipt=null
    assert.equal((await verifyMobileTx(c.input)).status,'pending')
    c.tx=null
    assert.equal((await verifyMobileTx(c.input)).status,'pending')
    c.offline=true
    assert.equal((await verifyMobileTx(c.input)).status,'offline')
  }
})
