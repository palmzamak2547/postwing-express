import {html,t} from './ui.js'

export function seedNote(path){
 return path?html`<details><summary>${t('ดูวิธีคำนวณ','Show the formula')}</summary>
 <p>${t('เก็บ 31 บิตล่าง แล้วผสมกับรหัสด่านรายวัน 917 สูตรเดียวกันทุกเครื่อง เลขสุดท้ายกำหนดเส้นทางและระลอกศัตรู','Keep the lower 31 bits and mix in daily code 917. The final number selects a map and wave sequence on every device.')}</p>
 <code class="selectable">x = (${path.prefix} &amp; 0x7fffffff) ^ 917<br>x = Math.imul(x ^ (x &gt;&gt;&gt; 16), 0x7feb352d)<br>x = Math.imul(x ^ (x &gt;&gt;&gt; 15), 0x846ca68b)<br>(x ^ (x &gt;&gt;&gt; 16)) &gt;&gt;&gt; 0 = ${path.seed}</code></details>`:''
}

