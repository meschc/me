// Библиотека kirmesch.ru/library/. Книги — library/books/<номер>.json, в страницу их кладёт scripts/library.mjs
// Добавление, правка и сохранение — add.js: грузится только у владельца (ключ GitHub редактора или ?edit)
if(/[?&]edit\b/.test(location.search))localStorage.setItem('edit','1');
const OWN=!!(localStorage.getItem('gh-key')||localStorage.getItem('edit')),VER=document.currentScript.src.split('?')[1]||'';
const BK=JSON.parse(document.getElementById('bk').textContent);
// то, что уже сохранено, но ещё не доехало до сайта: лежит в этом браузере и показывается поверх
const FIELDS='i t a s g f r p y e l v n w h c ad rd isbn'.split(' '),pure=x=>Object.fromEntries(FIELDS.filter(k=>x[k]!=null).map(k=>[k,x[k]])),same=(a,b)=>JSON.stringify(pure(a))===JSON.stringify(pure(b)),twin=(a,b)=>a.isbn&&b.isbn?a.isbn===b.isbn:a.t===b.t;
const news=v=>{if(v)localStorage.setItem('books-new',JSON.stringify(v));return v||JSON.parse(localStorage.getItem('books-new')||'[]')};
const next=()=>Math.max(-1,...BK.map(x=>x.i))+1;
if(OWN)news(news().filter(q=>{const n=BK.findIndex(x=>x.i===q.book.i);if(n>=0&&same(BK[n],q.book))return false;if(n>=0&&q.fresh&&!twin(BK[n],q.book)){q.book.i=next();q.book.n=String(q.book.i+1)}const x={...q.book,src:q.img};if(n>=0&&(!q.fresh||twin(BK[n],q.book)))BK[n]=x;else BK.push(x);return true}));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)],el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const svg=d=>`<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,mob=matchMedia('(max-width:760px)'),SP='cubic-bezier(.32,.72,0,1)';
const lum=c=>{const[r,g,b]=[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
const SH=[['Фантастика и ужасы',['Фантастика','Ужасы','Антиутопия']],['Дизайн и тексты',['Дизайн','Коммуникация','Типографика']],['Романы и поэзия',['Роман','Поэма','Поэзия','Проза','Сборник']],['Бизнес и психология',['Бизнес','Психология','Философия','Экономика','Политика','Биография','Менеджмент']],['Наука и техника',[]]];
const prep=x=>{const bc=/до н/.test(x.y),m=x.y.match(/\d{4}/);x.au=x.f==='Аудио';x.done=x.s!=='Не прочитано';x.tc=lum(x.c)>.2?'#1c1d20':'#fff';x.o=bc?-750:m?+m[0]:1e4;x.yy=bc?'VIII в. до н. э.':x.y.replace(/^~/,'около ').replace('-наст.','').replace(/(\d)-(\d)/,'$1–$2');x.pn=!x.au&&/^\d+$/.test(x.p||'')?+x.p:0;
 x.sh=SH.findIndex(s=>x.g.some(g=>s[1].includes(g)&&(s!==SH[2]||!/Фантастика|Ужасы/.test(x.g))));if(x.sh<0)x.sh=4;return x};BK.forEach(prep);
const pl=(n,a,b,c)=>n+'\u00a0'+(n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c);
let st='',vw='g',sel=null,cur=[];
const press=(box,items,val,set)=>{const u=el('u');box.append(u);const mv=()=>{const b=$('[aria-pressed=true]',box);u.style.width=b.offsetWidth+'px';u.style.transform=`translateX(${b.offsetLeft}px)`};
 const pick=v=>{$$('button',box).forEach(c=>c.setAttribute('aria-pressed',c.dataset.v===v));mv()};
 items.forEach(([v,n,d])=>{const b=el('button','',d?null:n);b.dataset.v=v;if(d){b.innerHTML=svg(d);b.setAttribute('aria-label',n)}b.setAttribute('aria-pressed',v===val);b.onclick=()=>{pick(v);set(v);if(box.scrollWidth>box.clientWidth)box.scrollTo({left:b.offsetLeft-60,behavior:still?'auto':'smooth'})};box.append(b)});mv();document.fonts.ready.then(mv);addEventListener('resize',mv);return pick};
// подсказка
const cov=x=>x.src||'k/'+x.i+'.webp',tip=$('#tip');const hint=(e,x,sub)=>{e.addEventListener('pointerenter',v=>{if(v.pointerType==='touch')return;const r=e.getBoundingClientRect();tip.replaceChildren(el('span','',x.t),el('i','',sub||x.a));tip.style.left=Math.max(120,Math.min(innerWidth-120,r.left+r.width/2))+'px';tip.style.top=Math.max(60,r.top-(e.closest('.sp')?24:9))+'px';tip.classList.add('on')});e.addEventListener('pointerleave',()=>tip.classList.remove('on'))};
addEventListener('scroll',()=>tip.classList.remove('on'),{passive:true,capture:true});
const vars=(e,x)=>{e.style.setProperty('--c',x.c);e.style.setProperty('--t',x.tc);return e};
const img=(x,lazy)=>{const i=el('img');i.src=cov(x);i.alt='';i.width=x.w;i.height=x.h;if(lazy)i.loading='lazy';return i};
const size=(x,H,W)=>Math.round(Math.min(H*x.w/x.h,W));
const book=(x,w,lazy)=>{const b=vars(el('div','bk'+(x.au?' a':'')),x);b.style.width=w+'px';b.style.aspectRatio=x.w+'/'+x.h;const c=el('div','cv');c.append(img(x,lazy));if(!x.au)c.append(el('div','bc'));b.append(el('div',x.au?'vn':'pg'),c);return b};
// корешки
const paper=BK.filter(x=>x.f==='Бумажная');
{const S=$('#sp'),A=[53,0,40,49,36,2,51,8,44,38,64].map(i=>BK.find(x=>x.i===i)).filter(Boolean),R=[-6,3,-2,5,-4,2,-3,6,-2,4,-5],Y=[6,-8,10,-4,8,-10,4,-6,10,-6,8];
A.forEach((x,n)=>{const b=el('button'),i=el('img');i.src=cov(x);i.alt='';b.append(i);b.setAttribute('aria-label',x.t);for(const[k,v]of[['n',n],['h',x.w/x.h>.9?150:206],['r',R[n]+'deg'],['y',Y[n]+'px']])b.style.setProperty('--'+k,v);hint(b,x);b.onclick=()=>{tip.classList.remove('on');cur=A;open(x,b)};S.append(b)});addEventListener('DOMContentLoaded',()=>toss(S))}
// каталог
const gc={};BK.forEach(x=>x.g.forEach(g=>gc[g]=(gc[g]||0)+1));const gs=Object.keys(gc).sort((a,b)=>gc[b]-gc[a]||a.localeCompare(b));
$('#gen').append(new Option('Все жанры',''),...gs.map(g=>new Option(g+' '+gc[g],g)));
const norm=s=>s.toLowerCase().replace(/ё/g,'е'),rate=x=>x.r>4?'Любимая':x.r?x.r+' из 4':'';
const card=(x,n,o)=>{const b=el('button','c in0'+(x.au?' a':'')),w=el('div','b'),H=mob.matches?142:184;b.style.setProperty('--n',Math.min(n,14));b.dataset.i=x.i;b.onclick=()=>open(x,b);
 w.append(book(x,size(x,H*(x.au?.8:.88+.12*((x.i*7)%5)/4),mob.matches?(x.au?88:102):(x.au?116:138)),n>14));b.append(w,el('b','',x.t),el('i','',o==='o'&&x.yy?x.yy:x.a));return b};
function draw(){const k=norm($('#q').value.trim()),g=$('#gen').value,o=$('#ord').value;let r=BK.filter(x=>(!st||x.s===st)&&(!g||x.g.includes(g))&&(!k||norm(x.t+' '+x.a).includes(k)));const out=$('#out'),cl=s=>s.replace(/[«"]/g,'');
 if(o==='o')r.sort((a,b)=>a.o-b.o||a.i-b.i);if(o==='t')r.sort((a,b)=>cl(a.t).localeCompare(cl(b.t),'ru'));cur=r;
 if(!r.length)return out.replaceChildren(el('p','no','Ничего не найдено'));
 if(vw==='l'){const t=el('div','t');r.forEach((x,n)=>{const b=el('button','r in0');b.style.setProperty('--n',Math.min(n,14));b.dataset.i=x.i;b.onclick=()=>open(x,b);b.append(img(x,n>14),el('span','',x.t),el('span','',x.a),el('span','',x.yy),el('span','',x.s));t.append(b)});return out.replaceChildren(t)}
 if(o!=='s'||g||k){const b=el('div','g');r.forEach((x,n)=>b.append(card(x,n,o)));return out.replaceChildren(b)}
 cur=[];out.replaceChildren(...SH.map((s,j)=>{const z=r.filter(x=>x.sh===j);if(!z.length)return'';const e=el('section'),h=el('h2','h',s[0]),b=el('div','g');h.append(el('small','',z.length));
  if(z.length>4){const f=[...z].sort((a,b)=>b.r-a.r||(b.v?1:0)-(a.v?1:0)||a.i-b.i)[0];z.splice(z.indexOf(f),1);z.unshift(f);const t=vars(el('button','ft'+(j%2?' rt':'')),f),d=el('div');t.dataset.i=f.i;t.onclick=()=>open(f,t);d.append(el('b','',f.t),el('i','',f.a),el('p','',f.l));if(f.r)d.append(el('em','',f.r>4?'Любимая книга':'Оценка '+rate(f)));const bk=book(f,size(f,mob.matches?186:290,mob.matches?130:250));t.append(bk,d);b.append(t);z.slice(1).forEach((x,n)=>b.append(card(x,n)))}
  else z.forEach((x,n)=>b.append(card(x,n)));cur.push(...z);e.append(h,b);return e}))}
// ДВИЖЕНИЕ. Пружина для CSS: настоящая затухающая кривая, а не подобранная на глаз
const spring=(z=.72,n=26)=>{const o=[];for(let i=0;i<=n;i++){const t=i/n*6.2,w=Math.sqrt(1-z*z);o.push((1-Math.exp(-z*t)*(Math.cos(w*t)+z/w*Math.sin(w*t))).toFixed(4))}o[n]=1;return CSS.supports('transition-timing-function','linear(0,1)')?`linear(${o})`:'cubic-bezier(.34,1.3,.5,1)'},SPR=spring(),SOFT=spring(.86);
// появление: видимое на экране проявляется из блюра, соседи с задержкой 34 мс
const HID={opacity:0,filter:'blur(12px)',transform:'translateY(18px)'},VIS={opacity:1,filter:'blur(0)',transform:'none'};
const rio=new IntersectionObserver(v=>{let n=0;v.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left).forEach(({target:e})=>{rio.unobserve(e);e.classList.remove('wt');e.animate([HID,VIS],{duration:680,delay:Math.min(n++,12)*34,easing:SP,fill:'backwards'})})},{rootMargin:'0px 0px -4% 0px'});
const reveal=a=>{if(!still)a.forEach(e=>{e.classList.add('wt');rio.observe(e)})};
// фильтры и порядок: книги переезжают на новые места, лишние растворяются
let lastV='';function list(){const out=$('#out'),v=vw+mob.matches,go=!still&&lastV===v,old=new Map,H=innerHeight;if(go)$$('[data-i]',out).forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom>-80&&r.top<H+80&&!e.classList.contains('wt'))old.set(e.dataset.i+e.className[0],[r,e])});
 lastV=v;draw();if(still)return;const fresh=$$('h2.h,.no',out);$$('[data-i]',out).forEach(e=>{const k=e.dataset.i+e.className[0],o=old.get(k);if(!o)return fresh.push(e);old.delete(k);const r=e.getBoundingClientRect(),x=o[0].left-r.left,y=o[0].top-r.top;if(r.top>H+400)return fresh.push(e);if(Math.abs(x)+Math.abs(y)>1)e.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:760,easing:SOFT})});reveal(fresh);
 let n=0;for(const[r,e]of old.values()){if(n++>18)break;e.classList.add('gh');e.style.cssText+=`;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;document.body.append(e);e.animate([VIS,{opacity:0,filter:'blur(12px)',transform:'scale(.94)'}],{duration:240,easing:'ease-out',fill:'forwards'}).finished.then(()=>e.remove(),()=>e.remove())}}
