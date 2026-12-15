import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import {ROSTER,ownsUnit,HATS,fromBook} from '../public/js/roster.js'
import {NATURES,PALETTE,allowedTalents,assemble} from '../public/js/forge.js'
import {baseStats} from '../public/js/battle/catalog.js'
import {addCourier,forgeCourier} from '../public/js/progress.js'
import {MERGE_LIMIT} from '../public/js/merge.js'

const hash=value=>'0x'+createHash('sha256').update(JSON.stringify(value)).digest('hex')
const bytes32=/^0x[0-9a-f]{64}$/
const channels=hex=>hex.slice(1).match(/../g).map(c=>parseInt(c,16))
function tint(a,b,blend){
 const left=channels(a.hue),right=channels(b.hue)
 const target=left.map((x,i)=>blend(x,right[i]))
 const distance=color=>channels(PALETTE[color][0]).reduce((s,x,i)=>s+(x-target[i])**2,0)
 return Object.keys(PALETTE).sort((x,y)=>distance(x)-distance(y))[0]
}

// Score legal builds against the inherited base stats. Five different stat
// profiles and hats make the draw visible in battle without mixing raw stats
// into the replay format or permitting custom powers from the browser.
function hybrid(a,b,id,share,variant,existing){
 const blend=(x,y)=>(x*share+y*(100-share))/100
 const [primary,secondary]=share>=50?[a,b]:[b,a]
 const hats=[...new Set([primary.hat,secondary.hat,'star','pilot','flower','crown',...HATS])]
 const {role}=primary
 const kit={kind:secondary.kind,hat:hats[variant-1],role,color:tint(a,b,blend)}
 const stats=u=>baseStats(u.role,u.variant)
 const left=stats(a),right=stats(b)
 const keys=['hp','atk','speed','range','period','cost','cd']
 const distance=u=>{
   const actual=stats(u)
   return keys.reduce((total,k)=>total+(actual[k]/blend(left[k],right[k])-1)**2,0)
 }
 const skills=allowedTalents[role]
 const preferred=[...new Set([primary.skill,secondary.skill,...skills])].filter(k=>skills.includes(k))
 const profiles=new Map()
 for(const skill of preferred)for(const [mood] of NATURES){
   const spec=assemble({...kit,mood,skill},id,existing)
   if(!profiles.has(spec.variant))profiles.set(spec.variant,spec)
 }
 return [...profiles.values()].sort((x,y)=>distance(x)-distance(y))[variant-1]
}

// The local alias is needed by pre-existing offline battle logs. Identity
// used for breeding is assigned independently when the forge is committed.
export function forgeParent(p,{kit,id}){
 const info=forgeCourier(p,assemble(kit,id,p.forged))
 p._genes??={}
 p._genes[id]=randomBytes(32).toString('hex')
 return info
}

// A courier's public ID matches its lineage record. The identity of a
// hybrid is the original child hash, including when borrowed by a friend.
const fingerprint=(p,owner,id,mac)=>p.merges?.[id]?.child||p._identities?.[id]||
 '0x'+mac('parent.v1',JSON.stringify([owner,id,p._genes?.[id]||null]))

// Pin issued IDs in the existing profile transaction. Recover any parent
// already referenced by a v38 family before filling in older collections.
export function pinIdentities(p,owner,mac){
 if(!p._identities){
  p._identities={}
  for(const m of Object.values(p.merges||{})){
   m.parents.forEach((id,i)=>{
    const ref=i?m.right:m.left
    if(ownsUnit(p,id)&&bytes32.test(ref))p._identities[id]=ref
   })
  }
 }
 for(const key of Object.keys(p.units)){
  if(p._identities[key])continue
  const id=/^\d+$/.test(key)?Number(key):key
  p._identities[key]=fingerprint(p,owner,id,mac)
 }
}

// A signed link permits a cross-player pairing only while this hybrid
// remains captain. Its owner's private leader revision prevents a revoked
// link from becoming valid again if the same captain later returns.
const captain=(p,id)=>typeof id==='string'&&/^fm[a-f0-9]{16}$/.test(id)&&
 p&&!p.demo&&p.team[0]===id&&ownsUnit(p,id)&&bytes32.test(p.merges?.[id]?.child)
