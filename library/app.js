// Библиотека kirmesch.ru/library/. Книги — library/books/<номер>.json, в страницу их кладёт scripts/library.mjs
// Добавление, правка и сохранение — add.js: грузится только с ключом GitHub (один на весь сайт); ?edit без ключа спрашивает его, до этого страница гостевая
const OWN=!!localStorage.getItem('gh-key'),VER=document.currentScript.src.split('?')[1]||'';
const BK=JSON.parse(document.getElementById('bk').textContent);
// то, что уже сохранено, но ещё не доехало до сайта: лежит в этом браузере и показывается поверх
const FIELDS='i t a s g f r p y e l v n w h c ad rd isbn yi sr tr bi ln ag mt rp'.split(' '),pure=x=>Object.fromEntries(FIELDS.filter(k=>x[k]!=null).map(k=>[k,x[k]])),same=(a,b)=>JSON.stringify(pure(a))===JSON.stringify(pure(b)),twin=(a,b)=>a.isbn&&b.isbn?a.isbn===b.isbn:a.t===b.t;
const news=v=>{if(v)localStorage.setItem('books-new',JSON.stringify(v));return v||JSON.parse(localStorage.getItem('books-new')||'[]')};
const next=()=>Math.max(-1,...BK.map(x=>x.i))+1;
if(OWN)news(news().filter(q=>{const n=BK.findIndex(x=>x.i===q.book.i);if(q.del){if(n>=0&&twin(BK[n],q.book))return BK.splice(n,1);return false}if(n>=0&&same(BK[n],q.book))return false;if(n>=0&&q.fresh&&!twin(BK[n],q.book)){q.book.i=next();q.book.n=String(q.book.i+1)}const x={...q.book,src:q.img};if(n>=0&&(!q.fresh||twin(BK[n],q.book)))BK[n]=x;else BK.push(x);return true}));
const $=(q,r=document)=>r.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)],el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const svg=d=>`<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,mob=matchMedia('(max-width:760px)'),mid=matchMedia('(max-width:1000px)'),SP='cubic-bezier(.32,.72,0,1)';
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
// разворот внутри: рендер из Blender в нескольких ширинах (scripts/book), берём ближайшую; крышку красит --c
const RW=[63,69,80,128,161],inn=x=>{const r=x.w/x.h*100;return RW.reduce((a,b)=>Math.abs(b-r)<Math.abs(a-r)?b:a)};
const vars=(e,x)=>{e.style.setProperty('--c',x.c);e.style.setProperty('--t',x.tc);const n=inn(x);e.style.setProperty('--pl',`url(i/l${n}.webp)`);e.style.setProperty('--pr',`url(i/r${n}.webp)`);return e};
const img=(x,lazy)=>{const i=el('img');i.src=cov(x);i.alt='';i.width=x.w;i.height=x.h;if(lazy)i.loading='lazy';return i};
const size=(x,H,W)=>Math.round(Math.min(H*x.w/x.h,W));
const book=(x,w,lazy)=>{const b=vars(el('div','bk'+(x.au?' a':'')),x);b.style.width=w+'px';b.style.aspectRatio=x.w+'/'+x.h;const c=el('div','cv');c.append(img(x,lazy));if(!x.au)c.append(el('div','bc'));b.append(el('div',x.au?'vn':'pg'),c);return b};
// корешки
const paper=BK.filter(x=>x.f==='Бумажная');
{const S=$('#sp'),A=[53,0,40,49,36,2,51,8,44,38,64].map(i=>BK.find(x=>x.i===i)).filter(Boolean),R=[-6,3,-2,5,-4,2,-3,6,-2,4,-5],Y=[6,-8,10,-4,8,-10,4,-6,10,-6,8];
A.forEach((x,n)=>{const b=el('button'),i=el('img');i.src=cov(x);i.alt='';b.append(i);b.dataset.i=x.i;b.setAttribute('aria-label',x.t);for(const[k,v]of[['n',n],['h',x.w/x.h>.9?150:206],['r',R[n]+'deg'],['y',Y[n]+'px']])b.style.setProperty('--'+k,v);hint(b,x);b.onclick=()=>{tip.classList.remove('on');cur=A;open(x,b)};S.append(b)});toss(S)}
// каталог
const gc={};BK.forEach(x=>x.g.forEach(g=>gc[g]=(gc[g]||0)+1));const gs=Object.keys(gc).sort((a,b)=>gc[b]-gc[a]||a.localeCompare(b));
const cl=s=>s.replace(/[«"]/g,''),day=s=>{const m=(s||'').match(/(\d+)\.(\d+)\.(\d{4})/);return m?+(m[3]+m[2]+m[1]):null};
// порядок: [название, значение книги, куда смотрит сразу]; книги без значения всегда в конце
const ORD={s:['По полкам'],n:['По номеру',x=>+x.n,1],o:['По году',x=>x.o<1e4?x.o:null,1],t:['По названию',x=>cl(x.t),1],r:['По оценке',x=>x.r||null,-1],d:['По дате прочтения',x=>x.done?day(x.rd):null,-1]};
let dir=1;const gen=drop($('#gen'),[['','Все жанры',BK.length],...gs.map(g=>[g,g,gc[g]])],'',()=>list()),ord=drop($('#ord'),Object.entries(ORD).map(([k,v])=>[k,v[0]]),'s',v=>{dir=ORD[v][2]||1;turnDir();list()});
const turnDir=()=>{const b=$('#dir');b.disabled=ord.value==='s';b.setAttribute('aria-label',dir>0?'По возрастанию':'По убыванию');b.classList.toggle('dn',dir<0)};$('#dir').onclick=()=>{dir=-dir;turnDir();list()};turnDir();
const norm=s=>s.toLowerCase().replace(/ё/g,'е'),rate=x=>x.r>4?'Любимая':x.r?x.r+' из 4':'';
// поиск: слова в названии, авторе, серии, издательстве, жанре и метках; цифры — ещё и по ISBN, с дефисами, без них и в старом виде из 10 знаков
const found=(x,k)=>{const d=k.replace(/[\s-]/g,'');if(/^\d{4,12}[\dx]?$/.test(d)&&x.isbn&&(x.isbn.includes(d)||d.length===10&&x.isbn.slice(3,12)===d.slice(0,9)))return true;return norm([x.t,x.a,x.sr,x.e,x.g,x.mt].flat().filter(Boolean).join(' ')).includes(k)};
const card=(x,n,o)=>{const b=el('button','c in0'+(x.au?' a':'')),w=el('div','b'),H=mob.matches?142:184;b.style.setProperty('--n',Math.min(n,14));b.dataset.i=x.i;b.onclick=()=>open(x,b);
 w.append(book(x,size(x,H*(x.au?.8:.88+.12*((x.i*7)%5)/4),mob.matches?(x.au?88:102):(x.au?116:138)),n>14));b.append(w,el('b','',x.t),el('i','',o==='o'&&x.yy?x.yy:o==='r'&&x.r?rate(x):o==='d'&&x.rd?x.rd:x.a));return b};
// ПОЛКИ. Крупная книга, книга во весь квадрат, широкая со словами и серия одной плиткой; остальные обычные.
// Число широких подбирается так, чтобы на компьютере ряды из 7 заканчивались ровно, сколько бы книг ни добавили
const tile=(c,x,...k)=>{const t=vars(el('button',c),x);t.dataset.i=x.i;t.onclick=()=>open(x,t);t.append(...k);return t};
const words=x=>{const v=(x.v||'').replace(/\{[^}]*\}/g,'').trim();if(!v)return[x.l,false];const s=v.match(/^[\s\S]{40,130}?[.!?](?=\s|$)/)?.[0]||(v.slice(0,125).match(/^[\s\S]{40,}(?=,)/)?.[0]||v.slice(0,115).replace(/[\s,]+\S*$/,''))+'…';return[s,true]};
const big=(f,rt)=>{const d=el('div');d.append(el('b','',f.t),el('i','',f.a),el('p','',f.l));if(f.r)d.append(el('em','',f.r>4?'Любимая книга':'Оценка '+rate(f)));return tile('ft'+(rt?' rt':''),f,book(f,size(f,mob.matches?186:290,mob.matches?130:250)),d)};
const wide=x=>{const d=el('div'),[t,own]=words(x);d.append(el('p',own?'qu':'',t),el('b','',x.t),el('i','',x.a));return tile('wd',x,book(x,size(x,mob.matches?150:196,mob.matches?104:x.au?150:140),true),d)};
const post=x=>tile('pt',x,book(x,size(x,mob.matches?210:330,mob.matches?150:230),true),el('b','',x.t),el('i','',x.a));
const row3=(name,v)=>{const e=vars(el('div','sr'),v[0]),h=el('b','',name),b=el('div');h.append(el('small','',v.length));v.forEach(x=>{const q=el('button','s1');q.dataset.i=x.i;q.setAttribute('aria-label',x.t);hint(q,x);q.append(book(x,size(x,mob.matches?120:158,(mob.matches?290:432)/v.length-16-(x.au?18:0)),true));q.onclick=()=>open(x,q);b.append(q)});e.append(h,b);return e};
const serie=x=>(x.mt||[]).find(m=>m.startsWith('Серия '))?.replace(/^Серия «(.*)»$/,'$1')||'';
function shelf(z,j){if(z.length<5)return z.map((x,n)=>card(x,n));z=[...z];const out=[],sp=[],take=x=>z.splice(z.indexOf(x),1)[0],best=(a,b)=>b.r-a.r||(b.v?1:0)-(a.v?1:0)||a.i-b.i;
 const f=take([...z].sort(best)[0]);out.push(big(f,j%2));
 const G={};z.forEach(x=>{const k=serie(x)||(x.sr&&z.some(q=>q!==x&&q.sr===x.sr&&q.a===x.a)?x.sr:'');if(k)(G[k]??=[]).push(x)});
 for(const[k,v]of Object.entries(G)){const first=z.find(x=>x.t===k);if(first&&!v.includes(first))v.unshift(first);if(v.length>1&&v.length<5&&z.length-v.length>3)sp.push(row3(k,v.map(take)))}
 // сколько взять широких и крупных и как их расставить, чтобы ряды заканчивались ровно при любом числе книг: перебираем и берём раскладку без дыр
 const C=mob.matches?3:mid.matches?5:7,by=[...z].sort((a,b)=>(b.v?1:0)-(a.v?1:0)||b.l.length-a.l.length),pb=[...z].sort((a,b)=>(a.au-b.au)||best(a,b))[0];let top=null;
 for(let P=0;P<(z.length>7?2:1);P++)for(let W=0;W<4;W++){const v=by.filter(x=>!P||x!==pb).slice(0,W),left=z.length-P-W;if(left<4&&P+W)continue;const S=[...sp.map(()=>3),...(P?[2]:[]),...v.map(()=>3)];
  for(let q=1;q<6;q++)for(let t=0;t<2;t++){const L=[];let k=0,n=0;const T=t?[...S.keys()].reverse():[...S.keys()];for(;k<left||n<S.length;){if(n<S.length&&(k>=left||k>=n*q+(j%2?1:0)))L.push(T[n++]);else{L.push(-1);k++}}
   const c=holes(L.map(o=>o<0?1:S[o]),C,j%2)*4+Math.abs(W-(z.length>9?2:1))+(P?0:1)+q*.01;if(!top||c<top.c)top={c,L,P,v}}}
 if(top.P)sp.push(post(take(pb)));top.v.forEach(x=>sp.push(wide(take(x))));let n=0;return[...out,...top.L.map(o=>o<0?card(z[n],n++):sp[o])]}
// пустые клетки в сетке из C колонок после плотной укладки, как её делает браузер: 1 — книга, 2 — квадрат 2×2, 3 — плитка 3×1; крупная книга уже стоит
function holes(L,C,rt){const G=[],at=(r,c)=>G[r]?.[c],put=(r,c,w,h)=>{for(let y=r;y<r+h;y++)for(let x=c;x<c+w;x++)(G[y]??=[])[x]=1};put(0,C===3?0:rt?C-3:0,3,C===3?1:2);let area=C===3?3:6;
 for(const k of L){const w=k,h=k===2?2:1;area+=w*h;place:for(let r=0;;r++)for(let c=0;c+w<=C;c++){let ok=1;for(let y=r;y<r+h&&ok;y++)for(let x=c;x<c+w;x++)if(at(y,x)){ok=0;break}if(ok){put(r,c,w,h);break place}}}return G.length*C-area}
function draw(){const k=norm($('#q').value.trim()),g=gen.value,o=ord.value;let r=BK.filter(x=>(!st||x.s===st)&&(!g||x.g.includes(g))&&(!k||found(x,k)));const out=$('#out'),val=ORD[o][1];
 if(val)r=r.map(x=>[val(x),x]).sort(([a,x],[b,y])=>(a==null)-(b==null)||(typeof a==='string'?a.localeCompare(b,'ru'):a-b)*dir||x.i-y.i).map(v=>v[1]);cur=r;
 if(!r.length)return out.replaceChildren(el('p','no','Ничего не найдено'));
 if(vw==='l'){const t=el('div','t');r.forEach((x,n)=>{const b=el('button','r in0');b.style.setProperty('--n',Math.min(n,14));b.dataset.i=x.i;b.onclick=()=>open(x,b);b.append(img(x,n>14),el('span','',x.t),el('span','',x.a),el('span','',o==='r'?rate(x):o==='d'?x.rd:x.yy),el('span','',x.s));t.append(b)});return out.replaceChildren(t)}
 if(o!=='s'||g||k){const b=el('div','g');r.forEach((x,n)=>b.append(card(x,n,o)));return out.replaceChildren(b)}
 out.replaceChildren(...SH.map((s,j)=>{const z=r.filter(x=>x.sh===j);if(!z.length)return'';const e=el('section'),h=el('h2','h',s[0]),b=el('div','g');h.append(el('small','',z.length));b.append(...shelf(z,j));e.append(h,b);return e}));
 cur=$$('[data-i]',out).map(e=>r.find(x=>x.i===+e.dataset.i))}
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
// панель на телефоне: вниз закрыть, вбок соседняя книга
function swipe(P){let a=null;const end=()=>{P.style.transition='';P.style.transform='';a=null};
 P.addEventListener('touchstart',e=>{if(!mob.matches||e.touches.length>1||e.target.closest('input,textarea,select,.seg'))return;const t=e.touches[0];a={x:t.clientX,y:t.clientY,t:e.timeStamp,top:($('.sc',P)?.scrollTop||0)<=0,m:'',d:0,v:0,ly:t.clientY,lt:e.timeStamp}},{passive:true});
 P.addEventListener('touchmove',e=>{if(!a)return;const t=e.touches[0],dx=t.clientX-a.x,dy=t.clientY-a.y;if(!a.m){if(Math.hypot(dx,dy)<8)return;a.m=Math.abs(dx)>Math.abs(dy)*1.3?'x':dy>0&&a.top?'y':'n'}if(a.m==='n')return;e.preventDefault();a.dx=dx;if(a.m==='y'){a.d=Math.max(0,dy);a.v=a.v*.6+(t.clientY-a.ly)/Math.max(1,e.timeStamp-a.lt)*.4;a.ly=t.clientY;a.lt=e.timeStamp;P.style.transition='none';P.style.transform=`translateY(${a.d}px)`;dim.style.transition='none';dim.style.opacity=Math.max(0,1-a.d/P.offsetHeight)}else if(sel){const k=$('.top',P);if(k)k.style.transform=`translateX(${dx*.55}px)`}},{passive:false});
 const up=()=>{if(!a)return;const{m,d,v,dx}=a;end();dim.style.transition=dim.style.opacity='';if(m==='y'&&(d>120||v>.55&&d>24))return close();if(m==='x'&&sel){const k=$('.top',P);if(Math.abs(dx)>60){return $(dx<0?'.ctl .nx':'.ctl .pv',P).click()}if(k){k.animate([{transform:`translateX(${dx*.55}px)`},{transform:'none'}],{duration:620,easing:SPR});k.style.transform=''}}};
 P.addEventListener('touchend',up);P.addEventListener('touchcancel',()=>{if(a){end();dim.style.transition=dim.style.opacity='';const k=$('.top',P);if(k)k.style.transform=''}})}

press($('#seg'),['','Прочитано','Прослушано','Не прочитано'].map(s=>[s,s||'Все']),'',v=>{st=v;list()});
press($('#vw'),[['g','Обложки','M3 3h4.5v4.5H3zM10.5 3H15v4.5h-4.5zM3 10.5h4.5V15H3zM10.5 10.5H15V15h-4.5z'],['l','Список','M3 5h12M3 9h12M3 13h12']],'g',v=>{vw=v;list()});
$('#q').oninput=list;mob.addEventListener('change',list);mid.addEventListener('change',list);list();
// панель прилипла к верху — под ней размытие
new IntersectionObserver(([e])=>e.target.classList.toggle('stk',e.intersectionRatio<1&&e.boundingClientRect.top<=1),{rootMargin:'-1px 0px 0px 0px',threshold:[0,1]}).observe($('.bar'));
// разделы
let built=false;const go=v=>{if(v!=='stats'&&!still)reveal($$('#books h1,#books .hero p,#sp,.bar'));const s=v==='stats';$('#books').hidden=s;$('#stat').hidden=!s;if(s&&!built){built=true;stats()}scrollTo(0,0)};
const tb=press($('#tab'),[['books','Книги'],['stats','Статистика']],'books',v=>{history.replaceState(null,'','#'+v);go(v)});
if(location.hash==='#stats'){tb('stats');go('stats')}
// штамп: кадры движения из 3D-сцены
const FR=[3,4,5,6,7,8,9,10,11],fr=FR.map(n=>{const i=new Image;i.src=`i/s${n}.webp`;return i}),ready=Promise.all(fr.map(i=>i.decode().catch(()=>{})));
// номер книги рукой Кирилла (ruka.js): три почерка каждой цифры, чернила открываются вслед за пером
const SVN='http://www.w3.org/2000/svg',SAME={'01':'00',31:'30',62:'61',71:'70',72:'70'};let inkN=0;
const hand=(no,i=0)=>{const e=el('span','nn');[...String(no||'')].forEach((c,k)=>{if(!/\d/.test(c))return;const v=c+(i+k*2+ +c)%3,[w,o,sw,L]=RUKA[SAME[v]||v],s=document.createElementNS(SVN,'svg'),id='ru'+inkN++;s.setAttribute('viewBox',`0 0 ${w} 218`);
 s.innerHTML=`<clipPath id="${id}"><path d="${o}" clip-rule="evenodd"/></clipPath><path class="o" d="${o}" fill-rule="evenodd"/><g clip-path="url(#${id})" stroke-width="${sw}">${L.map(([d,l])=>`<path d="${d}" pathLength="${l}" stroke-dasharray="${l} ${l*2}"/>`).join('')}</g>`;e.append(s)});e.setAttribute('aria-hidden','true');return e};
// пишем номер: росчерк за росчерком, между ними перо отрывается
const ink=(nn,now=still)=>{if(!nn||nn.classList.contains('on'))return Promise.resolve();nn.classList.add('on');if(now){nn.classList.add('dry');return Promise.resolve()}
 let t=60;$$('svg',nn).forEach(s=>{$$('g path',s).forEach(p=>{const l=+p.getAttribute('pathLength'),d=110+l*.62;p.animate({opacity:[1,1],strokeDashoffset:[l,0]},{duration:d,delay:t,easing:'cubic-bezier(.45,.1,.5,.95)',fill:'forwards'});t+=d+55});t+=45});
 return wait(t).then(()=>nn.classList.add('dry'))};
const stampOf=(date,no,i)=>{const m=el('div','mark');[...date].forEach((c,k)=>{const s=el('s'),n=date.slice(0,k).split(c).length-1;s.style.setProperty('--k',k);s.style.setProperty('--d',c==='.'?10:n%2&&c<3?11+ +c:c);m.append(s)});m.append(hand(no,i));if(i!=null)for(const[k,v]of[['tr',-6+i*7%10+'deg'],['tx',i*5%9-4+'%'],['ty',i*11%25-14+'%'],['ta',.74+i*3%7*.03]])m.style.setProperty('--'+k,v);return m};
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
 hm.classList.add('on');if(still)ink($('.nn',hm));else{setTimeout(ink,420,$('.nn',hm));await wait(120);await hs.move(640,p=>{hs.put(p<.22?8-9*p:p<.7?6:6+2*(p-.7)/.3);mv(d*(p*p*(3-2*p)))})}
 hs.put(8);mv(d,1);{const home=()=>[hp(),0],put=(x,y)=>{hs.c.style.transform=`translate(${x}px,${y}px)`},eas=p=>p*p*(3-2*p),mix=(a,b,p)=>a+(b-a)*p;
 const b=el('button','hit');b.setAttribute('aria-label','Поставить печать');const pl=()=>{const w=hm.offsetWidth;b.style.cssText=`left:${hm.offsetLeft+hp()-w*.12}px;top:${hm.offsetTop-w*.42}px;width:${w*1.05}px;height:${w*.95}px`};pl();addEventListener('resize',pl);
 // куда ложатся следующие печати: только на чистый фон, не на книги, заголовок и сам штамп
 const spots=(m,btn,w)=>{const R=hero.getBoundingClientRect(),o={x:R.left+m.offsetLeft,y:R.top+m.offsetTop},pad=mob.matches?6:24,hw=w*.53,hh=w*.3,box=(e,p=0)=>{const r=e.getBoundingClientRect();return[r.left-p,r.top-p,r.right+p,r.bottom+p]};
  const tx=e=>{const g=document.createRange();g.selectNodeContents(e);return[...g.getClientRects()].map(r=>[r.left-8,r.top+4,r.right+8,r.bottom-2])};
  const B=[...tx($('h1',hero)),...tx($('#cnt')),...$$('header>*').map(e=>box(e,6)),...$$('#sp button').map(e=>box(e,10)),box(btn,4),box(m,4)],floor=Math.max(...$$('#sp button').map(e=>e.getBoundingClientRect().top)),ok=[];
  for(let y=R.top;y<floor;y+=6)for(let x=pad+hw;x<innerWidth-pad-hw;x+=8)if(!B.some(b=>x+hw>b[0]&&x-hw<b[2]&&y+hh>b[1]&&y-hh<b[3]))ok.push([x,y]);
  const c=[o.x+w/2,o.y+w*.212],near=ok.map(p=>[p,Math.hypot(p[0]-c[0],p[1]-c[1])+Math.random()*w]).sort((a,b)=>a[1]-b[1]).map(v=>v[0]),P=[];
  // сначала врозь, не хватило места — внахлёст друг на друга, как в паспорте
  for(const[dx,dy]of[[1.08,.62],[.7,.4],[.35,.2],[0,0]])for(const p of near){if(P.length>3)break;if(P.every(q=>Math.abs(q[0]-p[0])>=w*dx||Math.abs(q[1]-p[1])>=w*dy))P.push(p)}
  while(P.length<4)P.push(P[0]||c);return P.map(p=>[p[0]-c[0],p[1]-c[1]])},RT=[7,-9,4,-10];
 let sp4=[],n=0,busy=false,cur1=0,spent=false,want=0,mk=[],pool=[],IM=null;const url=k=>ZL[k];
 const load=()=>IM||(IM=Promise.all(Object.keys(ZL).map(k=>{const i=new Image;i.src=url(k);return i.decode().then(()=>[k,i])})).then(Object.fromEntries));
 const hop=(ms,fr,a,b)=>hs.move(ms,p=>{hs.put(fr(p));put(mix(a[0],b[0],eas(p)),mix(a[1],b[1],eas(p)))}),glide=p=>p<.22?8-9*p:p<.7?6:6+2*(p-.7)/.3;
 const one=async()=>{const w=hm.offsetWidth;if(!n)sp4=spots(hm,b,w);const[x,y]=sp4[n],f=want>1?.6:1;if(!pool.length)pool=paper.filter(q=>q.ad).sort(()=>Math.random()-.5);const q=pool.pop(),m=stampOf(q.ad,q.n);m.style.translate=`${x}px ${y}px`;m.style.setProperty('--tr',RT[n]+'deg');hs.c.before(m);mk.push(m);n++;const[hx]=home();
  if(!still){await hop(170*f,p=>8-4*Math.min(1,p*1.7),[hx,0],[x,y]);await hs.run(4,8,65)}
  m.classList.add('on');setTimeout(ink,still?0:260,$('.nn',m));navigator.vibrate?.(12);if(!still){await wait(40*f);await hop(400*f,glide,[x,y],[hx,0])}};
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
const part=b=>b&&($('.bk',b)||$('img',b)||b);
// место книги на экране: центр, размер без наклона и сам наклон
const spot=e=>{const r=e.getBoundingClientRect(),q=e.closest('#sp button');return{x:r.left+r.width/2,y:r.top+r.height/2,w:e.offsetWidth*(q?1.05:1),r:q?(parseFloat(q.style.getPropertyValue('--r'))||0)*.2:0}};
// ПОЛЁТ. Книгу поднимают над остальными, несут по дуге и опускают: над чужими книгами она всегда выше, место на полке пустует, пока книга в руках
const f3=p=>p*p*(3-2*p);
async function fly(f,W,a,b){const o=el('div','flw');f.style.width=W+'px';o.append(f);o.style.cssText=`left:${b.x-W/2}px;top:${b.y-W/parseRatio(f)/2}px;width:${W}px`;await Promise.all($$('img',f).map(i=>i.decode().catch(()=>{})));
 const N=30,K=[];for(let i=0;i<=N;i++){const p=i/N,m=f3(Math.max(0,Math.min(1,(p-.1)/.8))),up=Math.sin(Math.PI*Math.min(1,p*1.02)),s=(a.w+(b.w-a.w)*m)/W*(1+.07*up);K.push({transform:`translate(${(a.x-b.x)*(1-m)}px,${(a.y-b.y)*(1-m)-34*up}px) rotate(${a.r+(b.r-a.r)*m}deg) scale(${s})`})}
 document.body.append(o);return{o,done:o.animate(K,{duration:780,easing:'linear',fill:'both'}).finished.catch(()=>{})}}
const parseRatio=f=>{const[w,h]=f.style.aspectRatio.split('/').map(Number);return w/(h||1)};
// пустое место на полке
let gone=null;const leave=t=>{if(gone&&gone!==t)gone.style.visibility='';gone=t||null;if(t)t.style.visibility='hidden'};
$('#up').onclick=()=>scrollTo({top:0,behavior:still?'auto':'smooth'});
const close=async()=>{if(adding)return shut();if(!sel)return;turn++;const x=sel,b=src?.isConnected&&+(src.dataset.i??-1)===x.i?src:gone?.isConnected&&gone.closest('[data-i]')?.dataset.i==x.i?gone.closest('[data-i]'):$(`#out [data-i="${x.i}"]`),t=part(b),bk=$('.top .bk',pan),sc=$('.sc',pan);sel=null;$('.st',pan)?.remove();
 const top=b?.closest('#sp'),go=!still&&t&&seen(b)&&sc.scrollTop<120,W=bk.offsetWidth,g=go&&goal(bk);let q=null;
 if(go){leave(t);if(top)await top.pull(b);q=bk.cloneNode(true);q.removeAttribute('tabindex')}
 pan.classList.remove('on');dim.classList.remove('on');
 if(go){const F=await fly(q,W,{x:g.left+g.width/2,y:g.top+g.height/2,w:W,r:0},spot(t));bk.style.visibility='hidden';requestAnimationFrame(()=>q.classList.remove('op'));await F.done;if(gone===t)leave();F.o.remove();top?.done()}else leave();
 b?.focus({preventScroll:true})};