// верхний ряд: книгу берут, несут и ставят на другое место, соседи отъезжают на пружинах
function toss(S){if(still)return;let B=$$('button',S).map(e=>({e,x:0,y:0,a:0,vx:0,vy:0,va:0})),on=0,h=null,t0=0;
 const wake=()=>{if(!on){on=1;t0=performance.now();requestAnimationFrame(step)}};
 const swap=()=>{const i=B.indexOf(h),n=h.x>0?B[i+1]:B[i-1];if(!n||Math.abs(h.x)<Math.abs(n.e.offsetLeft-h.e.offsetLeft)*.55)return;const L=B.map(b=>b.e.offsetLeft);if(h.x>0)S.insertBefore(n.e,h.e);else h.e.after(n.e);const j=B.indexOf(n);B.forEach((b,q)=>{const d=L[q]-b.e.offsetLeft;b.x+=d;if(b===h)h.o+=d});[B[i],B[j]]=[B[j],B[i]];navigator.vibrate?.(5)};
 const step=t=>{let dt=Math.min(.032,(t-t0)/1000);t0=t;let live=!!h;for(let q=0;q<2;q++){const d=dt/2;for(const b of B){if(b===h){const tx=b.tx+b.o,nx=b.x+(tx-b.x)*Math.min(1,d*26),ny=b.y+(b.ty-b.y)*Math.min(1,d*26);if(d){b.vx=b.vx*.7+(nx-b.x)/d*.3;b.vy=b.vy*.7+(ny-b.y)/d*.3}b.x=nx;b.y=ny;b.va+=(Math.max(-14,Math.min(14,b.vx*.018))-b.a)*90*d-b.va*11*d}
   else{b.vx+=(-150*b.x-15*b.vx)*d;b.vy+=(-150*b.y-13*b.vy)*d;b.va+=(-130*b.a-9*b.va+b.vx*.4)*d;b.x+=b.vx*d;b.y+=b.vy*d}b.a+=b.va*d}}
  if(h)swap();for(const b of B){if(Math.abs(b.x)+Math.abs(b.y)+Math.abs(b.a)+(Math.abs(b.vx)+Math.abs(b.vy)+Math.abs(b.va))*.05>.12)live=true;b.e.style.translate=`${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`;b.e.style.rotate=b.a.toFixed(2)+'deg'}
  if(live)requestAnimationFrame(step);else{on=0;for(const b of B){Object.assign(b,{x:0,y:0,a:0,vx:0,vy:0,va:0});b.e.style.translate=b.e.style.rotate=''}}};
 B.forEach(b=>{let moved=0;b.e.addEventListener('dragstart',e=>e.preventDefault());b.e.addEventListener('contextmenu',e=>{if(moved||h)e.preventDefault()});
  b.e.addEventListener('pointerdown',e=>{if(e.button)return;const touch=e.pointerType==='touch',id=e.pointerId,ox=b.x,oy=b.y;let lx=e.clientX,ly=e.clientY,T=0;moved=0;
   const take=()=>{moved=1;b.o=0;b.tx=ox;b.ty=oy;h=b;B.forEach(q=>q.e.style.animation='none');b.e.classList.add('hold');tip.classList.remove('on');if(touch){b.ty=oy-14;navigator.vibrate?.(8)}try{b.e.setPointerCapture(id)}catch{}wake()};
   const mv=v=>{if(v.pointerId!==id)return;const x=v.clientX-e.clientX,y=v.clientY-e.clientY;if(!moved){if(Math.hypot(x,y)<6)return;if(touch)return end();take()}b.tx=ox+x;b.ty=oy+y-(touch?14:0);wake()},end=()=>{clearTimeout(T);removeEventListener('pointermove',mv);removeEventListener('pointerup',end);removeEventListener('pointercancel',end);if(h===b){h=null;b.e.classList.remove('hold');b.vx=Math.max(-1800,Math.min(1800,b.vx));b.vy=Math.max(-1800,Math.min(1800,b.vy));wake()}};
   if(touch)T=setTimeout(take,280);addEventListener('pointermove',mv);addEventListener('pointerup',end);addEventListener('pointercancel',end)});
  b.e.addEventListener('click',e=>{if(moved){moved=0;e.stopImmediatePropagation();e.preventDefault()}},true)});
 S.addEventListener('touchmove',e=>{if(h)e.preventDefault()},{passive:false});
 let sl=S.scrollLeft,ts=0;S.addEventListener('scroll',()=>{if(h)return;const n=performance.now(),v=(S.scrollLeft-sl)/Math.max(8,n-ts);sl=S.scrollLeft;ts=n;B.forEach((b,i)=>b.va-=Math.max(-3,Math.min(3,v))*(9+i%3*4));wake()},{passive:true})}
