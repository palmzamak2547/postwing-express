// Start only the selected destination's artwork. A fresh QR scan can also
// read today's public board while modules load. No session or action is sent.
;(()=>{
 const q=new URLSearchParams(location.search)
 const express=q.get('express')==='1',merge=q.get('merge')==='1'
 const portrait=matchMedia('(max-aspect-ratio: 4/5)').matches
 const phone=matchMedia('(max-width: 640px)').matches
 const cover=portrait?(phone?'cover-s':'cover'):(matchMedia('(max-width: 1040px)').matches?'sky-s':'sky')
 const scene=express?'postcard':merge?(portrait&&phone?'workshop':'forge'):cover
 const link=document.createElement('link')
 link.rel='preload';link.as='image';link.fetchPriority='high'
 link.href='/art/'+scene+'.webp'
 document.head.append(link)
 if(!express||!navigator.onLine||!globalThis.AbortSignal?.timeout)return
 window.postwingBoard=fetch('/api/post',{method:'POST',headers:{'X-Postwing':'1','Content-Type':'application/json'},
  body:JSON.stringify({op:'express'}),signal:AbortSignal.timeout(14000)})
  .then(r=>r.ok?r.json():null).catch(()=>null)
})()
