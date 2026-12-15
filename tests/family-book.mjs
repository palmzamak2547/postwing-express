// The only HTTP transport used here is a new, isolated Anvil on loopback.
import {stampPreview} from '../server/stamp-preview.js'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {createServer} from 'node:net'
import {test} from 'node:test'
import {setTimeout as sleep} from 'node:timers/promises'
import {fileURLToPath} from 'node:url'
import solc from 'solc'
import sharp from 'sharp'
import {concatHex,decodeFunctionData,decodeFunctionResult,encodeFunctionData,getAddress,getContractAddress,
  keccak256,padHex,toHex,zeroAddress,zeroHash} from 'viem'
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
    address private controller = msg.sender;
    event Forwarded();
    function relay(address target, bytes calldata payload) external {
      require(msg.sender == controller);
      (bool ok,)=target.call(payload); require(ok); emit Forwarded();
    }
  }
  contract Receiver {
    function onERC721Received(address, address, uint256, bytes calldata) external pure returns(bytes4) {
      return 0x150b7a02;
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
const {stampQuery}=await import('../server/stamp-api.js')
hook.deregister()
const {address,factory,factoryCode}=familyPlan
const id=s=>keccak256(toHex(s))
const lineage={left:id('a'),right:id('b'),child:id('c'),recipe:id('recipe'),variant:1,share:30,discoverer:id('game')}
const fields={...lineage,recipient:account.address}
const salt=id('POSTWING/FamilyBook/v2/KUB/96/CosQueue/44')
const payload=concatHex([salt,production.artifact.data])
const targetAddress='0x5f3A9D5bbb5EFDd05d0aD44feF719FD679F49676'

test('pinned production artifact matches Solidity for Istanbul',()=>{
  const file=readFileSync(new URL('../server/family-artifact.js',import.meta.url),'utf8')
  assert.deepEqual(JSON.parse(file.slice(file.indexOf('{'))),production.artifact)
  assert.equal(production.input.settings.evmVersion,'istanbul')
  assert.equal(production.artifact.runtimeHash,'0x8c6ff6278034ef975114c2fa7f165b7c0560519c674e119b6403c2833ec2d9b7')
  assert.equal(createHash('sha256').update(payload).digest('hex'),
    '36a3054c6c2bc0a0f0b7bdb75cd0cc02539126cf49ad4de5dfc73862534801aa')
  assert.equal(getContractAddress({opcode:'CREATE2',from:factory,salt,bytecodeHash:production.artifact.initHash}),targetAddress)
  assert.equal(familyPlan.data,concatHex([salt,testArtifact.data]))
  assert.ok(abi.every(x=>x.stateMutability!=='payable'))
})

test('only a pinned signer can certify complete, distinct lineages within bounds',async()=>{
  await assert.rejects(familyRegister(lineage),/family-proof/)
  for(const patch of [{child:zeroHash},{discoverer:fields.discoverer.toUpperCase()},{left:fields.right},
    {child:fields.left},{variant:0},{variant:6},{variant:'1'},{share:29},{share:71},{share:30.5},{extra:0},
    {recipient:null},{recipient:zeroAddress},{recipient:zeroHash},{recipient:'0x12'},{recipient:undefined}]){
    await assert.rejects(familyRegister({...fields,...patch}),/family-proof/)
  }
  try{
    delete process.env.POSTWING_PROOF_KEY
    await assert.rejects(familyRegister(fields))
    process.env.POSTWING_PROOF_KEY=generatePrivateKey()
    await assert.rejects(familyRegister(fields))
  }finally{process.env.POSTWING_PROOF_KEY=key}
  const call=await familyRegister(fields)
  assert.equal(call.data.slice(0,10),'0x1621d829')
  assert.equal(call.data.length,2+420*2)
  assert.deepEqual(await familyRegister({...fields,recipient:account.address.toLowerCase()}),call)
  assert.notEqual((await familyRegister({...fields,recipient:factory})).digest,call.digest)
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

async function stampMetadata(read,fields){
  const data=await read('tokenURI',[BigInt(fields.child)])
  const decode=(value,mime)=>{
    const prefix='data:'+mime+';base64,'
    assert.ok(value.startsWith(prefix))
    return Buffer.from(value.slice(prefix.length),'base64').toString('utf8')
  }
  const nft=JSON.parse(decode(data,'application/json'))
  assert.equal(nft.name,'POSTWING #'+fields.child.slice(0,10))
  assert.deepEqual(Object.fromEntries(nft.attributes.map(t=>[t.trait_type,t.value])),{
    Type:fields.variant,'Left share (%)':fields.share,'Right share (%)':100-fields.share,
    'Left parent':fields.left,'Right parent':fields.right,Child:fields.child,Recipe:fields.recipe,
    'First discoverer':fields.discoverer
  })
  assert.equal(stampPreview(fields),nft.image)
  const svg=decode(nft.image,'image/svg+xml')
  for(const text of [fields.child.slice(0,10),fields.left.slice(0,10),fields.right.slice(0,10),
    fields.share+'%',(100-fields.share)+'%','TYPE 0'+fields.variant,'M40 382h'+4*fields.share])
    assert.ok(svg.includes(text),text)
  assert.doesNotMatch(svg,/script|href|<image/i)
  const png=await sharp(Buffer.from(svg)).png().toBuffer({resolveWithObject:true})
  assert.equal(png.info.width,480)
  assert.equal(png.info.height,480)
  return data
}

test('a KUB smart wallet mints to itself and can safely transfer without rewriting lineage', {timeout:90000},async t=>{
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
  const wrapper=getAddress((await send(tx(undefined,'0x'+relay.evm.bytecode.object))).contractAddress)
  const via=(target,payload)=>tx(wrapper,encodeFunctionData({abi:relay.abi,functionName:'relay',args:[target,payload]}))
  const encode=(functionName,args)=>encodeFunctionData({abi,functionName,args})
  const query=(data,sender=from,value='0x0')=>rpc('eth_call',[{to:address,data,from:sender,value},'latest'])
  const read=async(functionName,args=[])=>decodeFunctionResult({abi,functionName,data:await query(encode(functionName,args))})
  const tokenId=BigInt(lineage.child)
  const owner=getAddress(from)
  const order={...lineage,recipient:wrapper}
  const blank={recorded:false,first:null,recipient:null,owner:null}
  await rpc('anvil_setBalance',[wrapper,'0x1']) // nonpayable call must reach the contract
  await rpc('anvil_setCode',[factory,factoryCode])
  // Rehearse the exact shipping CREATE2 bytes before deploying the test-signer
  // copy. Neither the RPC nor the signing key ever leaves the local test.
  const estimate=Number(await rpc('eth_estimateGas',[tx(factory,payload)]))
  const deploy=await send(via(factory,payload))
  assert.equal(keccak256(await rpc('eth_getCode',[targetAddress,'latest'])),production.artifact.runtimeHash)
  await send(via(factory,familyPlan.data))
  assert.equal(keccak256(await rpc('eth_getCode',[address,'latest'])),testArtifact.runtimeHash)
  assert.deepEqual(await familyEntry(lineage),blank)
  assert.equal(await read('name'),'POSTWING Family Stamps')
  assert.equal(await read('symbol'),'PWFS')
  for(const interfaceId of ['0x01ffc9a7','0x80ac58cd','0x5b5e139f'])
    assert.equal(await read('supportsInterface',[interfaceId]),true)
  assert.equal(await read('supportsInterface',['0xffffffff']),false)
  for(const method of ['ownerOf','tokenURI'])await assert.rejects(read(method,[tokenId]),/revert/i)

  // Failures must not be masked by the sender check. A forged recipient also
  // calls from its own address, so only the EIP-712 binding can stop it.
  const call=await familyRegister(order)
  const {args}=decodeFunctionData({abi,data:call.data})
  assert.equal(args[7],wrapper)
  await assert.rejects(rpc('eth_call',[{to:targetAddress,from:wrapper,data:call.data},'latest']),/revert/i)
  await assert.rejects(query(call.data),/revert/i)
  for(const [i,value] of [[0,id('fake')],[1,id('fake')],[2,id('fake')],[3,id('fake')],[4,5],[5,70],
    [6,id('stolen')],[7,owner],[7,zeroAddress],[8,'0x'+'ff'.repeat(65)],[8,args[8].slice(0,-2)]]){
    await assert.rejects(query(encode('register',args.with(i,value)),i===7?value:wrapper),/revert/i)
  }
  await assert.rejects(query(call.data,wrapper,'0x1'),/revert/i)
  const saved=await send(via(address,call.data))
  assert.equal(saved.logs.length,3)
  assert.deepEqual(saved.logs[0].topics,[id('Transfer(address,address,uint256)'),zeroHash,
    padHex(wrapper.toLowerCase()),lineage.child])
  assert.equal(saved.logs[1].topics[0],familyTopic)
  assert.equal(saved.logs[1].topics[1],lineage.child)
  assert.equal(await read('balanceOf',[wrapper]),1n)
  assert.equal(await read('ownerOf',[tokenId]),wrapper)
  const original=await stampMetadata(read,lineage)
  const check={fields:lineage,txHash:saved.transactionHash}
  assert.equal((await verifyFamilyTx(check)).status,'pending')
  await rpc('anvil_mine',['0x2'])
  const result=await verifyFamilyTx(check)
  assert.equal(result.confirmed,true,JSON.stringify(result))
  assert.equal(result.first,lineage.discoverer)
  assert.equal(result.confirmations,3)
  assert.equal(result.address,address)
  assert.equal(result.owner,wrapper)
  assert.equal(result.recipient,wrapper)
  await assert.rejects(query(call.data,wrapper),/revert/i)
  await assert.rejects(familyEntry({...lineage,recipient:owner}))
  assert.equal((await verifyFamilyTx({...check,fields:{...lineage,recipient:owner}})).status,'invalid')

  const safe=(sender,to)=>encode('safeTransferFrom',[sender,to,tokenId])
  await assert.rejects(query(safe(wrapper,owner)),/revert/i)
  await assert.rejects(query(safe(wrapper,zeroAddress),wrapper),/revert/i)
  const chain=(...req)=>Promise.all(req.map(([method,params])=>rpc(method,params)))
  const request={op:'stamp',id:lineage.child}
  const inspect=async()=>(await stampQuery({...request,action:'view'},chain)).stamp
  const prior=await inspect()
  assert.equal(prior.owner,wrapper)
  assert.equal(prior.recipient,wrapper)
  assert.match(prior.image,/^data:image\/svg\+xml;base64,/)
  const transfer={...request,from:wrapper,to:owner}
  const prepare=changes=>stampQuery({...transfer,action:'quote',...changes},chain)
  for(const patch of [{to:wrapper},{to:address},{to:zeroAddress},{to:'oops'},{value:'0x1'},{from:owner,to:wrapper}])
   await assert.rejects(prepare(patch))
  const {mobile}=await prepare()
  assert.equal(mobile.tx.data,safe(wrapper,owner))
  assert.equal(mobile.tx.to,address)
  assert.equal(mobile.tx.value,'0x0')
  const moved=await send(via(address,mobile.tx.data))
  const confirm=async patch=>(await stampQuery({...transfer,action:'check',after:mobile.head,...patch},chain)).receipt
  assert.equal(await confirm({txHash:moved.transactionHash}),null)
  assert.equal(await read('balanceOf',[wrapper]),0n)
  assert.equal(await read('ownerOf',[tokenId]),owner)
  assert.deepEqual(await familyEntry(order),{recorded:true,first:lineage.discoverer,recipient:wrapper,owner})
  assert.deepEqual(await verifyFamilyTx(check),{...result,confirmations:4,owner})
  assert.equal(await read('tokenURI',[tokenId]),original)
  await assert.rejects(query(call.data,wrapper),/revert/i)
  await assert.rejects(query((await familyRegister({...lineage,recipient:owner})).data),/revert/i)
  await assert.rejects(query(safe(owner,wrapper),wrapper),/revert/i)
  await assert.rejects(query(safe(owner,wrapper)),/revert/i) // no receiver hook
  const receiver=compiled['Relay.sol'].Receiver
  const target=getAddress((await send(tx(undefined,'0x'+receiver.evm.bytecode.object))).contractAddress)
  await send(tx(address,safe(owner,target)))
  assert.equal((await familyEntry(lineage)).owner,target)
  assert.equal((await verifyFamilyTx({...check,fields:order})).owner,target)

  await rpc('anvil_mine',['0x2'])
  const sent=await confirm({txHash:moved.transactionHash})
  assert.ok(sent.confirmed)
  assert.equal(sent.to,owner)
  assert.equal((await confirm()).txHash,moved.transactionHash)
  await assert.rejects(confirm({txHash:moved.transactionHash,to:target}),/proof/)
  await assert.rejects(prepare(),/account/)
  const later=await inspect()
  assert.equal(later.recipient,wrapper)
  assert.equal(later.owner,target)
  assert.equal(later.image,prior.image)
  const second={...lineage,recipient:owner,child:id('another'),share:70}
  assert.deepEqual(await familyEntry(second),{...blank,first:lineage.discoverer})
  const theft={...second,discoverer:id('later')}
  await assert.rejects(familyEntry(theft))
  await assert.rejects(query((await familyRegister(theft)).data),/revert/i)
  const direct=await send(tx(address,(await familyRegister(second)).data))
  await stampMetadata(read,second)
  for(let variant=2;variant<=5;variant++){
    const separate={...theft,child:id('new'+variant),variant}
    await send(tx(address,(await familyRegister(separate)).data))
    assert.deepEqual(await familyEntry(separate),{recorded:true,first:separate.discoverer,recipient:owner,owner})
    await stampMetadata(read,separate)
  }
  await rpc('anvil_mine',['0x2'])
  assert.equal((await verifyFamilyTx({fields:second,txHash:direct.transactionHash})).first,lineage.discoverer)
  assert.equal((await verifyFamilyTx({...check,fields:second})).status,'invalid')
  assert.equal((await verifyFamilyTx({...check,txHash:moved.transactionHash})).status,'invalid')
  for(const edit of [
    (r,m)=>{if(m==='eth_chainId')r.result='0x1'},
    (r,m)=>{if(m==='eth_getCode')r.result='0x00'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.status='0x0'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].address=wrapper},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].topics[2]=zeroHash},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].topics[3]=zeroHash},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].removed=true},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[0].data='0x00'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[1].topics[1]=zeroHash},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs[1].data='0x'},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs.push(r.result.logs[0])},
    (r,m)=>{if(m==='eth_getTransactionReceipt')r.result.logs.shift()},
    (r,m)=>{if(m==='eth_getBlockByNumber'&&r.result.number!=='0x0')r.result.hash=zeroHash}
  ]){
    mock.edit=edit
    assert.equal((await verifyFamilyTx(check)).confirmed,false,String(edit))
  }
  mock.edit=null
  mock.offline=true
  assert.equal((await verifyFamilyTx(check)).status,'offline')
  t.diagnostic('Istanbul CREATE2 direct estimate '+estimate+' actual via relay '+Number(deploy.gasUsed)+
    ' first mint '+Number(saved.gasUsed)+
    ' transfer '+Number(moved.gasUsed)+' subsequent direct mint '+Number(direct.gasUsed))
  assert.ok(estimate<3_500_000&&Number(deploy.gasUsed)<3_500_000&&Number(saved.gasUsed)<400_000&&Number(moved.gasUsed)<200_000)
})
