import test from 'node:test'
import assert from 'node:assert/strict'
import {TALENTS,createBattle,act} from '../public/js/battle.js'
import {trainingDetail} from '../public/js/training-detail.js'
import {resolveUnit,ROSTER} from '../public/js/roster.js'
import {stage} from '../public/js/stages.js'
import {assemble,parseKit,safeKit,partNames} from '../public/js/forge.js'

test('current and proposed talent values across both forms, including fixed effects',()=>{
 for(const skill of Object.keys(TALENTS)){
   const u={...resolveUnit(0),skill}
   const fixed=['scope','tempo','bell','beacon'].includes(skill)
   for(const evolved of [false,true]){
     const values=new Set()
     for(let rank=1;rank<=10;rank++){
       const offer=trainingDetail({...u,evolved},rank)
       assert.equal(offer.fixed,fixed,skill)
       for(const lang of ['th','en'])for(const field of ['label','value','desc']){
         const text=offer[field][lang]
         assert(text&&!/undefined|NaN/.test(text),skill)
       }
       values.add(offer.value.en)
     }
     assert.equal(values.size,10,skill)
   }
 }
 assert.deepEqual([1,2,3].map(rank=>trainingDetail(resolveUnit(0),rank).value.th),['40%','41.24%','42.48%'])
 assert.match(trainingDetail(resolveUnit(0),3).desc.th,/42.48%/)
 assert.match(trainingDetail(resolveUnit(1,{rank:10,evolved:true})).desc.en,/43.17%/)
})

test('training page shows the actual rank-adjusted hit before leadership and target buffs',()=>{
 for(const row of ROSTER)for(const rank of [1,2,6,10])for(const evolved of [false,true]){
   const u=resolveUnit(row.id,{rank,evolved,level:evolved?60:5,gear:4})
   const others=[0,1,2,3,4,5].filter(k=>k!==row.id).slice(0,4).map(k=>resolveUnit(k))
   const team=[others[0],u,...others.slice(1)]
   const g=createBattle({team,stage:stage(0),seed:4455})
   g.energy=100
   act(g,1)
   const actual=g.units.find(a=>a.id===row.id)
   assert.equal(actual.atk,trainingDetail(u).attack)
   assert.equal(actual.potency,1+.031*(rank-1)+(evolved?.16:0))
 }
})

test('Thai segment boundaries, diving verbs and scarf colours do not override species or coat',()=>{
 const texts=['นากนักดำน้ำสีฟ้าจากตรัง ผูกผ้าพันคอส้ม เป่าฟองผลักศัตรูให้เพื่อนส่งจดหมาย','A blue diving otter from Trang with an orange scarf, blowing bubbles to push enemies back']
 for(const s of texts)for(const model of [null,{kind:'axolotl',color:'red',role:'medic',skill:'lumi'}]){
   const kit=parseKit(s,model)
   assert.equal(safeKit(kit),true)
   const u=assemble(kit,'f11111')
   assert.deepEqual([u.kind,u.color,u.trim,u.origin,u.skill],['otter','blue','orange',15,'pulse'])
   for(const color of partNames.color)assert(safeKit({...kit,trim:color}))
   for(const bad of ['http','blue red',[],5,null])assert.equal(safeKit({...kit,trim:bad}),false)
 }
 assert.equal(parseKit('a purple cat with a rainbow scarf').trim,'rainbow')
 assert.equal(parseKit('นากนักดำน้ำสีขาวผ้าพันคอสีเหลือง').color,'white')
})

test('Thai food names and incidental scenery do not repaint an explicit coat, including cached model responses',()=>{
 for(const model of [null,{color:'purple'}]){
   const kit=parseKit('แมวสีส้มชอบกินข้าวเหนียวมะม่วง คอยรักษาเพื่อนที่บาดเจ็บ',model)
   assert.deepEqual([kit.kind,kit.color,kit.role],['cat','orange','medic'])
   assert.equal(parseKit('แมวส้มชอบมะม่วง',model).color,'orange')
   assert.equal(parseKit('นกฮูกสีแดงในทุ่งดอกไม้สีเหลือง',model).color,'red')
   assert.equal(parseKit('แมวสีม่วงชอบกินส้มโอ',model).color,'purple')
 }
})

import {trainingQuotes,cost,MAX_LEVEL,MAX_RANK,MAX_GEAR} from '../public/js/economy.js'
import {newProfile,change} from '../public/js/progress.js'

test('each visible training quote agrees with the server command, including partial batches and caps',()=>{
 const keys=['coin','plume','thread']
 const rich={coin:10**6,plume:1000,thread:1000}
 for(const [kind,cap] of [['level',MAX_LEVEL],['gear',MAX_GEAR],['rank',MAX_RANK]]){
   for(let n=kind==='gear'?0:1;n<=cap;n++){
     const p=newProfile()
     p.units[0][kind]=n
     const bill=cost(p.units[0],kind)
     const wallets=[rich,{coin:0,plume:0,thread:0},{coin:554,thread:3,plume:5},{}]
     // Every affordable partial prefix and a shortage of one of each resource.
     const total={}
     for(let j=0;j<Math.min(kind==='level'?10:5,cap-n);j++){
       const step=cost({...p.units[0],[kind]:n+j},kind)
       for(const k in step)total[k]=(total[k]||0)+step[k]
       wallets.push({...rich,...total})
       for(const k in total)wallets.push({...rich,...total,[k]:total[k]-1})
     }
     for(const w of wallets){
       const user={...p,...w},initial=JSON.stringify(user)
       const quotes=trainingQuotes(user,user.units[0],kind)
       assert.equal(JSON.stringify(user),initial)
       if(n===cap){assert.deepEqual(quotes,[]);continue}
       assert(quotes.length>=1)
       assert.equal(quotes[0].amount,1)
       const expected=new Set()
       for(const amount of kind==='level'?[1,5,10]:[1,5]){
         const copy=structuredClone(user)
         const cmd={type:'upgrade',kind,id:0,amount}
         if(!quotes[0].done){
            assert.throws(()=>change(copy,cmd),/funds/)
            assert.deepEqual(quotes,[{amount:1,done:0,price:bill}])
            break
         }
         const {done}=change(copy,cmd)
         if(expected.has(done))continue
         expected.add(done)
         const quote=quotes[expected.size-1]
         assert.equal(done,quote.done)
         assert.equal(amount,quote.amount)
         assert.equal(copy.units[0][kind],n+done)
         for(const k of keys)assert.equal(user[k]-copy[k],quote.price[k]||0)
       }
       assert.equal(quotes.length,expected.size||1)
     }
   }
 }
 assert.deepEqual(trainingQuotes(newProfile(),resolveUnit(0),'not-an-upgrade'),[])
})