let adding=false,side=0;const shown=new Set;
// шкала оценок: как я их ставлю
const SCALE=[['1','Очень скучная книга, не дочитал'],['2','Нормальная, но не зацепила, либо много воды'],['3','Хорошая книга'],['4','Отличная книга, всё в меру'],['5','Вне системы оценки: любимая книга']];
const scale=x=>{const e=el('div','sk1');SCALE.forEach(([n,t])=>{const d=el('p',x&&+n===x.r?'me1':'');d.append(el('b','',n),el('span','',t));e.append(d)});return e};
// всё остальное, что известно о книге
const facts=x=>[['Номер',x.n],['Год издания',x.yi],['Издательство',x.e],['Серия',x.sr],['Переводчик',x.tr],['Переплёт',x.bi],['Язык',x.ln],['Возраст',x.ag],['Жанры',x.g.length>1&&x.g.join(', ')],['Метки',x.mt?.join(', ')],['Оценка площадки',x.rp],['ISBN',x.isbn],['Добавлена',x.ad],[x.au?'Прослушана':'Прочитана',x.done&&x.rd]].filter(v=>v[1]);
async function open(x,from){adding=false;pan.classList.remove('ad');const was=pan.classList.contains('on'),my=++turn;tip.classList.remove('on');sel=x;src=from||null;vars(pan,x);pan.setAttribute('aria-label',x.t);
 const ctl=el('div','ctl'),nx=n=>{side=n;open(cur[(cur.indexOf(x)+n+cur.length)%cur.length])};
 for(const[c,n,d,f]of[['pv','Предыдущая книга','M10.5 4.5 6 9l4.5 4.5',()=>nx(-1)],['nx','Следующая книга','M7.5 4.5 12 9l-4.5 4.5',()=>nx(1)],['cl','Закрыть','m5 5 8 8M13 5l-8 8',close]]){const b=el('button',c);b.setAttribute('aria-label',n);b.innerHTML=svg(d);b.onclick=f;ctl.append(b)}
 if(OWN&&window.edit){const b=el('button','ed');b.setAttribute('aria-label','Изменить');b.innerHTML=svg('M11.5 3.5l3 3-8 8h-3v-3z');b.onclick=()=>edit(x);$('.cl',ctl).before(b)}
 const sc=el('div','sc'),top=el('div','top'),pp=el('div','pp'),dl=el('dl'),bk=book(x,size(x,mob.matches?214:252,x.au?mob.matches?190:216:mob.matches?170:190));top.append(bk);
 const pages=x.pn?x.p+'\u00a0стр.':x.au&&/час/.test(x.p)?x.p:'',nt=scale(x);nt.hidden=true;
 for(const[k,v]of[['Год',x.yy],['Жанр',x.g[0]],pages?['Объём',pages]:['Формат',x.f],['Оценка',rate(x)]])if(v){const q=k==='Оценка',d=el('div',q?'q1':'');d.append(el('dt','',k),el('dd','',q?null:v));if(q){const b=el('button','',v);b.insertAdjacentHTML('beforeend','<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.3"/><path d="M6.2 6.3a1.8 1.8 0 1 1 2.6 1.6c-.5.3-.8.6-.8 1.1M8 11.3v0"/></svg>');b.setAttribute('aria-expanded','false');b.onclick=()=>{nt.hidden=!nt.hidden;b.setAttribute('aria-expanded',!nt.hidden)};d.lastChild.append(b)}dl.append(d)}
 const ro=el('dl','ro'),F=facts(x);F.forEach(([k,v],n)=>{const d=el('div');if(F.length>7&&n>4)d.hidden=true;d.append(el('dt','',k),el('dd','',v));ro.append(d)});
 pp.append(el('h2','',x.t),el('p','au',x.a),...(x.l?[el('p','lo',x.l)]:[]),dl,nt,el('p','ex',[x.s,pages?x.f:''].filter(Boolean).join(' • ')));
 if(x.v){const r=el('div','rv');r.append(el('h3','','Рецензия'),el('p','',x.v));pp.append(r)}pp.append(ro);
 if(F.length>7){const m=el("button","lnk mo1","Ещё "+(F.length-5));m.onclick=()=>{$$('[hidden]',ro).forEach((d,n)=>{d.hidden=false;d.style.setProperty('--n',n);d.classList.add('nw')});m.remove()};pp.append(m)}
 [...pp.children].forEach((e,n)=>e.style.setProperty('--n',n));
 const sv=el('div','sv'),fi=el('a','btn',x.au?'Где послушать':'Где читать');fi.href='https://yandex.ru/search/?text='+encodeURIComponent([x.t,x.a==='Сборник'?'':x.a,x.au?'аудиокнига слушать':'читать'].filter(Boolean).join(' '));fi.target='_blank';fi.rel='noopener';fi.insertAdjacentHTML('beforeend','<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10l6-6M5 4h5v5"/></svg>');sv.append(fi);
 // внутри каждой книги печать с датой, номер рукой
 let mk=null,nn;if(!x.au){mk=stampOf(x.ad||'',x.n,x.i);nn=$('.nn',mk);const ix=el('div','ix');ix.append(mk);$('.pg',bk).append(ix);if(shown.has(x.i)||still){mk.classList.add('on');ink(nn,true)}}
 bk.tabIndex=0;bk.setAttribute('role','button');bk.setAttribute('aria-label',x.au?'Крутить пластинку':'Открыть обложку');bk.onclick=()=>{if(!$('.st',pan))bk.classList.toggle('op')};bk.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();bk.onclick()}};
 sc.append(top,pp);pan.replaceChildren(sc,ctl,sv);const b=from||$(`#out [data-i="${x.i}"]`),t=part(b),row=b?.closest('#sp'),r=!was&&!still&&seen(b);if(still){pan.classList.add('on');dim.classList.add('on');pan.focus({preventScroll:true});return}
 if(r){bk.style.visibility='hidden';if(row)await row.pull(b);if(my!==turn)return row?.done();const a=spot(t),g=goal(bk);pan.classList.add('on');dim.classList.add('on');pan.focus({preventScroll:true});
  const F=await fly(book(x,bk.offsetWidth),bk.offsetWidth,a,{x:g.left+g.width/2,y:g.top+g.height/2,w:bk.offsetWidth,r:0});leave(t);row?.done();await F.done;bk.style.visibility='';F.o.remove()}
 else{leave(t);pan.classList.add('on');dim.classList.add('on');pan.focus({preventScroll:true});bk.animate([{opacity:0,filter:'blur(12px)',transform:`translateX(${side*90}px) rotate(${side*5}deg) scale(.94)`},{opacity:1,filter:'blur(0)',transform:'none'}],{duration:640,easing:SOFT});side=0;await wait(460)}
 await ready;if(my!==turn)return;
 bk.classList.add('op');if(x.au)return;await wait(860);if(my!==turn||!bk.classList.contains('op'))return;
 if(mk&&!shown.has(x.i)){const s=stamper(pan),P=pan.getBoundingClientRect(),m=mk.getBoundingClientRect();s.at(m.left-P.left+m.width/2,m.top-P.top+m.height/2,mk.offsetWidth/.36);s.c.style.rotate=getComputedStyle(mk).rotate;
  const y0=sc.scrollTop;sc.addEventListener('scroll',()=>s.c.style.translate=`0 ${y0-sc.scrollTop}px`);
  await s.run(0,8,320,p=>s.c.style.opacity=Math.min(1,p*2.4));shown.add(x.i);mk.classList.add('on');await wait(150);await s.run(8,0,400,p=>s.c.style.opacity=Math.min(1,(1-p)*2.2));s.c.remove();await ink(nn)}
 await wait(1300);if(my===turn)bk.classList.remove('op')}
