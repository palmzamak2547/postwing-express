// Read-only. The token is pinned to the Ethereum ↔ KUB pair published by KUB Bridge.
// See docs/USDT.md for sources, the dated receipt and the limits of these checks.
import {createPublicClient,erc20Abi,formatUnits,getAbiItem,getAddress,http,HttpRequestError,
  isAddress,isHash,TimeoutError,toEventSelector,zeroAddress,zeroHash} from 'viem'

const address='0x21CdC3706B8C7B1836Df0E533Dd884069521350B'
const genesis='0x8a0f3e54f57e9307b63470c37fbc34d41b45a7c63e3095a8d4511faff7158071'
export const USDT=Object.freeze({
  chainId:96,address,name:'Bridged Tether USD',symbol:'USDT',decimals:6,
  explorer:'https://kubscan.com/token/'+address
})
const event=getAbiItem({abi:erc20Abi,name:'Transfer'})
const signature=toEventSelector(event)
const txURL=tx=>'https://kubscan.com/tx/'+tx
const venueTx='0x1044e26ba38a9dfc00a3b37c5f7a00a91584b56ea13f5281e64a15bf4a66c3e5'
const venueTransfer=Object.freeze({
  block:37879893,blockHash:'0x808df9a8f75e1fcf3cfc3db2f4d04855cadfb5f9a06d884988023897d0a5959b',
  timestamp:1797278464,tx:venueTx,logIndex:0,amount:'1',amountRaw:'1000000',url:txURL(venueTx)
})
const thaiDay=ms=>new Date(ms+7*3600_000).toISOString().slice(0,10)
const check=ok=>{if(!ok)throw Error('usdt proof mismatch')}
const validHash=v=>typeof v==='string'&&isHash(v)&&v!==zeroHash
function transportFailure(error){
  for(let e=error;e;e=e.cause){
    if(e instanceof HttpRequestError||e instanceof TimeoutError||e.name==='TimeoutError'||e.name==='AbortError')return true
  }
  return false
}
const read=(client,blockNumber,functionName,args=[])=>client.readContract({
  address,abi:erc20Abi,functionName,args,blockNumber
})

// One budget for the whole read, including all log pages. Never accept an RPC URL from a player.
function connect(){
  const fetchOptions={signal:AbortSignal.timeout(3800),redirect:'error'}
  return createPublicClient({cacheTime:0,transport:http('https://rpc.kubchain.io',{
    fetchOptions,batch:true,retryCount:0
  })})
}

async function getBlock(client,number){
  const b=await client.getBlock(number==null?{blockTag:'latest'}:{blockNumber:number})
  check(b?.number>=0n&&validHash(b.hash)&&b.timestamp>0n&&(number==null||b.number===number))
  return b
}

async function settledHead(client,ms){
  const [chainId,base,top]=await Promise.all([client.getChainId(),getBlock(client,0n),getBlock(client)])
  const age=Math.floor(ms/1000)-Number(top.timestamp)
  check(chainId===USDT.chainId&&base.hash===genesis&&top.number>15n&&age>=-10&&age<=90)
  // Historical receipts remain readable after the public RPC has pruned old contract state.
  const n=top.number-15n
  const [head,name,symbol,decimals]=await Promise.all([
    getBlock(client,n),read(client,n,'name'),read(client,n,'symbol'),read(client,n,'decimals')
  ])
  check(top.timestamp>head.timestamp&&top.timestamp-head.timestamp<=120n)
  check(name===USDT.name&&symbol===USDT.symbol&&decimals===USDT.decimals)
  return head
}

// The 3s cadence is only an estimate. Prove both sides of midnight even with a server hint.
async function firstBlock(client,head,start,hint){
  let n=Number.isSafeInteger(hint)&&hint>1&&hint<=head.number
    ?BigInt(hint):head.number-(head.timestamp-start)/3n
  for(let i=0;i<5&&n>1n&&n<=head.number;i++){
    const [b,prev]=await Promise.all([getBlock(client,n),getBlock(client,n-1n)])
    check(b.parentHash===prev.hash&&b.timestamp>prev.timestamp)
    if(b.timestamp>=start&&prev.timestamp<start)return n
    n+=b.timestamp<start?(start-b.timestamp+2n)/3n:-(prev.timestamp-start)/3n-1n
  }
  throw Error('usdt day boundary')
}