const sign=(mac,p,payload)=>mac('merge-invite.v1',payload+'.'+(p._leaderRev||0))
const seconds=()=>Math.floor(Date.now()/1000)
async function verifyInvite(invite,receiver,mac,loadPlayer){
 const match=typeof invite==='string'&&invite.match(/^(([A-Z2-9]{10})\.(fm[a-f0-9]{16})\.(\d{10}))\.([a-f0-9]{64})$/)
 if(!match||Number(match[4])<=seconds())throw Error('expired')
 const [,payload,owner,id,,signature]=match
 const p=(await loadPlayer(owner))?.state
 if(!captain(p,id)||!timingSafeEqual(Buffer.from(signature),Buffer.from(sign(mac,p,payload))))throw Error('expired')
 if(owner===receiver)throw Error('friend')
 return {hero:fromBook(p,id),owner,fingerprint:fingerprint(p,owner,id,mac)}
}
export async function mergeRequest(body,player,mac,loadPlayer){
 if(Object.keys(body).length!==2)throw Error('input')
 if(body.op==='courier-id'){
   if(!Object.hasOwn(body,'id'))throw Error('input')
   const p=(await loadPlayer(player))?.state
   if(!p||p.demo)throw Error('guest')
   if(!ownsUnit(p,body.id))throw Error('unit')
   return {id:body.id,hash:fingerprint(p,player,body.id,mac)}
 }
 if(body.op==='merge-invite'){
   const p=(await loadPlayer(player))?.state
   if(!captain(p,body.id))throw Error('unit')
   const payload=[player,body.id,seconds()+86400].join('.')
   return {invite:payload+'.'+sign(mac,p,payload)}
 }
 if(body.op!=='merge-preview')throw Error('input')
 const {hero,owner}=await verifyInvite(body.invite,player,mac,loadPlayer)
 return {hero,owner}
}

export async function mergeCourier(p,owner,cmd,mac,proof,loadPlayer){
 if(p.demo)throw Error('guest')
 const borrowing=Object.hasOwn(cmd,'invite')
 if(cmd.type!=='merge'||Object.keys(cmd).length!==(borrowing?3:2))throw Error('input')
 const {ids}=cmd
 if(!Array.isArray(ids)||ids.length!==2||ids[0]===ids[1]||!ownsUnit(p,ids[0]))throw Error('unit')
 // Re-read the lending account for the actual merge, never trust a preview.
 const guest=borrowing?await verifyInvite(cmd.invite,owner,mac,loadPlayer):null
 if(guest?ids[1]!==guest.hero.id||ownsUnit(p,ids[1]):!ownsUnit(p,ids[1]))throw Error('unit')
 const parents=[...ids].sort()
 if(Object.values(p.merges||{}).some(row=>parents.every(id=>row.parents.includes(id))))throw Error('used')
 const count=p.mergeDay?.day===p.day?p.mergeDay.count:0
 if(count>=MERGE_LIMIT||Object.keys(p.forged).length>=40)throw Error('limit')

 const [a,b]=parents.map(id=>id===guest?.hero.id?guest.hero:p.forged[id]||ROSTER[id])
 const recipe=hash(['postwing/recipe/v1',...[a.kind,b.kind].sort()])
 const [left,right]=parents.map(id=>id===guest?.hero.id?guest.fingerprint:fingerprint(p,owner,id,mac))
 // Previously revealed parent hashes must not predict a new combination.
 const seed=mac('mix.v1',JSON.stringify([recipe,left,right]))
 const variant=1+parseInt(seed.slice(0,8),16)%5
 const share=30+parseInt(seed.slice(8,16),16)%41
 const id='fm'+randomBytes(8).toString('hex')
 const child='0x'+mac('child.v1',JSON.stringify([owner,id,left,right]))
 const spec=hybrid(a,b,id,share,variant,p.forged)

 // Both the save and the first-discovery row commit in pw_commit. The
 // unique proof key makes simultaneous first finds conflict and roll back.
 const key='family.v1.'+recipe+'.'+variant
 const prior=await proof(key)
 if(prior&&(prior.kind!=='family'||!bytes32.test(prior.data?.discoverer)))throw Error('proof')
 const claimant='0x'+mac('discoverer',owner)
 const discoverer=prior?.data.discoverer||claimant
 const record=prior?null:{id:key,kind:'family',data:{discoverer}}
 const info=addCourier(p,spec)
 p.merges??={}
 p.merges[id]={parents,share,variant,recipe,left,right,child,discoverer,first:discoverer===claimant}
 if(guest)p.merges[id].guest={id:guest.hero.id,name:guest.hero.name,owner:guest.owner}
 p.mergeDay={day:p.day,count:count+1}
 return {info,record}
}