// обложка наклоняется за курсором, по ней скользит блик
if(matchMedia('(hover:hover)').matches&&!still){let b=null,x=0,y=0,tx=0,ty=0,vx=0,vy=0,run=0;const set=()=>{b.style.transform=`perspective(760px) rotateX(${y.toFixed(2)}deg) rotateY(${x.toFixed(2)}deg)`};
 const tick=()=>{if(!b)return run=0;vx=(vx+(tx-x)*.09)*.78;vy=(vy+(ty-y)*.09)*.78;x+=vx;y+=vy;set();if(Math.abs(vx)+Math.abs(vy)+Math.abs(tx-x)+Math.abs(ty-y)>.02)requestAnimationFrame(tick);else{run=0;if(!tx&&!ty){b.style.transform='';b=null}}};
 const drop=()=>{if(!b)return;b.classList.remove('tl3');b.style.transform='';b=null;x=y=vx=vy=0};
 document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const o=e.target.closest?.('.c,.ft,.rc'),n=o&&$('.bk',o);if(n!==b&&(n||tx||ty)){if(n){drop();b=n;b.classList.add('tl3');if(!$('.gl',b))$('.cv',b).append(el('i','gl'))}else{b?.classList.remove('tl3');tx=ty=0}}if(n){const r=o.getBoundingClientRect(),q=n.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;tx=px*15;ty=-py*12;n.style.setProperty('--gx',(e.clientX-q.left)/q.width*100+'%');n.style.setProperty('--gy',(e.clientY-q.top)/q.height*100+'%')}if(b&&!run){run=1;requestAnimationFrame(tick)}},{passive:true})}
