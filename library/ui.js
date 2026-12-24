// Контролы библиотеки: свой выпадающий список и правила полей ввода. Общие $, el, still берёт из app.js
const CHEV='<svg width="10" height="7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1 1 4 4 4-4"/></svg>';
let dropN=0;
// drop: кнопка + список; items — [значение, название, счётчик]. Дальше работает как select: .value читается и ставится
const drop=(b,items,val,set=()=>{})=>{let v=val,m=null,y0=0,k=0,buf='',tb=0;const t=el('span'),name=b.getAttribute('aria-label'),id='mn'+dropN++;b.type='button';b.classList.add('dr');b.replaceChildren(t);b.insertAdjacentHTML('beforeend',CHEV);b.setAttribute('aria-haspopup','listbox');
 const show=()=>{const i=items.find(q=>q[0]===v)||items[0];t.textContent=i[1];b.setAttribute('aria-label',name+': '+i[1])};
 const off=f=>{if(!m)return;const q=m;m=null;b.setAttribute('aria-expanded','false');q.classList.remove('on');setTimeout(()=>q.remove(),still?0:200);removeEventListener('pointerdown',out,true);removeEventListener('scroll',away,true);removeEventListener('resize',off0);if(f)b.focus({preventScroll:true})},off0=()=>off();
 const out=e=>{if(m&&!m.contains(e.target)&&!b.contains(e.target))off()},away=e=>{if(m&&!m.contains(e.target)&&Math.abs(b.getBoundingClientRect().top-y0)>24)off()};
 const mark=(n,sc=true)=>{k=(n+items.length)%items.length;[...m.children].forEach((o,j)=>o.classList.toggle('cu',j===k));m.setAttribute('aria-activedescendant',id+'-'+k);if(sc)m.children[k].scrollIntoView({block:'nearest'})};
 const pick=n=>{const w=items[n][0];off(true);if(w!==v){v=w;show();set(v)}};
 const on=()=>{if(m)return off(true);m=el('div','mn');m.id=id;m.tabIndex=-1;m.setAttribute('role','listbox');m.setAttribute('aria-label',name);
  items.forEach(([w,n,c],j)=>{const o=el('div');o.id=id+'-'+j;o.setAttribute('role','option');o.setAttribute('aria-selected',w===v);o.append(el('span','',n));if(c!=null)o.append(el('i','',c));o.insertAdjacentHTML('beforeend','<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.5 7.5 3 3 6-7"/></svg>');o.onclick=()=>pick(j);o.onpointermove=()=>{if(k!==j)mark(j,false)};m.append(o)});
  document.body.append(m);const r=b.getBoundingClientRect(),w=Math.max(r.width,m.offsetWidth+4),H=Math.min(m.scrollHeight,340),up=innerHeight-r.bottom-16<H&&r.top>innerHeight-r.bottom;
  y0=r.top;m.style.cssText=`width:${w}px;left:${Math.max(12,Math.min(innerWidth-w-12,r.left))}px;max-height:${Math.min(340,(up?r.top:innerHeight-r.bottom)-20)}px;`+(up?`bottom:${innerHeight-r.top+6}px;transform-origin:50% 100%`:`top:${r.bottom+6}px`);
  b.setAttribute('aria-expanded','true');mark(Math.max(0,items.findIndex(q=>q[0]===v)));m.focus({preventScroll:true});requestAnimationFrame(()=>m?.classList.add('on'));
  addEventListener('pointerdown',out,true);addEventListener('scroll',away,true);addEventListener('resize',off0);
  m.onkeydown=e=>{e.stopPropagation();const g={ArrowDown:k+1,ArrowUp:k-1,Home:0,End:items.length-1}[e.key];if(g!=null){e.preventDefault();mark(g)}else if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(k)}else if(e.key==='Escape'||e.key==='Tab'){e.preventDefault();off(true)}
   else if(e.key.length===1){clearTimeout(tb);tb=setTimeout(()=>buf='',700);buf+=e.key.toLowerCase();const n=items.findIndex(q=>q[1].toLowerCase().startsWith(buf));if(n>=0)mark(n)}}};
 b.setAttribute('aria-expanded','false');b.onclick=on;b.onkeydown=e=>{if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!m){e.preventDefault();on()}};show();
 return{get value(){return v},set value(n){v=n;show()}}};
// правила полей: предел длины, какие знаки вообще вводятся, и проверка. Пустое поле допустимо везде, кроме названия
const NOW=new Date().getFullYear();
const dateOk=s=>{const m=s.match(/^(\d\d)\.(\d\d)\.(\d{4})$/);if(!m)return false;const d=new Date(+m[3],m[2]-1,+m[1]);return d.getDate()===+m[1]&&d.getMonth()===m[2]-1&&+m[3]>1999&&d<=new Date()};
const RULES={
 t:{max:120,bad:v=>v?'':'Нужно название'},a:{max:120},e:{max:60},sr:{max:80},tr:{max:80},mt:{max:80},l:{max:400},v:{max:5000},
 p:{max:4,num:1,fix:s=>s.replace(/\D/g,'').replace(/^0+/,'')},
 pa:{max:16},
 y:{max:9,fix:s=>s.replace(/[^\d~–-]/g,'').replace('–','-'),bad:v=>!v||/^~?\d{3,4}$|^\d{4}-\d{4}$/.test(v)&&+v.match(/\d+$/)[0]<=NOW+1?'':'Год, например 1965'},
 yi:{max:4,num:1,fix:s=>s.replace(/\D/g,''),bad:v=>!v||+v>1449&&+v<=NOW+1?'':'Год, например 2021'},
 d:{max:10,num:1,fix:s=>{const d=s.replace(/\D/g,'').slice(0,8);return[d.slice(0,2),d.slice(2,4),d.slice(4)].filter(Boolean).join('.')},bad:v=>!v||dateOk(v)?'':'Дата, например 05.03.2026'},
 isbn:{max:17,num:1,fix:s=>{const d=s.toUpperCase().replace(/Х/g,'X').replace(/[^0-9X]/g,'').replace(/X(?!$)/g,'');return d.length>10?d.replace(/X/g,'').slice(0,13):d}}};
const rule=(f,r)=>{f.maxLength=r.max;if(r.num)f.inputMode='numeric';if(r.fix)f.addEventListener('input',()=>{const v=r.fix(f.value).slice(0,r.max);if(v!==f.value){const end=f.selectionStart===f.value.length,p=f.selectionStart;f.value=v;if(!end)f.setSelectionRange(p-1,p-1)}});return f};
// ошибка под полем: место под неё не прыгает, строка просто краснеет
const wrong=(f,t)=>{const w=f.closest('.w');if(!w)return;let e=w.querySelector('.er');w.classList.toggle('bad',!!t);f.setAttribute('aria-invalid',!!t);if(t){if(!e){e=el('p','er');e.setAttribute('role','alert');w.append(e)}e.textContent=t}else e?.remove()};