const accountTopic=s=>/^0x0{24}[0-9a-f]{40}$/i.test(s)&&BigInt(s)>0n
function isTransfer(log){
  const [selector,from,to]=log.topics
  return !log.removed&&log.address.toLowerCase()===address.toLowerCase()&&
    log.topics.length===3&&selector===signature&&accountTopic(from)&&accountTopic(to)&&
    from.toLowerCase()!==to.toLowerCase()&&isHash(log.data)&&BigInt(log.data)>0n
}

async function transferProof(client,log,start,head){
  const {transactionHash:tx,logIndex,blockNumber,blockHash}=log
  check(validHash(tx)&&validHash(blockHash)&&Number.isSafeInteger(logIndex)&&logIndex>=0)
  const [block,receipt]=await Promise.all([
    getBlock(client,blockNumber),client.getTransactionReceipt({hash:tx})
  ])
  check(block.hash===blockHash&&block.timestamp>=start&&block.timestamp<=head.timestamp)
  check(receipt.status==='success'&&receipt.transactionHash===tx&&
    receipt.blockHash===blockHash&&receipt.blockNumber===blockNumber)
  const entry=receipt.logs.find(l=>l.logIndex===logIndex)
  check(entry&&isTransfer(entry)&&entry.transactionHash===tx&&entry.blockHash===blockHash&&
    entry.blockNumber===blockNumber&&entry.data===log.data&&entry.topics.every((v,i)=>v===log.topics[i]))
  const raw=BigInt(entry.data)
  return Object.freeze({block:Number(blockNumber),blockHash,timestamp:Number(block.timestamp),
    tx,logIndex,amount:formatUnits(raw,USDT.decimals),amountRaw:String(raw),url:txURL(tx)})
}

async function dailyTransfer(client,day,ms,hint){
  const start=BigInt(Date.parse(day+'T00:00:00+07:00')/1000)
  const head=await settledHead(client,ms)
  if(head.timestamp<start)return null
  const first=await firstBlock(client,head,start,hint)
  check(head.number-first<30000n)
  for(let fromBlock=first;fromBlock<=head.number;fromBlock+=5000n){
    const toBlock=fromBlock+4999n<head.number?fromBlock+4999n:head.number
    const logs=await client.getLogs({address,event,strict:true,fromBlock,toBlock})
    const log=logs.filter(isTransfer).sort((a,b)=>Number(a.blockNumber-b.blockNumber)||a.logIndex-b.logIndex)[0]
    if(log){
      check(log.blockNumber>=fromBlock&&log.blockNumber<=toBlock)
      return transferProof(client,log,start,head)
    }
  }
  return null
}

export function makeUsdtReader({open=connect,now=Date.now}={}){
  let cache,pending
  async function usdtDay(firstBlockNumber){
    const ms=now(),day=thaiDay(ms)
    if(cache?.day===day&&ms<cache.until)return {...cache.value,source:'cache'}
    if(pending?.day===day)return pending.promise
    const promise=(async()=>{
      let transfer
      try{
        transfer=await dailyTransfer(open(),day,ms,firstBlockNumber)
      }catch(error){
        if(transportFailure(error)&&ms>=venueTransfer.timestamp*1000&&
          day===thaiDay(now())&&day===thaiDay(venueTransfer.timestamp*1000)){
          return {source:'archive',day,token:USDT,transfer:venueTransfer}
        }
        return {source:'offline',day:thaiDay(now()),token:USDT,transfer:null}
      }
      if(day!==thaiDay(now()))return {source:'offline',day:thaiDay(now()),token:USDT,transfer:null}
      const value=Object.freeze({source:'rpc',day,token:USDT,transfer})
      cache={day,value,until:ms+(transfer?600_000:30_000)}
      return value
    })()
    pending={day,promise}
    try{return await promise}finally{if(pending?.promise===promise)pending=null}
  }

  // This is a public balance preview. The caller must separately prove wallet ownership.
  async function usdtBalance(wallet){
    if(typeof wallet!=='string'||!isAddress(wallet)||wallet===zeroAddress)throw Error('invalid address')
    const owner=getAddress(wallet)
    try{
      const client=open(),head=await settledHead(client,now())
      const raw=await read(client,head.number,'balanceOf',[owner])
      check(typeof raw==='bigint'&&raw>=0n)
      return {address:owner,block:Number(head.number),blockHash:head.hash,timestamp:Number(head.timestamp),
        raw:String(raw),balance:formatUnits(raw,USDT.decimals),eligible:raw>0n}
    }catch{throw Error('usdt unavailable')}
  }
  return {usdtDay,usdtBalance}
}

export const {usdtDay,usdtBalance}=makeUsdtReader()
