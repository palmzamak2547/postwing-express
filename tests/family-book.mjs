// The only HTTP transport used here is a new, isolated Anvil on loopback.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {createServer} from 'node:net'
import {test} from 'node:test'
import {setTimeout as sleep} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import solc from 'solc'
import {decodeFunctionData,encodeFunctionData,keccak256,toHex,zeroHash} from 'viem'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
import {compileFamily} from '../scripts/build-family.mjs'

// This test process signs exclusively with a new key. Recompile the same
// contract with only its public signer changed and bind the JS signer to it.
const key=generatePrivateKey(),account=privateKeyToAccount(key)
process.env.POSTWING_PROOF_KEY=key
const production=compileFamily()
const input=structuredClone(production.input)
const source=input.sources['chain/FamilyBook.sol']
source.content=source.content.replace(/SIGNER = 0x[0-9a-fA-F]{40}/,'SIGNER = '+account.address)
input.sources['Relay.sol']={content:`
  pragma solidity 0.8.28;
  contract Relay {
    event Forwarded();
    function relay(address target, bytes calldata payload) external {
      (bool ok,)=target.call(payload); require(ok); emit Forwarded();
    }
  }`}
const compiled=JSON.parse(solc.compile(JSON.stringify(input))).contracts
const relay=compiled['Relay.sol'].Relay
const {abi,evm}=compiled['chain/FamilyBook.sol'].FamilyBook
const data='0x'+evm.bytecode.object
const testArtifact={abi,data,initHash:keccak256(data),runtimeHash:keccak256('0x'+evm.deployedBytecode.object)}
const hook=registerHooks({load(url,ctx,next){
  const result=next(url,ctx)
  if(url.endsWith('/chain/protocol.js'))return {...result,source:String(result.source)
    .replace(/export const SIGNER = '.*'/,"export const SIGNER = '"+account.address+"'")}
  if(url.endsWith('/server/family-artifact.js'))return {...result,
    source:'export const familyArtifact = '+JSON.stringify(testArtifact)}
  return result
}})
const {familyEntry,familyPlan,familyRegister,familyTopic,verifyFamilyTx}=await import('../server/family-contract.js')
hook.deregister()
const {address,factory,factoryCode}=familyPlan
const id=s=>keccak256(toHex(s))
const fields={left:id('a'),right:id('b'),child:id('c'),recipe:id('recipe'),variant:1,share:30,discoverer:id('game')}

test('pinned production artifact matches Solidity for Istanbul',()=>{
  const file=readFileSync(new URL('../server/family-artifact.js',import.meta.url),'utf8')
  assert.deepEqual(JSON.parse(file.slice(file.indexOf('{'))),production.artifact)
  assert.equal(production.input.settings.evmVersion,'istanbul')
  assert.equal(production.artifact.runtimeHash,'0xe0da738d97f1abc4602cc05b0631250ce3df70d5cd68146f820c0f35891ce078')
  assert.ok(abi.every(x=>x.stateMutability!=='payable'))
})

test('only a pinned signer can certify complete, distinct lineages within bounds',async()=>{
  for(const patch of [{child:zeroHash},{discoverer:fields.discoverer.toUpperCase()},{left:fields.right},
    {child:fields.left},{variant:0},{variant:6},{variant:'1'},{share:29},{share:71},{share:30.5},{extra:0}]){
    await assert.rejects(familyRegister({...fields,...patch}),/family-proof/)
  }
  try{
    delete process.env.POSTWING_PROOF_KEY
    await assert.rejects(familyRegister(fields))
    process.env.POSTWING_PROOF_KEY=generatePrivateKey()
    await assert.rejects(familyRegister(fields))
  }finally{process.env.POSTWING_PROOF_KEY=key}
  const call=await familyRegister(fields)
  assert.equal(call.data.slice(0,10),'0xc4d5dfad')
  assert.equal(call.data.length,2+388*2)
  assert.deepEqual(await familyRegister(fields),call)
})

async function localNode(t){
  const socket=createServer()
  socket.listen(0,'127.0.0.1')
  await once(socket,'listening')
  const {port}=socket.address()
  socket.close()
  await once(socket,'close')
  const arch=process.arch==='x64'?'amd64':process.arch
  const exe=process.platform==='win32'?'anvil.exe':'anvil'
  const bin=fileURLToPath(new URL('../node_modules/@foundry-rs/anvil-'+process.platform+'-'+arch+'/bin/'+exe,import.meta.url))
  const node=spawn(process.env.ANVIL_BIN||bin,['--host','127.0.0.1','--port',String(port),'--chain-id','96',
    '--hardfork','istanbul','--accounts','1','--silent'],{windowsHide:true,stdio:'ignore'})
  await once(node,'spawn')
  t.after(async()=>{
    if(node.exitCode==null&&node.signalCode==null){
      const closed=once(node,'close')
      node.kill()
      await closed
    }
  })
  const localFetch=globalThis.fetch
  const post=async body=>(await localFetch('http://127.0.0.1:'+port,{method:'POST',redirect:'error',
    signal:AbortSignal.timeout(5000),headers:{'content-type':'application/json'},body:JSON.stringify(body)})).json()
  async function rpc(method,params=[]){
    const reply=await post({jsonrpc:'2.0',id:1,method,params})
    if(reply.error)throw Error(reply.error.message)
    return reply.result
  }
  for(let i=0;i<100;i++){
    if(node.exitCode!=null)throw Error('Anvil stopped')
    if(/anvil/i.test(await rpc('web3_clientVersion').catch(()=>'')))break
    await sleep(50)
  }
  assert.match(await rpc('web3_clientVersion'),/anvil/i)
  assert.equal(await rpc('eth_chainId'),'0x60')
  const mock={}
  t.mock.method(globalThis,'fetch',async(_url,options)=>{
    if(mock.offline)throw Error('offline')
    const calls=JSON.parse(options.body)
    assert.ok(calls.every(c=>['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_blockNumber',
      'eth_getTransactionByHash','eth_getTransactionReceipt','eth_call'].includes(c.method)))
    const replies=await post(calls)
    for(const reply of replies){
      const {method,params}=calls.find(c=>c.id===reply.id)
      if(method==='eth_getBlockByNumber'&&params[0]==='0x0')
        reply.result.hash='0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'
      mock.edit?.(reply,method,params)
    }
    return Response.json(replies.reverse())
  })
  return {rpc,mock}
}

