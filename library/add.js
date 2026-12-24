// Добавление и правка книг, только у владельца: номер → варианты из источников → выбор → полка → GitHub
// поиск живёт на маке: scripts/books/mac.mjs; обложки тоже идут через него
const MAC='http://localhost:4317';
const lookup=async n=>{const w=wait(still?0:900);let D;try{const r=await(await fetch(MAC+'/find?isbn='+n,{signal:AbortSignal.timeout(2e4)})).json();if(r.ok)D={...r,g:r.g[0]||'',f:'Бумажная',cv:await Promise.all(r.cv.map(async([u,t])=>{try{const c=await fetch(MAC+'/cover?u='+encodeURIComponent(u));return c.ok&&[URL.createObjectURL(await c.blob()),t]}catch{}})).then(v=>v.filter(Boolean))}}catch{D={off:true}}await w;return D};
const one=v=>Array.isArray(v)?v[0]?.[0]||'':v||'',many=v=>Array.isArray(v)?v:[];
// штрихкод EAN-13 рисуется по мере набора
const EL='0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011'.split(' '),EP='LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL'.split(' ');
const inv=s=>s.replace(/./g,c=>1-c),rev=s=>[...s].reverse().join('');
const isb=s=>{s=s.toUpperCase().replace(/[^0-9X]/g,'');if(s.length===10&&s[0]!=='9'){let q=0;[...s].forEach((c,i)=>q+=(c==='X'?10:+c)*(10-i));if(q%11)return'';s='978'+s.slice(0,9);let k=0;[...s].forEach((c,i)=>k+=c*(i%2?3:1));return s+(10-k%10)%10}
 if(!/^97[89]\d{10}$/.test(s))return'';let k=0;[...s].forEach((c,i)=>k+=c*(i%2?3:1));return k%10?'':s};
// 15 групп полосок: метка, 6 цифр, середина, 6 цифр, метка; перерисовываем только изменившиеся
function ean(v,d){const on=d.length;d=d.padEnd(13,'0');const f=+d[0],G=[['101',0,120],...[...d.slice(1,7)].map((c,i)=>[EP[f][i]==='L'?EL[c]:rev(inv(EL[c])),i+1,108]),['01010',7,120],...[...d.slice(7)].map((c,i)=>[inv(EL[c]),i+7,108]),['101',12,120]];let x=0;
 G.forEach(([m,k,h],n)=>{const y=k<on,key=m+y;let g=v.children[n];if(!g)v.append(g=document.createElementNS('http://www.w3.org/2000/svg','g'));if(g.key!==key){let s='',j=0;[...m].forEach((c,q)=>{if(c==='1')s+=`<rect x="${(x+q)*2.78}" width="2.78" height="${h}"${y?` class="y" style="--d:${q*16}ms"`:''}/>`});g.innerHTML=s;g.key=key}x+=m.length})}
function scan(num){adding=true;sel=null;const my=++turn;pan.classList.add('ad','on');dim.classList.add('on');pan.setAttribute('aria-label','Добавить книгу');vars(pan,{c:'#e9e6df',tc:'#1c1d20'});
 const sc=el('div','sc'),s=el('div','sn'),w=el('div','ei'),v=document.createElementNS('http://www.w3.org/2000/svg','svg'),i=el('input'),m=el('p','ms'),x=el('div');v.setAttribute('class','ean');v.setAttribute('viewBox','0 0 264 120');v.setAttribute('preserveAspectRatio','none');v.setAttribute('aria-hidden','true');w.append(v);
 i.inputMode='numeric';i.placeholder='ISBN';i.setAttribute('aria-label','ISBN');i.autocomplete='off';m.setAttribute('role','status');s.append(el('h2','','Добавить книгу'),w,i,m,x);sc.append(s);pan.replaceChildren(sc,bar());
 const own=()=>{const b=el('button','lnk','Заполнить вручную');b.onclick=()=>form({t:'',a:'',y:[],p:'',e:'',g:'',f:'Бумажная',l:[],cv:[]});x.replaceChildren(b)};own();
 // полоски догоняют цифры по одной, даже когда номер пришёл весь сразу
 let sh=0,tm=0,pl='',t1=0;const dig=()=>i.value.replace(/\D/g,'').slice(0,13),full=()=>isb(i.value)&&dig().length===13;
 const step=()=>{tm=0;if(my!==turn)return;const d=pl||dig();if(sh<d.length){sh++;if(pl)i.value=pl.slice(0,sh);ean(v,d.slice(0,sh));tm=setTimeout(step,still?0:78);return}if(pl||full()){pl='';setTimeout(()=>my===turn&&go(),still?0:260)}};
 const draw=()=>{const d=dig();sh=Math.min(sh,d.length);ean(v,d.slice(0,sh));if(!tm)step()},play=n=>{clearTimeout(tm);tm=0;pl=n;sh=0;i.value='';ean(v,'');step()};ean(v,'');
 const go=async()=>{const n=isb(i.value);if(!n){m.textContent='Проверьте цифры';return}const z=BK.find(q=>q.isbn===n);if(z){const b=el('button','hv'),d=el('div');m.textContent='Уже на полке';d.append(el('b','',z.t),el('i','',z.a));b.append(img(z),d);b.onclick=()=>{cur=BK;open(z)};x.replaceChildren(b);return}
  m.textContent='';s.classList.add('go');const D=await lookup(n);if(my!==turn||!adding)return;s.classList.remove('go');if(D&&!D.off)form(D,n);else if(D){m.textContent='Поиск на маке не запущен';own()}else{m.textContent='По этому номеру ничего не нашлось';own()}};
 i.oninput=()=>{m.textContent='';if($('.hv',x))own();const d=dig(),t=performance.now();if(pl)return;if(d.length<2)t1=t;if(d.length>=13&&full()&&t-t1<600&&!still)return play(d);draw()};i.onkeydown=e=>{if(e.key==='Enter')go()};if(typeof num==='string'){play(num)}else setTimeout(()=>my===turn&&i.focus({preventScroll:true}),still?0:350)}
