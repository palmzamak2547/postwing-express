import test from 'node:test'
import assert from 'node:assert/strict'
import {startPractice} from '../scripts/dev.mjs'

test('two local sessions can forge, borrow, save a defense and settle a practice duel without touching cloud services',async t=>{
  process.env.POSTWING_KUB_KEY='must-not-be-used'
  process.env.OPENAI_API_KEY='must-not-be-used'
  process.env.DEEPSEEK_API_KEY='must-not-be-used'
  const app=await startPractice()
  t.after(()=>app.close())
  assert.equal(process.env.POSTWING_KUB_KEY,undefined)
  assert.equal(process.env.OPENAI_API_KEY,undefined)
  assert.equal(process.env.DEEPSEEK_API_KEY,undefined)
  const guest=()=>{
    let cookie=''
    return async (body,headers={})=>{
      const res=await fetch(app.url+'/api/post',{method:'POST',headers:{
        'Content-Type':'application/json','X-Postwing':'1',cookie,...headers
      },body:JSON.stringify(body)})
      if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
      return res.json()
    }
  }
  const a=guest(),b=guest()
  assert.equal((await a({op:'open'},{Origin:'https://other.invalid'})).error,'denied')
  assert.equal((await a({op:'arena'})).error,'guest')
  const one=await a({op:'open'}),two=await b({op:'open'})
  assert.ok(one.id&&two.id&&one.id!==two.id)
  assert.equal((await a({op:'open'})).id,one.id)
  assert.equal((await a({op:'status'})).status.canSign,false)
  const make=await a({op:'design',provider:'openai',description:'แมวสีส้มชอบกินข้าวเหนียวมะม่วง คอยรักษาเพื่อนที่บาดเจ็บ'})
  assert.equal(make.engine,'local')
  assert.equal(make.kit.color,'orange')
  const cmd=(rev,n,data)=>({op:'do',rev,key:n.toString(16).padStart(32,'0'),cmd:data})
  const forge=cmd(0,1,{type:'forge',kit:make.kit,id:'forange'})
  assert.equal((await a(forge)).p.team[0],'forange')
  assert.equal((await a(forge)).info.duplicate,true)
  const friend={type:'friend',id:two.id}
  assert.equal((await a(cmd(0,2,friend))).error,'conflict')
  assert.equal((await a(cmd(1,2,friend))).p.helper,two.id)
  assert.equal((await b(cmd(0,3,{type:'defense',ids:two.p.team,style:'hold'}))).rev,1)
  assert.equal((await a({op:'arena'})).players[0].id,two.id)
  const team=(await a({op:'open'})).p.team
  assert.equal((await a(cmd(2,7,{type:'defense',ids:team,style:'rush'}))).rev,3)
  const paired=await a(cmd(3,4,{type:'pair',id:two.id}))
  const pid=paired.info.pair.pid
  const result=await a(cmd(4,5,{type:'concede',pid}))
  assert.equal(result.rev,5)
  assert.equal(result.info.voucher,undefined)
  assert.equal(result.p.active,null)
  assert.equal((await b({op:'arena'})).board[0].id,one.id)
  assert.equal((await a(cmd(5,6,{type:'concede',pid}))).error,'expired')
  assert.equal((await a({op:'open'})).rev,5)
  assert.equal((await fetch(app.url+'/.postwing/dev-4111.json')).status,404)
})