// панель на телефоне: вниз закрыть, вбок соседняя книга
function swipe(P){let a=null;const end=()=>{P.style.transition='';P.style.transform='';a=null};
 P.addEventListener('touchstart',e=>{if(!mob.matches||e.touches.length>1||e.target.closest('input,textarea,select,.seg'))return;const t=e.touches[0];a={x:t.clientX,y:t.clientY,t:e.timeStamp,top:($('.sc',P)?.scrollTop||0)<=0,m:'',d:0,v:0,ly:t.clientY,lt:e.timeStamp}},{passive:true});
 P.addEventListener('touchmove',e=>{if(!a)return;const t=e.touches[0],dx=t.clientX-a.x,dy=t.clientY-a.y;if(!a.m){if(Math.hypot(dx,dy)<8)return;a.m=Math.abs(dx)>Math.abs(dy)*1.3?'x':dy>0&&a.top?'y':'n'}if(a.m==='n')return;e.preventDefault();a.dx=dx;if(a.m==='y'){a.d=Math.max(0,dy);a.v=a.v*.6+(t.clientY-a.ly)/Math.max(1,e.timeStamp-a.lt)*.4;a.ly=t.clientY;a.lt=e.timeStamp;P.style.transition='none';P.style.transform=`translateY(${a.d}px)`;dim.style.transition='none';dim.style.opacity=Math.max(0,1-a.d/P.offsetHeight)}else if(sel){const k=$('.top',P);if(k)k.style.transform=`translateX(${dx*.55}px)`}},{passive:false});
 const up=()=>{if(!a)return;const{m,d,v,dx}=a;end();dim.style.transition=dim.style.opacity='';if(m==='y'&&(d>120||v>.55&&d>24))return close();if(m==='x'&&sel){const k=$('.top',P);if(Math.abs(dx)>60){const b=$$('.ctl button',P)[dx<0?1:0];return b.click()}if(k){k.animate([{transform:`translateX(${dx*.55}px)`},{transform:'none'}],{duration:620,easing:SPR});k.style.transform=''}}};
 P.addEventListener('touchend',up);P.addEventListener('touchcancel',()=>{if(a){end();dim.style.transition=dim.style.opacity='';const k=$('.top',P);if(k)k.style.transform=''}})}

press($('#seg'),['','Прочитано','Прослушано','Не прочитано'].map(s=>[s,s||'Все']),'',v=>{st=v;list()});
press($('#vw'),[['g','Обложки','M3 3h4.5v4.5H3zM10.5 3H15v4.5h-4.5zM3 10.5h4.5V15H3zM10.5 10.5H15V15h-4.5z'],['l','Список','M3 5h12M3 9h12M3 13h12']],'g',v=>{vw=v;list()});
$('#gen').onchange=$('#ord').onchange=$('#q').oninput=list;mob.addEventListener('change',list);list();
// разделы
let built=false;const go=v=>{if(v!=='stats'&&!still)reveal($$('#books h1,#books .hero p,#sp,.bar'));const s=v==='stats';$('#books').hidden=s;$('#stat').hidden=!s;if(s&&!built){built=true;stats()}scrollTo(0,0)};
const tb=press($('#tab'),[['books','Книги'],['stats','Статистика']],'books',v=>{history.replaceState(null,'','#'+v);go(v)});
if(location.hash==='#stats'){tb('stats');go('stats')}
// штамп: кадры движения из 3D-сцены
const FR=[3,4,5,6,7,8,9,10,11],fr=FR.map(n=>{const i=new Image;i.src=`i/s${n}.webp`;return i}),ready=Promise.all(fr.map(i=>i.decode().catch(()=>{})));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const stampOf=(date,no,i)=>{const m=el('div','mark');[...date].forEach((c,k)=>{const s=el('s'),n=date.slice(0,k).split(c).length-1;s.style.setProperty('--k',k);s.style.setProperty('--d',c==='.'?10:n%2&&c<3?11+ +c:c);m.append(s)});m.append(el('span','nn',no));if(i!=null)for(const[k,v]of[['tr',-6+i*7%10+'deg'],['tx',i*5%9-4+'%'],['ty',i*11%25-14+'%'],['ta',.74+i*3%7*.03]])m.style.setProperty('--'+k,v);return m};
function stamper(host){const c=el('canvas','st');c.width=640;c.height=720;host.append(c);const g=c.getContext('2d');let on=-1;
 const put=n=>{n=Math.max(0,Math.min(8,Math.round(n)));if(n!==on){on=n;g.clearRect(0,0,640,720);g.drawImage(fr[n],0,0,640,720)}};
 return{c,put,at(x,y,w){c.style.width=w+'px';c.style.left=x-w*.375+'px';c.style.top=y-w*1.125*.6444+'px'},
 move(ms,f){return new Promise(r=>{const t0=performance.now(),s=t=>{const p=Math.max(0,Math.min(1,(t-t0)/ms));f(p);p<1&&c.isConnected?requestAnimationFrame(s):r()};requestAnimationFrame(s)})},
 run(a,b,ms,f){return new Promise(r=>{const t0=performance.now(),s=t=>{const p=Math.max(0,Math.min(1,(t-t0)/ms));put(a+(b-a)*p);f&&f(p);p<1&&c.isConnected?requestAnimationFrame(s):r()};requestAnimationFrame(s)})}}}

