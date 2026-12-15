// The standalone wallet pages use the game's language, without loading game code.
const url=new URL(location.href)
const requested=url.searchParams.get('lang')
let settings={}
try{settings=JSON.parse(localStorage.getItem('pw.settings'))||{}}catch{}
const lang=['th','en'].includes(requested)?requested:settings.lang==='th'?'th':'en'
export const t=(th,en)=>lang==='th'?th:en
export class WalletNotice extends Error {}
document.documentElement.lang=lang
if(lang==='en'){
  for(const node of document.querySelectorAll('[data-en]')){
    const label=Array.from(node.childNodes).find(child=>child.nodeType===Node.TEXT_NODE&&child.textContent.trim())
    if(label)label.textContent=node.dataset.en
  }
}
// Only change languages on request. Never copy wallet or transaction state.
const switcher=document.getElementById('wallet-language')
const other=t('en','th')
switcher.textContent=t('EN','ไทย')
switcher.lang=other
switcher.onclick=()=>{
  url.searchParams.set('lang',other)
  try{
    const latest=JSON.parse(localStorage.getItem('pw.settings'))||{}
    localStorage.setItem('pw.settings',JSON.stringify({...latest,lang:other}))
  }catch{}
  location.replace(url.href)
}