// сканер печатает номер быстрее человека: ловим его на любой странице
if(OWN){let buf='',t0=0;addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;const t=performance.now();if(t-t0>60)buf='';t0=t;if(/^\d$/.test(e.key)){buf+=e.key;if(buf.length===13&&isb(buf)){const n=buf;buf='';tip.classList.remove('on');scan(n)}}else if(e.key==='Enter'&&buf.length>5)e.preventDefault()},true)}
const mean=i=>{const c=el('canvas');c.width=c.height=8;const g=c.getContext('2d');g.drawImage(i,0,0,8,8);const d=g.getImageData(0,0,8,8).data,s=[0,0,0];for(let k=0;k<256;k++)if(k%4<3)s[k%4]+=d[k]/64;return'#'+s.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('')};
function form(D,n,old){++turn;let pic=!old;const x=old?{...old,src:cov(old)}:{i:next(),n:String(next()+1),w:320,h:500,c:'#cfc9bd',tc:'#1c1d20',f:D.f,src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="500"><rect width="320" height="500" fill="#cfc9bd"/></svg>')};
 const sc=el('div','sc'),top=el('div','top'),th=el('div','th'),fm=el('div','fm'),sv=el('div','sv'),ok=el('button','btn',old?'Сохранить':'Поставить на полку');let k=0;const V={};
 const show=()=>{vars(pan,x);const b=book(x,size(x,220,170));top.replaceChildren(b);if(!still)b.animate([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],{duration:420,easing:SP})};
 const put=async(src,b)=>{const i=new Image;i.src=src;await i.decode();Object.assign(x,{src,w:i.naturalWidth,h:i.naturalHeight,c:mean(i)});x.tc=lum(x.c)>.2?'#1c1d20':'#fff';$$('button',th).forEach(q=>q.setAttribute('aria-pressed',q===b));show()};
 const cov1=(src,name)=>{const b=el('button'),i=el('img');i.src=src;i.alt='';b.append(i);b.setAttribute('aria-label','Обложка: '+name);b.onclick=()=>{pic=true;put(src,b)};return b};
 if(old)D={...D,cv:[[x.src,'сейчас']]};D.cv.forEach(([s,t])=>{const b=cov1(s,t);$('img',b).onerror=()=>b.hidden=true;th.append(b)});{const l=el('label'),f=el('input');f.type='file';f.accept='image/*';f.setAttribute('aria-label','Своя обложка');l.innerHTML=svg('M9 4v10M4 9h10');l.append(f);f.onchange=()=>{if(!f.files[0])return;const s=URL.createObjectURL(f.files[0]),b=cov1(s,'своя');l.before(b);pic=true;put(s,b)};th.append(l)}
 const row=(key,name,val,opt,area,to=fm)=>{const w=el('div','w'),l=el('label','',name),f=el(area?'textarea':'input');if(area)f.rows=3;f.value=val||'';l.append(f);w.append(l);V[key]=f;w.style.setProperty('--n',k++);if(opt&&opt.length>1){const o=el('div','op3'),mark=()=>$$('button',o).forEach((b,j)=>b.setAttribute('aria-pressed',f.value===opt[j][0]));opt.forEach(([v,t])=>{const b=el('button','',area?t:v);if(!area&&key==='y')b.append(el('i','',t));b.onclick=()=>{f.value=v;mark()};o.append(b)});f.addEventListener('input',mark);mark();w.append(o)}to.append(w);return w};
 const seg=(name,items,val,set)=>{const s=el('div','seg');s.setAttribute('role','group');s.setAttribute('aria-label',name);s.style.setProperty('--n',k++);fm.append(s);requestAnimationFrame(()=>press(s,items,val,set));return s};
 row('t','Название',one(D.t),many(D.t)).classList.add('tt');row('a','Автор',one(D.a),many(D.a));
 row('y','Год',D.y[0]?.[0],D.y);const tw=el('div','tw');tw.style.setProperty('--n',k++);fm.append(tw);row('p','Страниц',one(D.p),many(D.p),0,tw);row('e','Издательство',one(D.e),many(D.e),0,tw);
 {const w=el('div','w'),l=el('label','','Жанр'),s=el('select');s.append(new Option('Выбрать',''),...gs.map(g=>new Option(g,g)));s.value=D.g;l.append(s);w.append(l);w.style.setProperty('--n',k++);fm.append(w);V.g=s}
 row('l','О чём',D.l[0]?.[0],D.l,1);let sta=old?.done?'Прочитано':'Не прочитано',mk=old?.r||0;const rt=()=>{const s=seg('Оценка',[['0','Без оценки'],['2','2'],['3','3'],['4','4'],['5','Любимая']],String(mk),v=>mk=+v);s.id='rt';row('v','Рецензия',x.v,0,1).id='rv';return s};
 seg('Формат',[['Бумажная','Бумажная'],['Аудио','Аудио'],['Электронная','Электронная']],D.f,v=>x.f=v);seg('Статус',[['Не прочитано','Не прочитано'],['Прочитано','Прочитано']],sta,v=>{sta=v;x.v=V.v?V.v.value:x.v;$('#rt')?.remove();$('#rv')?.remove();delete V.v;if(v==='Прочитано')rt().scrollIntoView({block:'center',behavior:still?'auto':'smooth'})});if(old?.done)rt();
 ok.onclick=async()=>{if(!V.t.value.trim()){V.t.focus();return}ok.disabled=true;const d=new Date,day=[d.getDate(),d.getMonth()+1].map(v=>String(v).padStart(2,'0')).join('.')+'.'+d.getFullYear(),done=sta==='Прочитано',g=V.g.value;
  Object.assign(x,{t:V.t.value.trim(),a:V.a.value.trim(),y:V.y.value.trim(),p:V.p.value.trim(),e:V.e.value.trim(),l:V.l.value.trim(),v:done?V.v.value.trim():'',g:!g?old?old.g:['Проза']:old?.g.includes(g)?old.g:[g],r:done?mk:0,s:!done?sta:x.f==='Аудио'?'Прослушано':sta,ad:old?.ad||day,rd:done?old?.rd||day:''});if(n)x.isbn=n;
  let img='';if(pic)img=x.src=await thumb(x);else if(!old.src)delete x.src;prep(x);if(old)Object.assign(old,x);else BK.push(x);const z=old||x;
  paper.splice(0,paper.length,...BK.filter(q=>q.f==='Бумажная'));built=false;$('#stat').replaceChildren();total();list();if(!$('#stat').hidden){built=true;stats()}cur=BK;open(z);
  const Q=news(),w=Q.find(q=>q.book.i===z.i);if(w){w.book=pure(z);if(img)w.img=img;delete w.sha}else Q.push({book:pure(z),img:img||undefined,fresh:!old});try{news(Q)}catch{return say('Память браузера заполнена, книга не сохранена')}send()};
 sv.append(ok);sc.append(top,th,fm);pan.replaceChildren(sc,bar(old?()=>open(old):scan),sv);show();(async()=>{for(const b of $$('button',th))try{await put($('img',b).src,b);return}catch{b.hidden=true}})()}
window.edit=x=>{adding=true;sel=null;pan.classList.add('ad');form({t:x.t,a:x.a,y:[[x.y,'']],p:x.p,e:x.e,g:x.g[0],f:x.f,l:[[x.l,'']],cv:[]},x.isbn,x)};
// обложка в том же размере, что и остальные: 480 px в высоту
const thumb=async x=>{const i=new Image;i.src=x.src;await i.decode();const c=el('canvas');c.height=Math.min(480,i.naturalHeight);c.width=Math.round(i.naturalWidth*c.height/i.naturalHeight);c.getContext('2d').drawImage(i,0,0,c.width,c.height);x.w=c.width;x.h=c.height;return c.toDataURL('image/webp',.86)};
// сохранение: одна ветка case/… со всеми ещё не доехавшими книгами, дальше .github/workflows/case.yml собирает, проверяет и вливает
const say=(t,act,fn)=>{let s=$('#sav');if(!s){s=el('div');s.id='sav';s.setAttribute('role','status');document.body.append(s)}clearTimeout(say.t);s.replaceChildren(el('span','',t));if(act){const b=el('button','',act);b.onclick=fn;s.append(b)}requestAnimationFrame(()=>s.classList.add('on'));return s},hush=ms=>say.t=setTimeout(()=>$('#sav')?.classList.remove('on'),ms);
const gh=()=>import('/js/edit/gh.js');let busy=false,again=false,look=0;
async function send(){if(busy){again=true;return}busy=true;again=false;clearTimeout(look);say('Сохраняю');
 try{const G=await gh();if(!G.token()){busy=false;return key(G)}
  const Q=news(),base=(await G.call('/git/ref/heads/main')).object.sha,names=new Set((await G.call('/contents/library/books?ref='+base)||[]).map(f=>f.name)),tree=[],file=(path,v)=>tree.push({path,mode:'100644',type:'blob',...v});
  for(const q of Q){if(q.fresh&&names.has(q.book.i+'.json')&&!twin(JSON.parse(await G.call(`/contents/library/books/${q.book.i}.json?ref=${base}`,{raw:true})),q.book)){const x=BK.find(z=>z.i===q.book.i);let i=next();while(names.has(i+'.json'))i++;q.book.i=x.i=i;q.book.n=x.n=String(i+1)}
   file(`library/books/${q.book.i}.json`,{content:JSON.stringify(q.book,null,1)+'\n'});
   if(q.img)file(`library/k/${q.book.i}.webp`,{sha:(await G.call('/git/blobs',{method:'POST',body:{content:q.img.split(',')[1],encoding:'base64'}})).sha})}
  const last=Q[Q.length-1].book,sha=await G.pushCase({base,tree,title:Q.length>1?'Библиотека: книг '+Q.length:'Библиотека: '+last.t,name:'book-'+last.i});
  // пока отправляли, могли добавить ещё: отметку получают только отправленные версии
  news(news().map(q=>{const p=Q.find(z=>z.fresh===q.fresh&&twin(z.book,q.book));if(!p)return q;const was={...q.book,i:p.book.i,n:p.book.n};return same(was,p.book)?{...q,book:p.book,sha}:{...q,book:was}}));
  say('Сохранено, на сайте появится через пару минут');hush(5000);busy=false;if(again)send();else look=setTimeout(watch,20000)}
 catch(e){busy=false;say('Не сохранилось. '+e.message,'Повторить',send)}}
async function watch(){const Q=news(),sha=Q.at(-1)?.sha;if(!sha)return;try{
  const live=await Promise.all(Q.map(q=>fetch(`books/${q.book.i}.json?${Date.now()}`,{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null))),left=Q.filter((q,n)=>!(live[n]&&same(live[n],q.book)));
  if(busy)return;news(left);if(!left.length){say(Q.length>1?'Книги на сайте':'Книга на сайте');return hush(4000)}
  const run=((await(await gh()).call(`/commits/${sha}/check-runs`))?.check_runs||[]).find(r=>r.name==='case');if(run?.status==='completed'&&run.conclusion!=='success')return say('Проверка сайта не прошла','Повторить',send)}catch{}
 look=setTimeout(watch,20000)}
function key(G,done=send){const s=say('Нужен ключ GitHub'),i=el('input'),b=el('button','','Сохранить'),a=el('a','','Создать');i.type='password';i.setAttribute('aria-label','Ключ GitHub');i.autocomplete='off';a.href=G.KEY_URL;a.target='_blank';a.rel='noopener';b.onclick=async()=>{try{await G.saveToken(i.value.trim());done()}catch(e){$('span',s).textContent=e.message}};s.append(i,b,a);if(matchMedia('(pointer:fine)').matches)i.focus();
 // телефон: клавиатура ложится поверх страницы, поднимаем плашку над ней
 const v=window.visualViewport,up=()=>s.style.bottom=i.isConnected&&innerHeight-v.height>120?innerHeight-v.offsetTop-v.height+12+'px':'';v?.addEventListener('resize',up);v?.addEventListener('scroll',up)}
if(!OWN)gh().then(G=>key(G,()=>location.reload()));
else{const Q=news();if(Q.length)Q.every(q=>q.sha)?watch():say('Есть несохранённые книги','Сохранить',send)}
if(OWN){$('#addb').onclick=scan;if(location.hash==='#add')scan()}
