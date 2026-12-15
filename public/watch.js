// Native media controls obscure the QR on a phone at the final frame.
const film=document.querySelector('video'),card=document.querySelector('.finish')
function restoreVideo(){
 if(card.hidden)return
 card.hidden=true
 film.inert=false
}
film.addEventListener('ended',()=>{
 if(!film.ended)return
 const focused=document.activeElement===film
 film.inert=true
 card.hidden=false
 if(focused)card.querySelector('.watch-copy a').focus({preventScroll:true})
})
film.addEventListener('play',restoreVideo)
film.addEventListener('seeking',restoreVideo)
card.querySelector('.replay').addEventListener('click',()=>{
 restoreVideo()
 film.currentTime=0
 film.focus({preventScroll:true})
 film.play().catch(()=>{ /* native controls stay available */ })
})