const ZL={};for(let i=0;i<15;i++)ZL['t'+i]=`i/t${i}.webp`;for(let i=0;i<3;i++)ZL['b'+i]=`i/b${i}.webp`;
const hero=$('#hero'),hm=stampOf('01.01.2025','0');hero.append(hm);const hs=stamper(hero);hs.c.style.opacity=0;
const hp=()=>{const w=hm.offsetWidth;hs.at(hm.offsetLeft+w/2,hm.offsetTop+hm.offsetHeight/2,w/.36);return w*1.36};
const seenHero=new Promise(r=>{const c=()=>hm.offsetWidth?r():setTimeout(c,200);c()});
Promise.all([ready,seenHero]).then(async()=>{let d=hp();const mv=(x,o)=>{hs.c.style.transform=`translateX(${x}px)`;if(o!=null)hs.c.style.opacity=o};
 if(!still){await wait(700);await hs.run(0,8,340,p=>mv(0,Math.min(1,p*2.2)));await wait(130)}
 hm.classList.add('on');$('.nn',hm).classList.add('on');if(!still){await wait(120);await hs.move(640,p=>{hs.put(p<.22?8-9*p:p<.7?6:6+2*(p-.7)/.3);mv(d*(p*p*(3-2*p)))})}
 hs.put(8);mv(d,1);{const home=()=>[hp(),0],put=(x,y)=>{hs.c.style.transform=`translate(${x}px,${y}px)`},eas=p=>p*p*(3-2*p),mix=(a,b,p)=>a+(b-a)*p;
 const b=el('button','hit');b.setAttribute('aria-label','Поставить печать');const pl=()=>{const w=hm.offsetWidth;b.style.cssText=`left:${hm.offsetLeft+hp()-w*.12}px;top:${hm.offsetTop-w*.42}px;width:${w*1.05}px;height:${w*.95}px`};pl();addEventListener('resize',pl);
 // куда ложатся следующие печати, в ширинах печати
 const SP4=()=>mob.matches?[[.22,.62],[-.42,1.02],[.4,1.22],[-.12,.3]]:[[-.66,.6],[.2,.92],[-.2,-.6],[-.98,.02]],RT=[7,-9,4,-14];
 let n=0,busy=false,cur1=0,spent=false,want=0,mk=[],pool=[],IM=null;const url=k=>ZL[k];
 const load=()=>IM||(IM=Promise.all(Object.keys(ZL).map(k=>{const i=new Image;i.src=url(k);return i.decode().then(()=>[k,i])})).then(Object.fromEntries));
 const hop=(ms,fr,a,b)=>hs.move(ms,p=>{hs.put(fr(p));put(mix(a[0],b[0],eas(p)),mix(a[1],b[1],eas(p)))}),glide=p=>p<.22?8-9*p:p<.7?6:6+2*(p-.7)/.3;
 const one=async()=>{const w=hm.offsetWidth,s=SP4()[n],x=s[0]*w,y=s[1]*w,f=want>1?.6:1;if(!pool.length)pool=paper.filter(q=>q.ad).sort(()=>Math.random()-.5);const q=pool.pop(),m=stampOf(q.ad,q.n);m.style.translate=`${x}px ${y}px`;m.style.setProperty('--tr',RT[n]+'deg');hs.c.before(m);mk.push(m);n++;const[hx]=home();
  if(!still){await hop(170*f,p=>8-4*Math.min(1,p*1.7),[hx,0],[x,y]);await hs.run(4,8,65)}
  m.classList.add('on');$('.nn',m).classList.add('on');navigator.vibrate?.(12);if(!still){await wait(40*f);await hop(400*f,glide,[x,y],[hx,0])}};
 const wipe=ms=>{const a=mk;mk=[];n=0;a.forEach((m,i)=>still?m.remove():m.animate([{opacity:.88,filter:'blur(0)'},{opacity:0,filter:'blur(8px)'}],{duration:ms,delay:i*40,fill:'both'}).finished.then(()=>m.remove()))};
 // достали: штамп разворачивается, просыпается, злится и бьёт в экран
 const face=async()=>{let I;try{I=await load()}catch{return wipe(400)}const O=el('div','slam'),R=el('div','sl'),P=el('div','lico');O.setAttribute('aria-hidden','true');const vw=innerWidth,vh=innerHeight,W=Math.min(vw*1.42,Math.max(vw*.98,vh*1.5),vh*2.2);P.style.width=W+'px';
  if(still){O.append(P);document.documentElement.append(O);await wait(1400);O.remove();return wipe(0)}
  const c=el('canvas'),g=c.getContext('2d');c.width=1400;c.height=770;const t=el('canvas'),tg=t.getContext('2d');t.width=640;t.height=828;R.append(t,c);P.style.opacity=.004;O.append(P,R);document.documentElement.append(O);
  const r=hs.c.getBoundingClientRect(),u0=r.width/4,x0=r.left+r.width*.375,y0=r.top+r.height*.6444,U1=Math.min(vw*(mob.matches?.86:.46),vh*.9)/1.58,x1=vw/2,y1=vh/2;let u1=U1,u=u0,X=x0,Y=y0,A=0;
  const set=()=>R.style.transform=`translate(${X}px,${Y}px) rotate(${A}deg) scale(${u/100})`,tf=i=>{t.style.translate=`${-3*i/14}px ${11.8*i/14}px`;tg.clearRect(0,0,640,828);tg.drawImage(I['t'+i],0,0)},bf=k=>{g.clearRect(0,0,1400,770);g.drawImage(I['b'+k],0,0)};
  const go=(ms,f)=>new Promise(q=>{const s0=performance.now(),s=v=>{const p=Math.max(0,Math.min(1,(v-s0)/ms));f(p);set();p<1?requestAnimationFrame(s):q()};requestAnimationFrame(s)});
  tf(0);c.style.opacity=0;set();O.classList.add('on');hs.c.animate([{opacity:1},{opacity:0}],{duration:160,fill:'forwards'});
  await go(620,p=>{const e=eas(p);u=mix(u0,u1,e);X=mix(x0,x1,e);Y=mix(y0,y1,e)-Math.sin(p*Math.PI)*vh*.05;tf(Math.round(eas(Math.max(0,Math.min(1,(p-.12)/.8)))*14))});
  bf(0);c.style.opacity=1;t.style.opacity=0;await wait(140);bf(1);await go(130,p=>u=u1*(1+.04*Math.sin(p*Math.PI)));await wait(180);
  // уже злой: качается вокруг ручки, лицом к зрителю
  bf(2);await go(900,p=>{A=9*Math.sin(p*Math.PI*4)*Math.min(1,(1-p)*5);u=u1*(1+.05*p)});u1*=1.05;navigator.vibrate?.([10,30,10,30,10]);
  await go(170,p=>{u=u1*(1-.2*eas(p))});A=0;X=x1;const uk=Math.max(vw/1.4,vh/.55)*1.12,ub=u;
  await go(90,p=>u=mix(ub,uk,p*p*p));navigator.vibrate?.(60);P.style.opacity='';O.classList.add('hitd');P.animate([{transform:'translate(-50%,-50%) scale(1.03)'},{transform:'translate(-50%,-50%)'}],{duration:240,easing:'ease-out'});
  for(const q of[document.body,O])q.animate([0,14,-11,8,-5,2,0].map((v,i)=>({translate:`${v*(i%2?.6:-.5)}px ${v}px`})),{duration:420});wipe(200);
  R.animate([{opacity:1,filter:'blur(0)'},{opacity:1,filter:'blur(1px)',offset:.55},{opacity:0,filter:'blur(14px)'}],{duration:340,fill:'forwards'});await go(340,p=>u=mix(uk,u1*.42,1-(1-p)**2));
  await wait(1000);await O.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(18px)'}],{duration:400,easing:'ease-in',fill:'forwards'}).finished;O.remove();
  const[hx]=home();put(hx,0);hs.c.getAnimations().forEach(a=>a.cancel());hs.c.style.opacity=0;await hs.run(0,8,360,p=>hs.c.style.opacity=Math.min(1,p*2.2))};
 // после удара в экран штамп больше не печатает, только трясётся
 const shake=()=>{navigator.vibrate?.(20);b.dataset.shake=1+ +(b.dataset.shake||0);if(!still)hs.c.animate([0,-7,6,-5,4,-2,0].map((v,i)=>({rotate:v*.6+'deg',translate:v+'px '+(i%2?-1:1)*(v?1:0)+'px'})),{duration:380,easing:'ease-out'})};
 b.onclick=async()=>{if(spent&&!busy)return shake();want=Math.min(5-n+(cur1?1:0),want+1);if(busy)return;busy=true;while(want>0){if(n>=2)load().catch(()=>{});if(n<4){cur1=1;await one();cur1=0;want--}else{await face();want=0;spent=true}}busy=false};hero.append(b)}
 addEventListener('resize',()=>hm.offsetWidth&&mv(hp()))});