dim.onclick=close;swipe(pan);
addEventListener('keydown',e=>{if(adding&&e.key==='Escape')return shut();if(!sel)return;if(e.key==='Escape')close();if(e.key==='ArrowRight')$('.ctl .nx',pan).click();if(e.key==='ArrowLeft')$('.ctl .pv',pan).click();if(e.key==='Tab'){const n=$$('button,a[href],.bk[tabindex]',pan).filter(q=>q.offsetWidth),k=n.indexOf(document.activeElement);e.preventDefault();n[(k+(e.shiftKey?-1:1)+n.length)%n.length].focus()}});
// панель без книги: предложение, номер, карточка новой
const shut=()=>{adding=false;leave();pan.classList.remove('on');dim.classList.remove('on');$('#addb').focus({preventScroll:true})};
const bar=back=>{const c=el('div','ctl');if(back){const b=el('button');b.setAttribute('aria-label','Назад');b.innerHTML=svg('M10.5 4.5 6 9l4.5 4.5');b.onclick=back;c.append(b)}const b=el('button');b.setAttribute('aria-label','Закрыть');b.innerHTML=svg('m5 5 8 8M13 5l-8 8');b.onclick=shut;c.append(b);return c};
const total=()=>{$('#cnt').textContent=pl(BK.length,'книга','книги','книг').replace('\u00a0',' ')+', прочитано '+BK.filter(x=>x.done).length};total();
// гость предлагает книгу письмом
function offer(){adding=true;sel=null;++turn;pan.classList.add('ad','on');dim.classList.add('on');pan.setAttribute('aria-label','Предложить книгу');vars(pan,{c:'#e9e6df',tc:'#1c1d20'});
 const to=document.body.dataset.mail,sc=el('div','sc'),fm=el('div','fm of'),sv=el('div','sv'),go=el('a','btn','Написать письмо'),cp=el('button','lnk',to),V={};let k=0;
 const row=(key,name,area)=>{const w=el('div','w'),l=el('label','',name),f=el(area?'textarea':'input');if(area)f.rows=3;f.oninput=ref;rule(f,{max:key==='l'?1000:120});l.append(f);w.append(l);w.style.setProperty('--n',k++);V[key]=f;fm.append(w)};
 function ref(){const v=q=>V[q].value.trim(),b=[v('t')&&'Название: '+v('t'),v('a')&&'Автор: '+v('a'),v('l')&&'\n'+v('l')].filter(Boolean).join('\n');go.href='mailto:'+to+'?subject='+encodeURIComponent('Книга для библиотеки'+(v('t')?': '+v('t'):''))+'&body='+encodeURIComponent(b)}
 fm.append(el('h2','','Предложить книгу'));row('t','Название');row('a','Автор');row('l','Почему её стоит прочитать',1);ref();go.onclick=e=>{if(!V.t.value.trim()){e.preventDefault();V.t.focus()}};
 cp.onclick=async()=>{try{await navigator.clipboard.writeText(to);cp.textContent='Почта скопирована';setTimeout(()=>cp.textContent=to,1600)}catch{}};
 sv.append(go,cp);sc.append(fm);pan.replaceChildren(sc,bar(),sv);setTimeout(()=>V.t.focus({preventScroll:true}),still?0:350)}
{const t=OWN?'Добавить книгу':'Предложить книгу',b=$('#addb');b.setAttribute('aria-label',t);$('.tx',b).textContent=t;if(!OWN)b.onclick=offer;if(OWN||/[?&]edit\b/.test(location.search)){const s=el('script');s.src='add.js?'+VER;document.body.append(s)}}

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
 {const e=K('w7',(([v])=>v>4?'Чаще всего попадаются любимые':'Обычно ставлю '+v+' из 4')(top(cnt(BK,x=>x.r>1?x.r:null)))),b=el('div','hs');let n=0;[[2,'2 из 4'],[3,'3 из 4'],[4,'4 из 4'],[5,'Любимые']].forEach(([r,t])=>{const z=BK.filter(x=>x.r===r),d=el('div'),c=el('div','cl');z.forEach(x=>c.append(mi(x,n++)));d.append(c,el('b','',z.length),el('span','',t));b.append(d)});e.append(b,scale());e.id='ocenki'}
 {const yr=BK.filter(x=>x.o<1e4),m=yr.filter(x=>x.o>=2000).length;const e=K('w12','Больше всего книг из '+top(cnt(yr.filter(x=>x.o>1800),x=>Math.floor(x.o/10)*10))[0]+'-х','По году написания'),b=el('div','yr');let n=0;const col=(z,t,c)=>{const d=el('div',c);z.forEach(x=>d.append(mi(x,n++,x.yy)));if(t)d.append(el('span','',t));b.append(d)};
  col(yr.filter(x=>x.o<0),'VIII в. до н. э.','old');col(yr.filter(x=>x.o>0&&x.o<1800),'1300-е','old');col([],'','sk');for(let y=1830;y<2030;y+=10)col(yr.filter(x=>x.o>=y&&x.o<y+10).sort((a,b)=>a.o-b.o),y+(y===1830?'-е':''));e.append(b);requestAnimationFrame(()=>b.scrollLeft=1e4)}
 bars(K('w6',(([g])=>(s=>s[0].toUpperCase()+s.slice(1))(ACC[g]||g)+' читаю чаще всего')(top(cnt(BK.filter(x=>x.done),x=>x.g)))),gs.slice(0,7).map(g=>{const z=BK.filter(x=>x.g.includes(g));return[g,z.filter(x=>x.done).length,z.length]}));
 {const ac={};BK.forEach(x=>x.a.split(', ').forEach(a=>{if(a!=='Сборник')(ac[a==='George Orwell'?'Джордж Оруэлл':/Лавкрафт/.test(a)?'Говард Лавкрафт':a]??=[]).push(x)}));const z=Object.entries(ac).sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).slice(0,7),e=K('w6','Чаще всего на полке '+z.filter(v=>v[1].length===z[0][1].length).slice(0,2).map(v=>v[0]).join(' и ')),b=el('div','at');let n=0;z.filter(v=>v[1].length>1).forEach(([a,v])=>{const d=el('div'),p=el('p');v.slice(0,4).forEach(x=>p.append(mi(x,n++)));d.append(p,el('b','',a),el('em','',pl(v.length,'книга','книги','книг')));b.append(d)});e.append(b)}
 {const D=s=>{const m=s.match(/(\d+)\.(\d+)\.(\d+)/);return m?new Date(+m[3],m[2]-1,+m[1]):null};const z=BK.map(x=>[x,D(x.rd),D(x.ad)]).filter(v=>v[1]&&x0(v[0].rd));function x0(s){return s!=='01.01.2025'&&!s.endsWith('2024')}
  const M=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'],MN=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'],bm=top(cnt(z,v=>v[1].getFullYear()*12+v[1].getMonth()))[0],e=K('w12',MN[bm%12]+' '+Math.floor(bm/12)+' был самым книжным','По дате прочтения');let n=0;[...new Set(z.map(v=>v[1].getFullYear()))].sort().forEach(y=>{e.append(el('p','my',y));const g=el('div','mo');M.forEach((m,j)=>{const d=el('div');d.dataset.m=m;z.filter(v=>v[1].getFullYear()===y&&v[1].getMonth()===j).forEach(v=>d.append(mi(v[0],n++,v[1].getDate()+' '+['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][j])));g.append(d)});e.append(g)});const l=el('div','mo lb');M.forEach(m=>l.append(el('span','',m)));e.append(l);
  const fast=z.filter(v=>v[2]&&v[1]-v[2]>0).sort((a,b)=>(a[1]-a[2])-(b[1]-b[2])).filter(v=>!/аудиосп/.test(v[0].g))[0],th=[...paper].sort((a,b)=>b.pn-a.pn),old=[...BK].sort((a,b)=>a.o-b.o)[0];
  for(const[x,t]of[[th[0],'Самая толстая, '+num(th[0].pn)+'\u00a0стр.'],[th.at(-1),'Самая тонкая, '+th.at(-1).pn+'\u00a0стр.'],[old,'Самая старая, '+old.yy],[fast[0],'Самая быстрая, '+pl(Math.round((fast[1]-fast[2])/864e5),'день','дня','дней')]]){const c=vars(el('button','k w3 rc'),x),d=el('div');d.append(el('span','',t),el('b','',x.t));c.append(book(x,size(x,150,x.au?112:130)),d);c.onclick=()=>{cur=BK;open(x,c)};be.append(c)}}
 const io=new IntersectionObserver(v=>v.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);e.target.style.setProperty('--dl',v.filter(q=>q.isIntersecting).indexOf(e)*70+'ms');e.target.classList.add('on');const n=$('[data-to]',e.target);if(n&&!still){const t0=performance.now(),to=+n.dataset.to,f=t=>{const p=Math.min(1,(t-t0)/1100);n.textContent=Math.round(to*(1-(1-p)**3));p<1&&requestAnimationFrame(f)};requestAnimationFrame(f)}}}),{threshold:.18});$$('.k',be).forEach(e=>{e.classList.add('in0');e.style.setProperty('--n',0);io.observe(e)})}
