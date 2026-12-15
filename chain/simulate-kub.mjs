// KUB Testnet read-only simulation. No wallet, secret, state override or
// network write. Callers supply the fixed public exhibits and artifact.
// Only signed wire fields and public bytecode go to the RPC.
import {
  decodeErrorResult, decodeEventLog, decodeFunctionResult, encodeDeployData,
  encodeFunctionData, getContractAddress, hexToBytes, keccak256, toHex,
} from 'viem'
import {
  CHAIN_ID, DEPLOYER, GENESIS, HASH, RPC, SIGNER, TARGET, ZERO,
  canonical, commit, loanMatch, voucherDigest,
} from './protocol.js'

const METHOD = 'eth_simulateV1'
const OTHER = getContractAddress({from:DEPLOYER,nonce:1n})
const hash = data => keccak256(toHex(canonical(data)))
const guard = (ok,label) => { if (!ok) throw Error('simulation-'+label) }
const eq = (a,b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase()
const toNumber = x => {
  const value = Number(x)
  guard(x != null && Number.isSafeInteger(value) && value >= 0,'integer')
  return value
}
function readProof(file,kind) {
  const proof = file?.voucher || file
  guard(proof?.kind === kind && !!proof.anchor,'exhibit')
  voucherDigest(proof)
  const m = proof.typedData.message, evidence = file.evidence || file
  if (kind === 'mint') {
    guard(evidence.spec && commit('spec',evidence.spec) === m.spec &&
      commit('player',evidence.spec.creator) === m.player,'spec')
  }
  if (kind === 'result') {
    guard(evidence.match && commit('replay',evidence.match) === m.replay &&
      (evidence.match.result?.outcome === 'win') === m.won,'replay')
  }
  if (kind==='usage' && evidence.match) {
    const loan=evidence.match
    guard(loan.pid===evidence.pid && loan.token===m.uses[0] &&
      commit('player',loan.borrower)===m.player && commit('match',loanMatch(loan))===m.matchId,'loan-data')
  } else if (evidence.pid && kind !== 'mint') guard(commit('match',evidence.pid) === m.matchId,'match')
  if (evidence.owner) guard(commit('player',evidence.owner) === m.player,'owner')
  if (evidence.season) guard(commit('season',evidence.season) === m.season,'season')
  return proof
}

// Compiled once by chain/simulate.mjs. No Solidity compiler on the read path.
function buildSimulation(artifact, files) {
  guard(Array.isArray(artifact?.abi) && artifact.bytecode?.length < 99000 &&
    keccak256(artifact.bytecode) === artifact.initHash && HASH.test(artifact.maskedRuntimeHash),'artifact')
  guard(getContractAddress({from:DEPLOYER,nonce:0n}) === TARGET,'address')
  const Goldwing = readProof(files.Goldwing,'mint'), PvP = readProof(files.PvP,'result')
  const Moss = files.Moss && readProof(files.Moss,'mint')
  const Borrow = files.Borrow && readProof(files.Borrow,'usage')
  const gold = Goldwing.typedData.message, ranked = PvP.typedData.message
  const moss = Moss?.typedData.message, loan = Borrow?.typedData.message
  guard(!loan || (moss && loan.player !== moss.player && loan.uses.length === 1 && loan.uses[0] === moss.nonce),'loan')
  guard(gold.form === 0 && ranked.uses.length === 0 && (!moss || moss.form === 1),'sample')
  const anchor = Goldwing.anchor
  for (const v of [PvP,Moss,Borrow].filter(Boolean)) {
    guard(v.anchor.hash === anchor.hash && v.anchor.number === anchor.number,'day')
  }
  const {abi} = artifact
  const creation = encodeDeployData({abi,bytecode:artifact.bytecode,args:[SIGNER]})
  const calls = [], steps = []
  function call(id,fn,args=[],error=null,to=TARGET) {
    const data = fn ? encodeFunctionData({abi,functionName:fn,args}) : creation
    const gas = fn ? 400000 : 3800000
    calls.push({from:DEPLOYER,...(fn ? {to} : {}),gas:toHex(gas),data})
    steps.push({id,fn,error,to})
  }
  function action(id,fn,v,patch={},error=null,to=TARGET,signature=v.signature) {
    call(id,fn,[{...v.typedData.message,...patch},signature],error,to)
  }

  // Both constructors execute unmodified in the simulated block. The same
  // deployer at nonce one gives a second domain without inventing a key.
  call('deploy.target',null)
  call('deploy.other',null,[],null,OTHER)
  call('domain.target','eip712Domain')
  call('domain.other','eip712Domain',[],null,OTHER)
  call('signer.target','signer')
  call('signer.other','signer',[],null,OTHER)
  call('supply.before','supply')
  action('gold.wrongDomain','mint',Goldwing,{},'InvalidSigner',OTHER)
  action('gold.wrongProof','mint',Goldwing,{},'InvalidSigner',TARGET,PvP.signature)
  action('gold.changedNonce','mint',Goldwing,{nonce:ZERO},'InvalidClaim')
  action('gold.changedForm','mint',Goldwing,{form:1},'InvalidClaim')
  action('gold.mint','mint',Goldwing)
  action('gold.replay','mint',Goldwing,{},'AlreadyStamped')
  action('pvp.wrongDomain','record',PvP,{},'InvalidSigner',OTHER)
  action('pvp.changedNonce','record',PvP,{nonce:ZERO},'InvalidClaim')
  action('pvp.changedScore','record',PvP,{score:ranked.score+1},'InvalidSigner')
  action('pvp.changedReplay','record',PvP,{replay:ranked.matchId},'InvalidSigner')
  action('pvp.addedCredit','record',PvP,{uses:[gold.nonce]},'InvalidSigner')
  action('pvp.record','record',PvP)
  action('pvp.replay','record',PvP,{},'AlreadyStamped')
  call('pvp.standing','standings',[ranked.season,ranked.player])
  call('pvp.rank','rankPage',[ranked.season,ranked.player,0n])
  if (moss) {
    action('moss.mint','mint',Moss)
    action('moss.replay','mint',Moss,{},'AlreadyStamped')
    call('moss.creditsBefore','creatorCredits',[moss.player])
    if (loan) {
      action('borrow.changedToken','credit',Borrow,{uses:[gold.nonce]},'InvalidSigner')
      action('borrow.credit','credit',Borrow)
      action('borrow.replay','credit',Borrow,{},'AlreadyStamped')
      call('borrow.credited','credited',[loan.matchId,moss.nonce])
    }
  }
  for (const [name,m] of [['Goldwing',gold],['Moss',moss]]) {
    if (!m) continue
    call(name+'.owner','ownerOf',[BigInt(m.nonce)])
    call(name+'.courier','couriers',[m.nonce])
    call(name+'.credits','creatorCredits',[m.player])
  }
  call('supply.after','supply')
  const request = { jsonrpc:'2.0',id:1,method:METHOD,params:[{
    blockStateCalls:[{calls}], validation:false, traceTransfers:false, returnFullTransactions:false,
  },'latest'] }
  const proofs = {Goldwing,PvP,Moss,Borrow}
  return {request,steps,artifact,anchor,proofs,creationHash:keccak256(creation)}
}

function checkRuntime(artifact,data) {
  const bytes = hexToBytes(data)
  guard(bytes.length === artifact.runtimeBytes,'runtime-length')
  for (const {start,length} of artifact.immutableReferences) {
    guard(length === 32 && start >= 0 && start + length <= bytes.length,'immutable')
    bytes.fill(0,start,start+length)
  }
  guard(keccak256(bytes) === artifact.maskedRuntimeHash,'runtime-hash')
  return keccak256(data)
}
function readLogs(abi,response) {
  return (response.logs || []).map(log => {
    guard(eq(log.address,TARGET),'event-address')
    return decodeEventLog({abi,data:log.data,topics:log.topics,strict:true})
  })
}
function event(logs,name) {
  const matching = logs.filter(row => row.eventName === name)
  guard(matching.length === 1,'event-'+name)
  return matching[0].args
}
function stamp(logs,voucher) {
  const row = event(logs,'Stamped')
  guard(row.nonce === voucher.typedData.message.nonce && row.digest === voucher.digest,'stamp')
}
function mintEvents(logs,voucher) {
  stamp(logs,voucher)
  const transfer = event(logs,'Transfer'), minted = event(logs,'Postmarked')
  const m = voucher.typedData.message
  guard(BigInt(transfer.from) === 0n && eq(transfer.to,m.recipient) && transfer.tokenId === BigInt(m.nonce),'transfer')
  guard(minted.token === m.nonce && minted.creator === m.player && eq(minted.firstOwner,m.recipient) &&
    minted.spec === m.spec && minted.form === m.form,'postmark')
}

function decodeSimulation(plan,raw) {
  const {steps,artifact,anchor} = plan
  const block = raw?.result?.[0]
  guard(raw?.id === 1 && !raw.error && raw.result?.length === 1 && block?.calls?.length === steps.length,'response')
  const simulatedBlock = toNumber(block.number)
  guard(simulatedBlock > anchor.number && HASH.test(block.parentHash),'parent')
  const values = {}, checks = [], runtimeHashes = {}, logs = {}
  for (const [i,step] of steps.entries()) {
    const {id,fn,error} = step, c = block.calls[i]
    const status = toNumber(c.status)
    const row = {id,status:error ? 'reverted' : 'ok',gasUsed:toNumber(c.gasUsed)}
    if (error) {
      guard(status === 0 && !c.logs?.length,'expected-revert-'+id)
      const data = c.error?.data || c.returnData
      guard(/^0x[0-9a-f]{8}$/i.test(data),'revert-data-'+id)
      const decoded = decodeErrorResult({abi:artifact.abi,data})
      guard(decoded.errorName === error,'revert-kind-'+id)
      row.error = error
    } else {
      guard(status === 1 && !c.error,'failed-'+id)
      if (!fn) runtimeHashes[id] = checkRuntime(artifact,c.returnData)
      else {
        values[id] = decodeFunctionResult({abi:artifact.abi,functionName:fn,data:c.returnData})
        logs[id] = readLogs(artifact.abi,c)
        if (logs[id].length) row.events = logs[id].map(log => log.eventName)
      }
    }
    checks.push(row)
  }
  return {block,simulatedBlock,values,checks,runtimeHashes,logs}
}
function inspectSimulation(plan,raw) {
  const {anchor,proofs} = plan
  const {Goldwing,PvP,Moss,Borrow} = proofs
  const r = PvP.typedData.message
  const {block,simulatedBlock,values,checks,runtimeHashes,logs}=decodeSimulation(plan,raw)
  for (const [id,target] of [['target',TARGET],['other',OTHER]]) {
    const [,name,version,chain,address] = values['domain.'+id]
    guard(name === 'POSTWING' && version === '1' && toNumber(chain) === CHAIN_ID && eq(address,target),'domain-'+id)
    guard(eq(values['signer.'+id],SIGNER),'signer-'+id)
  }
  const supply = toNumber(values['supply.after'])
  guard(values['supply.before'] === 0n && supply === (Moss ? 2 : 1),'supply')
  mintEvents(logs['gold.mint'],Goldwing)
  if (Moss) {
    mintEvents(logs['moss.mint'],Moss)
    guard(values['moss.creditsBefore'] === 0n,'previous-credits')
  }
  const couriers = {}
  for (const [name,v] of [['Goldwing',Goldwing],['Moss',Moss]]) {
    if (!v) continue
    const m = v.typedData.message
    const [creator,spec,first,uses,form] = values[name+'.courier']
    const credits = toNumber(values[name+'.credits'])
    guard(creator === m.player && spec === m.spec && eq(first,m.recipient) &&
      eq(values[name+'.owner'],m.recipient) && form === m.form,'courier-'+name)
    guard(uses === Number(!!Borrow && name === 'Moss') &&
      credits === Number(!!Borrow && creator === Moss.typedData.message.player),'credit-'+name)
    couriers[name] = {ownerMatches:true,form,uses,credits}
  }
  stamp(logs['pvp.record'],PvP)
  const rated = event(logs['pvp.record'],'Rated')
  guard(rated.player === r.player && rated.season === r.season && rated.matchId === r.matchId &&
    rated.replay === r.replay && rated.score === r.score && rated.won === r.won && toNumber(rated.time) === r.time,'rated')
  const [time,score,wins,losses,lastMatch] = values['pvp.standing']
  const [ahead,next,total] = values['pvp.rank']
  guard(toNumber(time) === r.time && score === r.score && wins === Number(r.won) && losses === Number(!r.won) &&
    lastMatch === r.matchId && ahead === 0n && next === 1n && total === 1n,'ranking')
  if (Borrow) {
    stamp(logs['borrow.credit'],Borrow)
    const use = event(logs['borrow.credit'],'OutOnLoan')
    const m = Moss.typedData.message, u = Borrow.typedData.message
    guard(use.token === m.nonce && use.creator === m.player && use.matchId === u.matchId &&
      use.player === u.player && values['borrow.credited'] === true,'borrow')
  }
  return {
    simulated:true,broadcast:false,method:METHOD,chainId:CHAIN_ID,
    parentBlock:simulatedBlock-1,parentHash:block.parentHash,simulatedBlock,anchorBlock:anchor.number,
    supply,couriers,pvp:{score,wins,losses,rank:1+toNumber(ahead),total:toNumber(total)},
    calls:checks.length,reverted:checks.filter(x=>x.error).length,checks,runtimeHashes,
    requestHash:hash(plan.request),creationHash:plan.creationHash,
  }
}

// Drop synthetic transaction and block hashes. These are simulated events,
// not transaction receipts. Keep every field needed to replay the checks.
function simulationEvidence(raw) {
  const {number,parentHash,calls} = raw.result[0]
  const reduced = calls.map(({status,gasUsed,returnData,error,logs}) => ({
    status,gasUsed,returnData,
    ...(error ? {error:{code:error.code,...(error.data ? {data:error.data} : {})}} : {}),
    logs:(logs || []).map(({address,topics,data})=>({address,topics,data})),
  }))
  return {jsonrpc:'2.0',id:1,result:[{number,parentHash,calls:reduced}]}
}

async function runKUBSimulation(artifact,files,options) {
  return executePlan(buildSimulation(artifact,files),inspectSimulation,options)
}
async function executePlan(plan,inspect,{capture} = {}) {
  const signal = AbortSignal.timeout(12000)
  // Endpoints, HTTP method and JSON-RPC method allowlist are fixed. No
  // user-provided transaction or URL can enter the request.
  async function rpc(method,params=[]) {
    guard(['eth_chainId','eth_getBlockByNumber','eth_getTransactionCount','eth_getCode',METHOD].includes(method),'method')
    const response = await fetch(RPC,{
      method:'POST',redirect:'error',credentials:'omit',cache:'no-store',signal,
      headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),
    })
    guard(response.ok,'http-'+response.status)
    const packet = await response.json()
    guard(packet?.id === 1 && !packet.error && packet.result != null,'rpc-'+method+'-'+(packet.error?.code || 'empty'))
    return packet
  }
  const header = async number => {
    const {result:b} = await rpc('eth_getBlockByNumber',[toHex(number),false])
    guard(toNumber(b.number) === number && HASH.test(b.hash),'block')
    return {number,hash:b.hash,timestamp:toNumber(b.timestamp)}
  }
  const snapshot = async () => {
    const [nonce,code] = await Promise.all([
      rpc('eth_getTransactionCount',[DEPLOYER,'latest']),rpc('eth_getCode',[TARGET,'latest']),
    ])
    guard(toNumber(nonce.result) === 0 && code.result === '0x','target-in-use')
    return {deployerNonce:0,targetCode:'0x'}
  }
  const [chain,genesis,anchor,before] = await Promise.all([
    rpc('eth_chainId'),header(0),header(plan.anchor.number),snapshot(),
  ])
  guard(toNumber(chain.result) === CHAIN_ID && genesis.hash === GENESIS,'chain')
  guard(anchor.hash === plan.anchor.hash && anchor.timestamp === plan.anchor.timestamp,'anchor')
  const raw = await rpc(METHOD,plan.request.params)
  if (capture) capture(simulationEvidence(raw))
  const summary = inspect(plan,raw)
  const [parent,after] = await Promise.all([header(summary.parentBlock),snapshot()])
  guard(parent.hash === summary.parentHash,'parent-hash')
  return {...summary,contractInstalled:false,parentTimestamp:parent.timestamp,
    observedAt:new Date().toISOString(),genesisHash:genesis.hash,anchorHash:anchor.hash,before,after}
}

export {buildSimulation,inspectSimulation,runKUBSimulation,simulationEvidence}
export {readProof,stamp,mintEvents,decodeSimulation,executePlan,guard,eq,toNumber,event,hash}