// карточка
const pan=$('#pan'),dim=$('#dim');let turn=0,src=null;
const seen=e=>{if(!e||!e.isConnected)return;const r=e.getBoundingClientRect();return r.width&&r.bottom>60&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&r},goal=i=>{let l=0,t=0;for(let e=i;e;e=e.offsetParent){l+=e.offsetLeft;t+=e.offsetTop}return{left:l,top:t-$('.sc',pan).scrollTop,width:i.offsetWidth,height:i.offsetHeight}};
const part=b=>b&&($('.bk .cv',b)||$('img',b)||b);
async function fly(x,a,b,hide){const f=img(x);f.className='fly';f.style.cssText=`left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;document.body.append(f);hide.forEach(e=>e.style.visibility='hidden');
 await f.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width},${a.height/b.height})`},{transform:'none'}],{duration:560,easing:SP}).finished;hide.forEach(e=>e.style.visibility='');f.remove()}
$('#up').onclick=()=>scrollTo({top:0,behavior:still?'auto':'smooth'});
const close=()=>{if(adding)return shut();if(!sel)return;turn++;const x=sel,b=src?.isConnected&&+(src.dataset.i??src.dataset.s)===x.i?src:$(`#out [data-i="${x.i}"]`),t=part(b),bk=$('.top .bk',pan),sc=$('.sc',pan);sel=null;const r=!still&&seen(t);$('.st',pan)?.remove();if(r&&sc.scrollTop<120)fly(x,bk.getBoundingClientRect(),r,[t.closest('.bk')||t,bk]);
 pan.classList.remove('on');dim.classList.remove('on');b?.focus({preventScroll:true})};
let adding=false,side=0;const shown=new Set;
async function open(x,from){adding=false;pan.classList.remove('ad');const was=!!sel,my=++turn;sel=x;src=from||null;vars(pan,x);pan.setAttribute('aria-label',x.t);
 const ctl=el('div','ctl'),nx=n=>{side=n;open(cur[(cur.indexOf(x)+n+cur.length)%cur.length])};
 for(const[n,d,f]of[['Предыдущая книга','M10.5 4.5 6 9l4.5 4.5',()=>nx(-1)],['Следующая книга','M7.5 4.5 12 9l-4.5 4.5',()=>nx(1)],['Закрыть','m5 5 8 8M13 5l-8 8',close]]){const b=el('button');b.setAttribute('aria-label',n);b.innerHTML=svg(d);b.onclick=f;ctl.append(b)}
 if(OWN&&window.edit){const b=el('button');b.setAttribute('aria-label','Изменить');b.innerHTML=svg('M11.5 3.5l3 3-8 8h-3v-3z');b.onclick=()=>edit(x);ctl.prepend(b)}
 const sc=el('div','sc'),top=el('div','top'),pp=el('div','pp'),pb=x.f==='Бумажная',dl=el('dl'),bk=book(x,size(x,mob.matches?214:252,x.au?mob.matches?190:216:mob.matches?170:190));top.append(bk);
 const pages=x.pn?x.p+'\u00a0стр.':x.au&&/час/.test(x.p)?x.p:'';
 for(const[k,v]of[['Год',x.yy],['Жанр',x.g[0]],pages?['Объём',pages]:['Формат',x.f],['Оценка',rate(x)]])if(v){const d=el('div');d.append(el('dt','',k),el('dd','',v));dl.append(d)}
 pp.append(el('h2','',x.t),el('p','au',x.a),...(x.l?[el('p','lo',x.l)]:[]),dl,el('p','ex',[x.s,pages?x.f:'',x.e].filter(Boolean).join(' • ')));
 if(x.v){const r=el('div','rv');r.append(el('h3','','Рецензия'),el('p','',x.v));pp.append(r)}[...pp.children].forEach((e,n)=>e.style.setProperty('--n',n));
 let mk,nn;if(pb){mk=stampOf(x.ad,x.n,x.i);nn=$('.nn',mk);const ix=el('div','ix');ix.append(mk);$('.pg',bk).append(ix);if(shown.has(x.i)||still){mk.classList.add('on');nn.classList.add('on')}}
 if(x.f!=='Электронная'){bk.tabIndex=0;bk.setAttribute('role','button');bk.setAttribute('aria-label',x.au?'Крутить пластинку':'Открыть обложку');bk.onclick=()=>{if(!$('.st',pan))bk.classList.toggle('op')};bk.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();bk.onclick()}}}
 sc.append(top,pp);pan.replaceChildren(sc,ctl);const t=part(from||$(`#out [data-i="${x.i}"]`)),r=seen(t);pan.classList.add('on');dim.classList.add('on');pan.focus({preventScroll:true});if(still)return;
 if(!was&&r)fly(x,r,goal(bk),[t.closest('.bk')||t,bk]);else bk.animate([{opacity:0,filter:'blur(12px)',transform:`translateX(${side*90}px) rotate(${side*5}deg) scale(.94)`},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:640,easing:SOFT});side=0;
 await ready;await wait(was?460:640);if(my!==turn)return;
 if(x.au)return bk.classList.add('op');
 if(!pb||shown.has(x.i))return;
 bk.classList.add('op');await wait(860);if(my!==turn||!bk.classList.contains('op'))return;
 const s=stamper(pan),P=pan.getBoundingClientRect(),m=mk.getBoundingClientRect();s.at(m.left-P.left+m.width/2,m.top-P.top+m.height/2,mk.offsetWidth/.36);s.c.style.rotate=getComputedStyle(mk).rotate;
 const y0=sc.scrollTop;sc.addEventListener('scroll',()=>s.c.style.translate=`0 ${y0-sc.scrollTop}px`);
 await s.run(0,8,320,p=>s.c.style.opacity=Math.min(1,p*2.4));shown.add(x.i);mk.classList.add('on');nn.classList.add('on');await wait(150);await s.run(8,0,400,p=>s.c.style.opacity=Math.min(1,(1-p)*2.2));s.c.remove();
 await wait(1300);if(my===turn)bk.classList.remove('op')}