test('local KUB relay keeps the original discoverer through new children and rejects replay', {timeout:90000},async t=>{
  const {rpc,mock}=await localNode(t)
  const [from]=await rpc('eth_accounts')
  const tx=(to,data)=>({from,to,data,type:'0x0',gasPrice:toHex(30_000_000_000n),value:'0x0'})
  const send=async request=>{
    const gas=await rpc('eth_estimateGas',[request])
    const txHash=await rpc('eth_sendTransaction',[{...request,gas}])
    for(let i=0;i<80;i++){
      const receipt=await rpc('eth_getTransactionReceipt',[txHash])
      if(receipt){assert.equal(receipt.status,'0x1');return receipt}
      await sleep(50)
    }
    throw Error('receipt timeout')
  }
  const wrapper=(await send(tx(undefined,'0x'+relay.evm.bytecode.object))).contractAddress
  const via=(target,payload)=>tx(wrapper,encodeFunctionData({abi:relay.abi,functionName:'relay',args:[target,payload]}))
  await rpc('anvil_setCode',[factory,factoryCode])
  const deploy=await send(via(factory,familyPlan.data))
  assert.equal(keccak256(await rpc('eth_getCode',[address,'latest'])),testArtifact.runtimeHash)
  assert.deepEqual(await familyEntry(fields),{recorded:false,first:null})
  const call=await familyRegister(fields)
  const {args}=decodeFunctionData({abi,data:call.data})
  const query=(data,value='0x0')=>rpc('eth_call',[{...tx(address,data),value},'latest'])
  for(const [i,value] of [[0,id('fake')],[4,5],[5,70],[6,id('stolen')],[7,'0x'+'ff'.repeat(65)]]){
    await assert.rejects(query(encodeFunctionData({abi,functionName:'register',args:args.with(i,value)})),/revert/i)
  }
  await assert.rejects(query(call.data,'0x1'),/revert/i)
  const saved=await send(via(address,call.data))
  assert.equal(saved.logs.length,2)
  assert.equal(saved.logs[0].topics[0],familyTopic)
  assert.equal(saved.logs[0].topics[1],fields.child)
  const check={fields,txHash:saved.transactionHash}
  assert.equal((await verifyFamilyTx(check)).status,'pending')
  await rpc('anvil_mine',['0x2'])
  const result=await verifyFamilyTx(check)
  assert.equal(result.confirmed,true,JSON.stringify(result))
  assert.equal(result.first,fields.discoverer)
  assert.equal(result.confirmations,3)
  assert.equal(result.address,address)
  await assert.rejects(query(call.data),/revert/i)
  const second={...fields,child:id('another'),share:70}
  assert.deepEqual(await familyEntry(second),{recorded:false,first:fields.discoverer})
  const theft={...second,discoverer:id('later')}
  await assert.rejects(familyEntry(theft))
  await assert.rejects(query((await familyRegister(theft)).data),/revert/i)
  const direct=await send(tx(address,(await familyRegister(second)).data))
  const separate={...theft,child:id('new'),variant:5}
  await send(tx(address,(await familyRegister(separate)).data))
  assert.deepEqual(await familyEntry(separate),{recorded:true,first:separate.discoverer})
  await rpc('anvil_mine',['0x2'])
  assert.equal((await verifyFamilyTx({fields:second,txHash:direct.transactionHash})).first,fields.discoverer)
  assert.equal((await verifyFamilyTx({...check,fields:second})).status,'invalid')
  for(const edit of [
    (r,m)=>{if(m==='eth_chainId')r.result='0x1'},
    (r,m)=>{if(m==='eth_getCode')r.result='0x00'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.status='0x0'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].address=wrapper},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].topics[1]=zeroHash},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].data='0x'},
    (r,m)=>{if(m==='eth_getBlockByNumber'&&r.result.number!=='0x0')r.result.hash=zeroHash}
  ]){
    mock.edit=edit
    assert.equal((await verifyFamilyTx(check)).confirmed,false,String(edit))
  }
  mock.edit=null
  mock.offline=true
  assert.equal((await verifyFamilyTx(check)).status,'offline')
  t.diagnostic('Istanbul local relay CREATE2 '+Number(deploy.gasUsed)+' first registration '+Number(saved.gasUsed))
})
