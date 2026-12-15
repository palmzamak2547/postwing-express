// A pre-signing preview of FamilyBook._stamp. tests/family-book.mjs compares
// the exact image bytes against tokenURI on the local EVM for all five types.
const inks=['#74E5C9','#FFAA7D','#FFDA63','#CAAAFF','#85D3FF']
export function stampPreview({child,left,right,variant,share}){
 if(!Number.isInteger(variant)||!inks[variant-1]||!Number.isInteger(share)||share<30||share>70||
   ![child,left,right].every(v=>typeof v==='string'&&/^0x[a-f0-9]{64}$/i.test(v)))throw Error('stamp')
 const ink=inks[variant-1],short=id=>id.slice(0,10).toLowerCase()
 const svg=[
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" fill="#172842" font-family="monospace">`,
  `<rect width="480" height="480"/>`,
  `<rect x="16" y="16" width="448" height="448" fill="#FFF3D9" stroke="#172842" stroke-width="13" stroke-dasharray="1 15" stroke-linecap="round"/>`,
  `<text x="40" y="72" font-size="35" font-weight="bold" letter-spacing="3">POSTWING</text>`,
  `<rect x="332" y="41" width="108" height="36" rx="18" fill="${ink}"/>`,
  `<text x="386" y="66" font-size="20" font-weight="bold" text-anchor="middle">TYPE 0${variant}</text>`,
  `<rect x="40" y="93" width="400" height="240" rx="12"/>`,
  `<circle cx="240" cy="212" r="91" fill="${ink}"/>`,
  `<g fill="#FFF3D9"><path d="M94 120l4 13 13 4-13 4-4 13-4-13-13-4 13-4zm276 139 5 17 17 5-17 5-5 17-5-17-17-5 17-5z"/>`,
  `<circle cx="388" cy="152" r="5"/><circle cx="75" cy="266" r="4"/><circle cx="136" cy="286" r="6"/>`,
  `<g stroke="#172842" stroke-width="6" stroke-linejoin="round" transform="rotate(-9 240 212)">`,
  `<path d="M170 187L63 161Q64 186 91 199L78 197Q90 228 126 233L112 234Q124 259 170 254Z`,
  `M310 187L417 161Q416 186 389 199L402 197Q390 228 354 233L368 234Q356 259 310 254Z"/>`,
  `<rect x="164" y="165" width="152" height="100" rx="12"/>`,
  `<path d="M168 260L240 204 312 260M168 171L240 226 312 171"/>`,
  `<circle cx="240" cy="219" r="23" fill="#FF715E"/>`,
  `<path d="M240 204l4 11 12 1-10 7 3 11-9-7-10 7 4-11-10-7 12-1z" stroke="none"/></g></g>`,
  `<g font-size="17"><text x="40" y="362">${short(left)} ${share}%</text>`,
  `<text x="440" y="362" text-anchor="end">${100-share}% ${short(right)}</text></g>`,
  `<path stroke="#172842" stroke-width="12" d="M40 382h400"/>`,
  `<path stroke="${ink}" stroke-width="12" d="M40 382h${4*share}"/>`,
  `<text x="40" y="429" font-size="20" letter-spacing="2">KUB / 96</text>`,
  `<text x="440" y="429" text-anchor="end" font-size="26" font-weight="bold">${short(child)}</text></svg>`
 ].join('')
 return 'data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')
}