dim.onclick=close;swipe(pan);
addEventListener('keydown',e=>{if(adding&&e.key==='Escape')return shut();if(!sel)return;const b=$$('.ctl button',pan);if(e.key==='Escape')close();if(e.key==='ArrowRight')b[1].click();if(e.key==='ArrowLeft')b[0].click();if(e.key==='Tab'){const n=[...b,...$$('.bk[tabindex]',pan)],k=n.indexOf(document.activeElement);e.preventDefault();n[(k+(e.shiftKey?-1:1)+n.length)%n.length].focus()}});
const HAVE={"9785961465266":0,"9785699914920":1,"9785961475135":2,"9785961410341":3,"9785961474503":6,"9785961435825":7,"9785170801152":8,"9785961415339":9,"9785961471588":10,"9785171093730":11,"9785171187989":12,"9785171153274":13,"9785041054656":14,"9785389047310":15,"9785961430455":17,"9785699420964":18,"9785699420834":19,"9785604099179":20,"9785170800537":21,"9785001170549":22,"9785980621346":24,"9785170778713":25,"9785171227296":26,"9785171034832":27,"9780692586532":28,"9785171340582":29,"9785911033149":30,"9785171558253":31,"9785170946105":32,"9785170947133":33,"9785171541316":34,"9785040987290":46,"9785170703074":52,"9785171008574":53,"9785170929023":54,"9785392456451":55,"9785170748525":56,"9785907435421":57,"9785600011601":58,"9785458380034":59,"9785041572976":60,"9785604787717":61,"9785171144630":62,"9785171138967":63};
// панель без книги: предложение, номер, карточка новой
const shut=()=>{adding=false;pan.classList.remove('on');dim.classList.remove('on');$('#addb').focus({preventScroll:true})};
const bar=back=>{const c=el('div','ctl');if(back){const b=el('button');b.setAttribute('aria-label','Назад');b.innerHTML=svg('M10.5 4.5 6 9l4.5 4.5');b.onclick=back;c.append(b)}const b=el('button');b.setAttribute('aria-label','Закрыть');b.innerHTML=svg('m5 5 8 8M13 5l-8 8');b.onclick=shut;c.append(b);return c};
const total=()=>{$('#cnt').textContent=pl(BK.length,'книга','книги','книг').replace('\u00a0',' ')+', прочитано '+BK.filter(x=>x.done).length};total();
// гость предлагает книгу письмом
function offer(){adding=true;sel=null;++turn;pan.classList.add('ad','on');dim.classList.add('on');pan.setAttribute('aria-label','Предложить книгу');vars(pan,{c:'#e9e6df',tc:'#1c1d20'});
 const to=document.body.dataset.mail,sc=el('div','sc'),fm=el('div','fm of'),sv=el('div','sv'),go=el('a','btn','Написать письмо'),cp=el('button','lnk',to),V={};let k=0;
 const row=(key,name,area)=>{const w=el('div','w'),l=el('label','',name),f=el(area?'textarea':'input');if(area)f.rows=3;f.oninput=ref;l.append(f);w.append(l);w.style.setProperty('--n',k++);V[key]=f;fm.append(w)};
 function ref(){const v=q=>V[q].value.trim(),b=[v('t')&&'Название: '+v('t'),v('a')&&'Автор: '+v('a'),v('l')&&'\n'+v('l')].filter(Boolean).join('\n');go.href='mailto:'+to+'?subject='+encodeURIComponent('Книга для библиотеки'+(v('t')?': '+v('t'):''))+'&body='+encodeURIComponent(b)}
 fm.append(el('h2','','Предложить книгу'));row('t','Название');row('a','Автор');row('l','Почему её стоит прочитать',1);ref();go.onclick=e=>{if(!V.t.value.trim()){e.preventDefault();V.t.focus()}};
 cp.onclick=async()=>{try{await navigator.clipboard.writeText(to);cp.textContent='Почта скопирована';setTimeout(()=>cp.textContent=to,1600)}catch{}};
 sv.append(go,cp);sc.append(fm);pan.replaceChildren(sc,bar(),sv);setTimeout(()=>V.t.focus({preventScroll:true}),still?0:350)}
{const t=OWN?'Добавить книгу':'Предложить книгу',b=$('#addb');b.setAttribute('aria-label',t);$('.tx',b).textContent=t;if(!OWN)b.onclick=offer;else{const s=el('script');s.src='add.js?'+VER;document.body.append(s)}}

