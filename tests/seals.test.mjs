import test from 'node:test'
import assert from 'node:assert/strict'
import {createSealReader} from '../public/js/seals.js'

const child=i=>'0x'+i.toString(16).padStart(64,'0')

test('team and detail views share pending checks without dropping later ids',async()=>{
 const ids=Array.from({length:55},(_,i)=>child(i+1))
 const reads=[]
 let active=0,peak=0
 const book=createSealReader(async id=>{
   reads.push(id)
   peak=Math.max(peak,++active)
   await new Promise(resolve=>setImmediate(resolve))
   active--
   return {stamp:{id}}
 })
 const team=book.checkSeals([...ids,ids[1],undefined,'bad'])
 const card=book.checkSeals([ids[0],child(56)])
 assert.equal(book.sealState(ids[0]),'checking')
 assert.equal(book.isSealed(ids[0]),false)
 assert.deepEqual(await Promise.all([team,card]),[true,true])
 assert.equal(peak,3)
 assert.equal(reads.length,56)
 assert.ok([...ids,child(56)].every(book.isSealed))
 await book.checkSeals(ids)
 assert.equal(reads.length,56)
})

test('only a matching entry is minted, failures and absent stamps can be rechecked',async()=>{
 let retry=false
 const book=createSealReader(async id=>{
   if(retry)return {stamp:{id}}
   if(id===child(1))throw Error('offline')
   if(id===child(2))return {stamp:null}
   if(id===child(3))return {stamp:{id:child(4)}}
   return {}
 })
 const ids=[1,2,3,4].map(child)
 assert.equal(await book.checkSeals(ids),false)
 assert.deepEqual(ids.map(book.sealState),['error','missing','error','error'])
 assert.equal(ids.some(book.isSealed),false)
 retry=true
 assert.equal(await book.checkSeals(ids),true)
 assert.ok(ids.every(book.isSealed))
})
