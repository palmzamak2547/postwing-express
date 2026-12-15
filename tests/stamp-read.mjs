import assert from 'node:assert/strict'
import {test} from 'node:test'
import {decodeFunctionResult,encodeFunctionData,encodeFunctionResult,keccak256,toHex,zeroAddress} from 'viem'
import {familyArtifact} from '../server/family-artifact.js'
import {familyPlan} from '../server/family-contract.js'
import {read} from '../server/mobile-plan.js'
import {stampQuery} from '../server/stamp-api.js'
import {stampPreview} from '../server/stamp-preview.js'

const {abi}=familyArtifact
// The pinned Solidity creation code ends in the 10,555-byte FamilyBook runtime.
const runtime='0x'+familyArtifact.data.slice(-10555*2)
const id=toHex(1,{size:32})
const recipient=toHex(100000,{size:20})
const buyer=toHex(200000,{size:20})
const entry={left:toHex(2,{size:32}),right:toHex(3,{size:32}),recipe:toHex(4,{size:32}),
 variant:5,share:70,recipient,discoverer:toHex(5,{size:32})}
const record=(owner,patch)=>encodeFunctionResult({abi,functionName:'entries',result:[{...entry,...patch},owner]})
const request={op:'stamp',action:'view',id}

test('concurrent views share only matching pending reads and refresh ownership after settlement',async()=>{
 assert.equal(keccak256(runtime),familyPlan.runtimeHash)
 let head=20,owner=recipient
 const calls=[]
 const rpc=async(...items)=>{
  calls.push(items)
  if(items[0][0]==='eth_blockNumber')return [toHex(head)]
  const block=toHex(head-2)
  const data=encodeFunctionData({abi,functionName:'entries',args:[id]})
  assert.deepEqual(items,[['eth_getCode',[familyPlan.address,block]],['eth_call',[{to:familyPlan.address,data},block]]])
  return [runtime,record(owner)]
 }
 const views=await Promise.all(Array.from({length:3},()=>stampQuery(request,rpc)))
 assert.equal(calls.length,2)
 for(const {stamp} of views)assert.deepEqual(stamp,{...entry,id,address:familyPlan.address,owner,block:18,
  image:stampPreview({...entry,child:id})})
 head++
 owner=buyer
 const {stamp}=await stampQuery(request,rpc)
 assert.equal(calls.length,4)
 assert.equal(stamp.owner,buyer)
 assert.equal(stamp.block,19)
 assert.equal(stamp.recipient,recipient)
 assert.equal(stamp.image,views[0].stamp.image)
})

test('missing, invalid and failed reads never return a previous stamp or poison retries',async()=>{
 let value=[runtime,record(recipient)]
 const rpc=async(...items)=>{
  if(items[0][0]==='eth_blockNumber')return ['0x42']
  if(!value)throw Error('offline')
  return value
 }
 assert.equal((await stampQuery(request,rpc)).stamp.owner,recipient)
 for(value of [['0x','0x'],[runtime,'0x'+'00'.repeat(256)]])
  assert.deepEqual(await stampQuery(request,rpc),{stamp:null})
 for(value of [['0x01',record(recipient)],[runtime,record(zeroAddress)],[runtime,'0x'],
  [runtime,record(buyer,{recipient:zeroAddress})],[runtime,record(buyer,{share:99})],
  [runtime,record(buyer,{left:id})],[runtime,record(buyer,{variant:0})]])
  await assert.rejects(stampQuery(request,rpc),/proof/)
 value=null
 await assert.rejects(stampQuery(request,rpc),/offline/)
 value=[runtime,record(buyer)]
 assert.equal((await stampQuery(request,rpc)).stamp.owner,buyer)
})

test('the optimized view is byte-identical to the public tokenURI at the same KUB block',
 {skip:process.env.POSTWING_MAINNET_READ!=='1'},async()=>{
 const id='0x3be53353d1494d59a5b0bb833b8c3969aef38393bd76a55d22052d644ccab243'
 const {stamp}=await stampQuery({...request,id})
 const data=encodeFunctionData({abi,functionName:'tokenURI',args:[BigInt(id)]})
 const [result]=await read(['eth_call',[{to:familyPlan.address,data},toHex(stamp.block)]])
 const uri=decodeFunctionResult({abi,functionName:'tokenURI',data:result})
 assert.match(uri,/^data:application\/json;base64,/)
 const {image}=JSON.parse(Buffer.from(uri.split(',')[1],'base64').toString())
 assert.equal(stamp.image,image)
})