// статистика: всё считается из тех же данных
function stats(){const S=$('#stat'),be=el('div','be');const h1=el('h1','','Статистика');S.append(h1,be);
 const K=(c,h,s)=>{const e=el('section','k '+c);if(h)e.append(el('h2','',h));if(s)e.append(el('p','s',s));be.append(e);return e};
 const mi=(x,n,sub)=>{const b=el('button','mi');b.style.backgroundImage=`url(${cov(x)})`;b.style.setProperty('--n',n);b.setAttribute('aria-label',x.t);hint(b,x,sub);b.onclick=()=>{tip.classList.remove('on');cur=BK;open(x,b)};return b};
 const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0]||['',0],cnt=(z,f)=>{const o={};z.forEach(x=>[f(x)].flat().forEach(k=>{if(k||k===0)o[k]=(o[k]||0)+1}));return o};
 const ACC={'Фантастика':'фантастику','Антиутопия':'антиутопии','Роман':'романы','Поэма':'поэмы','Поэзия':'поэзию','Проза':'прозу','Сборник':'сборники','Биография':'биографии','Психология':'психологию','Философия':'философию','Экономика':'экономику','Политика':'политику','Дизайн':'о дизайне','Коммуникация':'о текстах','Типографика':'о типографике','Авто':'об авто','Электротехника':'об электротехнике'};
 const done=BK.filter(x=>x.done).length,num=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u202f');
 {const e=K('ha w4');const t=el('div'),b=el('div','big'),n=el('span','',done);n.dataset.to=done;b.append(n,el('small','',' из '+BK.length));t.append(b);const d=el('div');d.append(el('h2','','Прочитано'));const r=el('div','rg'),i=el('i');r.style.setProperty('--w',done/BK.length*100+'%');r.append(i);d.append(r);e.append(t,d)}
 {const pp=paper.reduce((s,x)=>s+x.pn,0),dn=paper.filter(x=>x.done).reduce((s,x)=>s+x.pn,0);const e=K('w8 thk',num(pp)+pl(pp,'страница','страницы','страниц').replace(/^\d+/,'')+' бумаги','Прочитано '+num(dn));const s=el('div','tl'),R=mob.matches?6:3;let q=0;for(let k=0;k<R;k++)s.append(el('div'));[...paper].sort((a,b)=>b.done-a.done||b.pn-a.pn).forEach((x,n)=>{const b=mi(x,n,pl(x.pn,'страница','страницы','страниц')+(x.done?'':', не прочитана'));if(!x.done)b.classList.add('w');b.style.setProperty('--g',x.pn);s.children[Math.min(R-1,Math.floor((q+x.pn/2)/pp*R))].append(b);q+=x.pn});e.append(s)}
 const bars=(e,rows)=>{const mx=Math.max(...rows.map(r=>r[2])),b=el('div','br');rows.forEach(([n,d,t],j)=>{const r=el('div'),u=el('u'),i=el('i');r.style.setProperty('--n',j);u.style.setProperty('--a',t/mx);i.style.setProperty('--w',d/t*100+'%');u.append(i);r.append(el('span','',n),el('em','',d+' из '+t),u);b.append(r)});const l=el('div','lg');for(const[c,t]of[['','Прочитано'],['p','Не прочитано']]){const s=el('span');s.append(el('u',c),t);l.append(s)}e.append(b,l)};
 bars(K('w5 fm',(([f,n])=>(n*2>BK.length?'В основном ':'Чаще всего ')+{'Бумажная':'на бумаге','Аудио':'в аудио','Электронная':'в электронном виде'}[f])(top(cnt(BK,x=>x.f)))),[['Бумажная','Бумажные'],['Аудио','Аудио'],['Электронная','Электронные']].map(([f,n])=>{const z=BK.filter(x=>x.f===f);return[n,z.filter(x=>x.done).length,z.length]}));
 {const e=K('w7',(([v])=>v>4?'Чаще всего попадаются любимые':'Обычно ставлю '+v+' из 4')(top(cnt(BK,x=>x.r>1?x.r:null)))),b=el('div','hs');let n=0;[[2,'2 из 4'],[3,'3 из 4'],[4,'4 из 4'],[5,'Любимые']].forEach(([r,t])=>{const z=BK.filter(x=>x.r===r),d=el('div'),c=el('div','cl');z.forEach(x=>c.append(mi(x,n++)));d.append(c,el('b','',z.length),el('span','',t));b.append(d)});e.append(b)}
 {const yr=BK.filter(x=>x.o<1e4),m=yr.filter(x=>x.o>=2000).length;const e=K('w12','Больше всего книг из '+top(cnt(yr.filter(x=>x.o>1800),x=>Math.floor(x.o/10)*10))[0]+'-х','По году написания'),b=el('div','yr');let n=0;const col=(z,t,c)=>{const d=el('div',c);z.forEach(x=>d.append(mi(x,n++,x.yy)));if(t)d.append(el('span','',t));b.append(d)};
  col(yr.filter(x=>x.o<0),'VIII в. до н. э.','old');col(yr.filter(x=>x.o>0&&x.o<1800),'1300-е','old');col([],'','sk');for(let y=1830;y<2030;y+=10)col(yr.filter(x=>x.o>=y&&x.o<y+10).sort((a,b)=>a.o-b.o),y+(y===1830?'-е':''));e.append(b);requestAnimationFrame(()=>b.scrollLeft=1e4)}
 bars(K('w6',(([g])=>(s=>s[0].toUpperCase()+s.slice(1))(ACC[g]||g)+' читаю чаще всего')(top(cnt(BK.filter(x=>x.done),x=>x.g)))),gs.slice(0,7).map(g=>{const z=BK.filter(x=>x.g.includes(g));return[g,z.filter(x=>x.done).length,z.length]}));
 {const ac={};BK.forEach(x=>x.a.split(', ').forEach(a=>{if(a!=='Сборник')(ac[a==='George Orwell'?'Джордж Оруэлл':/Лавкрафт/.test(a)?'Говард Лавкрафт':a]??=[]).push(x)}));const z=Object.entries(ac).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).slice(0,7),e=K('w6','Чаще всего на полке '+z.filter(v=>v[1].length===z[0][1].length).slice(0,2).map(v=>v[0]).join(' и ')),b=el('div','at');let n=0;z.filter(v=>v[1].length>1).forEach(([a,v])=>{const d=el('div'),p=el('p');v.slice(0,4).forEach(x=>p.append(mi(x,n++)));d.append(p,el('b','',a),el('em','',pl(v.length,'книга','книги','книг')));b.append(d)});e.append(b)}
 {const D=s=>{const m=s.match(/(\d+)\.(\d+)\.(\d+)/);return m?new Date(+m[3],m[2]-1,+m[1]):null};const z=BK.map(x=>[x,D(x.rd),D(x.ad)]).filter(v=>v[1]&&x0(v[0].rd));function x0(s){return s!=='01.01.2025'&&!s.endsWith('2024')}
  const M=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'],MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],bm=top(cnt(z,v=>v[1].getFullYear()*12+v[1].getMonth()))[0],e=K('w12',MN[bm%12]+' '+Math.floor(bm/12)+' был самым книжным','По дате прочтения');let n=0;[...new Set(z.map(v=>v[1].getFullYear()))].sort().forEach(y=>{e.append(el('p','my',y));const g=el('div','mo');M.forEach((m,j)=>{const d=el('div');d.dataset.m=m;z.filter(v=>v[1].getFullYear()===y&&v[1].getMonth()===j).forEach(v=>d.append(mi(v[0],n++,v[1].getDate()+' '+['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][j])));g.append(d)});e.append(g)});const l=el('div','mo lb');M.forEach(m=>l.append(el('span','',m)));e.append(l);
  const fast=z.filter(v=>v[2]&&v[1]-v[2]>0).sort((a,b)=>(a[1]-a[2])-(b[1]-b[2])).filter(v=>!/аудиосп/.test(v[0].g))[0],th=[...paper].sort((a,b)=>b.pn-a.pn),old=[...BK].sort((a,b)=>a.o-b.o)[0];
  for(const[x,t]of[[th[0],'Самая толстая, '+num(th[0].pn)+'\u00a0стр.'],[th.at(-1),'Самая тонкая, '+th.at(-1).pn+'\u00a0стр.'],[old,'Самая старая, '+old.yy],[fast[0],'Самая быстрая, '+pl(Math.round((fast[1]-fast[2])/864e5),'день','дня','дней')]]){const c=vars(el('button','k w3 rc'),x),d=el('div');d.append(el('span','',t),el('b','',x.t));c.append(book(x,size(x,150,x.au?112:130)),d);c.onclick=()=>{cur=BK;open(x,c)};be.append(c)}}
 const io=new IntersectionObserver(v=>v.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target.style.setProperty('--dl',v.filter(q=>q.isIntersecting).indexOf(e)*70+'ms');e.target.classList.add('on');const n=$('[data-to]',e.target);if(n&&!still){const t0=performance.now(),to=+n.dataset.to,f=t=>{const p=Math.min(1,(t-t0)/1100);n.textContent=Math.round(to*(1-(1-p)**3));p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)}}}),{threshold:.18});$$('.k',be).forEach(e=>{e.classList.add('in0');e.style.setProperty('--n',0);io.observe(e)})}
