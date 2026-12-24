// Добавление и правка книг, только у владельца: номер → варианты из источников → выбор → полка → GitHub
// поиск живёт на маке: scripts/books/mac.mjs; обложки тоже идут через него
const MAC='http://localhost:4317';
const lookup=async n=>{const w=wait(still?0:900);let D;try{const r=await(await fetch(MAC+'/find?isbn='+n,{signal:AbortSignal.timeout(2e4)})).json();if(r.ok)D={...r,l:r.l.map(([v,s])=>[tidy(v),s]),g:r.g[0]||'',f:'Бумажная',cv:await Promise.all(r.cv.map(async([u,t])=>{try{const c=await fetch(MAC+'/cover?u='+encodeURIComponent(u));return c.ok&&[URL.createObjectURL(await c.blob()),t]}catch{}})).then(v=>v.filter(Boolean))}}catch{D={off:true}}await w;return D};
// источник обрезает описание на полуслове: оставляем целые предложения
const tidy=v=>/[.!?…»]$/.test(v)?v:v.match(/^[\s\S]{60,}[.!?](?=\s)/)?.[0]||v.replace(/[\s,]+\S*$/,'')+'…';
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
 rule(i,RULES.isbn);i.placeholder='ISBN';i.setAttribute('aria-label','ISBN');i.autocomplete='off';m.setAttribute('role','status');s.append(el('h2','','Добавить книгу'),w,i,m,x);sc.append(s);pan.replaceChildren(sc,bar());
 const own=()=>{const b=el('button','lnk','Заполнить вручную');b.onclick=()=>form({t:'',a:'',y:[],p:'',e:'',g:'',f:'Бумажная',l:[],cv:[]});x.replaceChildren(b)};own();
 // полоски догоняют цифры по одной, даже когда номер пришёл весь сразу
 let sh=0,tm=0,pl='',t1=0;const dig=()=>i.value.replace(/\D/g,'').slice(0,13),full=()=>isb(i.value)&&dig().length===13;
 const step=()=>{tm=0;if(my!==turn)return;const d=pl||dig();if(sh<d.length){sh++;if(pl)i.value=pl.slice(0,sh);ean(v,d.slice(0,sh));tm=setTimeout(step,still?0:78);return}if(pl||full()){pl='';setTimeout(()=>my===turn&&go(),still?0:260)}};
 const draw=()=>{const d=dig();sh=Math.min(sh,d.length);ean(v,d.slice(0,sh));if(!tm)step()},play=n=>{clearTimeout(tm);tm=0;pl=n;sh=0;i.value='';ean(v,'');step()};ean(v,'');
 const go=async()=>{const n=isb(i.value);if(!n){m.textContent=dig().length<10?'В номере 10 или 13 цифр':'Номер с ошибкой, проверьте цифры';return}const z=BK.find(q=>q.isbn===n);if(z){const b=el('button','hv'),d=el('div');m.textContent='Уже на полке';d.append(el('b','',z.t),el('i','',z.a));b.append(img(z),d);b.onclick=()=>{cur=BK;open(z)};x.replaceChildren(b);return}
  m.textContent='';s.classList.add('go');const D=await lookup(n);if(my!==turn||!adding)return;s.classList.remove('go');if(D&&!D.off)form(D,n);else if(D){m.textContent='Поиск на маке не запущен';own()}else{m.textContent='По этому номеру ничего не нашлось';own()}};
 i.oninput=()=>{m.textContent='';if($('.hv',x))own();const d=dig(),t=performance.now();if(pl)return;if(d.length<2)t1=t;if(d.length>=13&&full()&&t-t1<600&&!still)return play(d);draw()};i.onkeydown=e=>{if(e.key==='Enter')go()};if(typeof num==='string'){play(num)}else setTimeout(()=>my===turn&&i.focus({preventScroll:true}),still?0:350)}
// сканер печатает номер быстрее человека: ловим его на любой странице
if(OWN){let buf='',t0=0;addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;const t=performance.now();if(t-t0>60)buf='';t0=t;if(/^\d$/.test(e.key)){buf+=e.key;if(buf.length===13&&isb(buf)){const n=buf;buf='';tip.classList.remove('on');scan(n)}}else if(e.key==='Enter'&&buf.length>5)e.preventDefault()},true)}
// цвет книги: не среднее (синий с жёлтым дают болотный), а главный цвет обложки. Краска важнее серого, если её хватает
const tone=i=>{const S=40,c=el('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,S,S);const d=g.getImageData(0,0,S,S).data,H=new Map;let col=0;
 for(let k=0;k<d.length;k+=4){const[r,q,b]=[d[k],d[k+1],d[k+2]],M=Math.max(r,q,b),m=Math.min(r,q,b),C=M-m,sat=C>38&&C/M>.22;let key;if(sat){col++;const h=(M===r?(q-b)/C+6:M===q?(b-r)/C+2:(r-q)/C+4)%6;key='h'+Math.round(h*3)%18}else key='g'+Math.round((M+m)/2/64);const o=H.get(key)||[0,0,0,0];o[0]++;o[1]+=r;o[2]+=q;o[3]+=b;H.set(key,o)}
 const use=[...H].filter(([k])=>(k[0]==='h')===(col/S/S>.3)).map(([k,o])=>{const n=+k.slice(1),near=k[0]==='h'?[(n+1)%18,(n+17)%18]:[];return[o[0]+near.reduce((s,q)=>s+(H.get('h'+q)?.[0]||0)*.6,0),o]}).sort((a,b)=>b[0]-a[0])[0][1];
 return'#'+use.slice(1).map(v=>Math.round(v/use[0]).toString(16).padStart(2,'0')).join('')};
// удаление: книга уходит с полки сразу, на сайт — через 8 секунд, пока её можно вернуть. Файлы остаются в истории репозитория
const again1=()=>{paper.splice(0,paper.length,...BK.filter(q=>q.f==='Бумажная'));built=false;$('#stat').replaceChildren();total();list();if(!$('#stat').hidden){built=true;stats()}};
let undoT=0;function drop1(x){const n=BK.indexOf(x);if(n<0)return;const Q=news(),was=Q.find(q=>q.book.i===x.i),rest=Q.filter(q=>q!==was),b=$(`#sp [aria-label="${CSS.escape(x.t)}"]`);BK.splice(n,1);if(b)b.hidden=true;
 // ещё не отправленную новую книгу удаляем только здесь: на сайте её нет
 const local=was?.fresh&&!was.sha;news(local?rest:[...rest,{book:pure(x),del:true,sent:!!was?.sha}]);shut();again1();clearTimeout(undoT);
 const back=()=>{clearTimeout(undoT);BK.splice(n,0,x);if(b)b.hidden=false;news(was?[...rest,was]:rest);again1();say('Книга на месте');hush(2500)};
 say('Удалено: '+(x.t.length>40?x.t.slice(0,38)+'…':x.t),'Вернуть',back);undoT=setTimeout(()=>local?hush(0):send(),8000)}
// обложка в том же виде, что и остальные: 480 px в высоту и сгиб у корешка. Сгиб уже нарисован — второй не добавляем
const FOLD=[[0,.09],[.012,0],[.022,0],[.032,.08],[.043,.18],[.055,.08],[.07,0]];
const folded=(g,w,h)=>{let n=0,k=0;const L=(x,y)=>{const d=g.getImageData(Math.round(x*w),y,3,1).data;return d[0]+d[1]+d[2]+d[4]+d[5]+d[6]};for(let y=Math.round(h*.1);y<h*.9;y+=8){const a=(L(.02,y)+L(.085,y))/2,b=Math.min(L(.036,y),L(.043,y),L(.05,y));if(a>60){k++;if(b<a*.93)n++}}return k>5&&n/k>.45};
const fit=async src=>{const i=new Image;i.src=src;await i.decode();const c=el('canvas'),h=c.height=Math.min(480,i.naturalHeight),w=c.width=Math.round(i.naturalWidth*h/i.naturalHeight),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(i,0,0,w,h);const col=tone(i);
 if(!folded(g,w,h)){const f=g.createLinearGradient(0,0,w,0);FOLD.forEach(([p,a])=>f.addColorStop(p,`rgba(0,0,0,${a})`));g.fillStyle=f;g.fillRect(0,0,w*.07,h);const l=g.createLinearGradient(0,0,w,0);l.addColorStop(.012,'rgba(255,255,255,0)');l.addColorStop(.02,'rgba(255,255,255,.16)');l.addColorStop(.03,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(0,0,w*.07,h)}
 return{src:c.toDataURL('image/webp',.86),w,h,c:col}};
function form(D,n,old){++turn;let pic=!old;const x=old?{...old,src:cov(old)}:{i:next(),n:String(Math.max(0,...BK.map(q=>+q.n||0))+1),w:320,h:500,c:'#cfc9bd',tc:'#1c1d20',f:D.f,src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="500"><rect width="320" height="500" fill="#cfc9bd"/></svg>')};
 const sc=el('div','sc'),top=el('div','top'),th=el('div','th'),fm=el('div','fm'),sv=el('div','sv'),ok=el('button','btn',old?'Сохранить':'Поставить на полку');let k=0;const V={};
 const show=()=>{vars(pan,x);const b=book(x,size(x,220,170));top.replaceChildren(b);if(!still)b.animate([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],{duration:420,easing:SP})};
 const put=async(src,b)=>{Object.assign(x,await fit(src));x.tc=lum(x.c)>.2?'#1c1d20':'#fff';$$('button',th).forEach(q=>q.setAttribute('aria-pressed',q===b));show()};
 const cov1=(src,name)=>{const b=el('button'),i=el('img');i.src=src;i.alt='';b.append(i);b.setAttribute('aria-label','Обложка: '+name);b.onclick=()=>{pic=true;put(src,b)};return b};
 if(old)D={...D,cv:[[x.src,'сейчас']]};D.cv.forEach(([s,t])=>{const b=cov1(s,t);$('img',b).onerror=()=>b.hidden=true;th.append(b)});{const l=el('label'),f=el('input');f.type='file';f.accept='image/*';f.setAttribute('aria-label','Своя обложка');l.innerHTML=svg('M9 4v10M4 9h10');l.append(f);f.onchange=()=>{if(!f.files[0])return;const s=URL.createObjectURL(f.files[0]),b=cov1(s,'своя');l.before(b);pic=true;put(s,b)};th.append(l)}
 const row=(key,name,val,opt,area,to=fm)=>{const w=el('div','w'),l=el('label','',name),f=el(area?'textarea':'input'),r=RULES[key==='ad'||key==='rd'?'d':key]||{max:120};if(area)f.rows=3;f.value=val||'';rule(f,f.value.length>r.max?{...r,max:f.value.length}:r);f.autocomplete='off';f.was=f.value;f.addEventListener('input',()=>wrong(f));f.addEventListener('blur',()=>f.isConnected&&check(key));l.append(f);w.append(l);V[key]=f;w.style.setProperty('--n',k++);if(opt&&opt.length>1){const o=el('div','op3'),mark=()=>$$('button',o).forEach((b,j)=>b.setAttribute('aria-pressed',f.value===opt[j][0]));opt.forEach(([v,t])=>{const b=el('button','',area?t:v);if(!area&&key==='y')b.append(el('i','',t));b.onclick=()=>{f.value=v;mark()};o.append(b)});f.addEventListener('input',mark);mark();w.append(o)}to.append(w);return w};
 // проверка поля; то, что пришло из старых данных и не менялось, не ругаем
 const check=key=>{const f=V[key];if(!f?.closest)return true;const v=f.value.trim(),t=v===f.was&&(v||key!=='t')?'':(RULES[key==='ad'||key==='rd'?'d':key]?.bad||(()=>''))(v);wrong(f,t);return!t};
 const seg=(name,items,val,set)=>{const s=el('div','seg');s.setAttribute('role','group');s.setAttribute('aria-label',name);s.style.setProperty('--n',k++);fm.append(s);requestAnimationFrame(()=>press(s,items,val,set));return s};
 row('t','Название',one(D.t),many(D.t)).classList.add('tt');row('a','Автор',one(D.a),many(D.a));
 const pair=()=>{const t=el('div','tw');t.style.setProperty('--n',k++);fm.append(t);return t},yw=D.y.find(v=>v[1]!=='издана'),yp=D.yi||D.y.find(v=>v[1]==='издана')?.[0];
 const y2=pair();row('y','Год написания',(yw||D.y[0])?.[0],0,0,y2);row('yi','Год издания',yp,0,0,y2);const tw=pair();row('p','Страниц',one(D.p),many(D.p),0,tw);row('e','Издательство',one(D.e),many(D.e),0,tw);
 {const w=el('div','w'),l=el('label','','Жанр'),b=el('button');b.setAttribute('aria-label','Жанр');w.append(l,b);w.style.setProperty('--n',k++);fm.append(w);V.g=drop(b,[['','Выбрать'],...gs.map(g=>[g,g,gc[g]])],D.g||'')}
 row('l','О чём',D.l[0]?.[0],D.l,1);const d0=new Date,today=[d0.getDate(),d0.getMonth()+1].map(v=>String(v).padStart(2,'0')).join('.')+'.'+d0.getFullYear();let sta=old?.done?'Прочитано':'Не прочитано',mk=old?.r||0;const rt=()=>{const s=seg('Оценка',[['0','Без оценки'],['2','2'],['3','3'],['4','4'],['5','Любимая']],String(mk),v=>mk=+v);s.id='rt';row('rd','Прочитана',x.rd||today,0,0).id='rw';row('v','Рецензия',x.v,0,1).id='rv';more();return s};
 // остальное о книге свёрнуто: нужно не каждый раз
 let mo=null;const more=()=>{if(mo)fm.append(...mo)};
 const aud=v=>{const f=V.p,l=f.parentNode,a=v==='Аудио';l.firstChild.data=a?'Длительность':'Страниц';const n=f.cloneNode();n.was=f.was;n.removeAttribute('inputmode');rule(n,a?RULES.pa:RULES.p);n.addEventListener('input',()=>wrong(n));f.replaceWith(n);V.p=n;if(a!==/\D/.test(n.value)&&n.value!==n.was)n.value=''};
 seg('Формат',[['Бумажная','Бумажная'],['Аудио','Аудио'],['Электронная','Электронная']],D.f,v=>{x.f=v;aud(v)});if(D.f==='Аудио')aud(D.f);seg('Статус',[['Не прочитано','Не прочитано'],['Прочитано','Прочитано']],sta,v=>{sta=v;x.v=V.v?V.v.value:x.v;for(const q of['rt','rv','rw'])$('#'+q)?.remove();delete V.v;delete V.rd;if(v==='Прочитано')rt().scrollIntoView({block:'center',behavior:still?'auto':'smooth'})});if(old?.done)rt();
 {const b=el('button','lnk','Серия, переводчик, метки');b.style.setProperty('--n',k++);b.onclick=()=>{const n=fm.children.length;b.remove();const t1=pair();row('sr','Серия',D.sr,0,0,t1);row('tr','Переводчик',D.tr,0,0,t1);row('mt','Метки',(D.mt||[]).join(', '));
   for(const[key,name,o]of[['bi','Переплёт',['Мягкий','Твёрдый']],['ln','Язык',['Русский','Английский']],['ag','Возраст',['0+','6+','12+','16+','18+']]]){const w=el('div','w'),q=el('button');q.setAttribute('aria-label',name);w.append(el('label','',name),q);fm.append(w);V[key]=drop(q,[['','Не указано'],...o.map(v=>[v,v])],D[key]||'')}
   if(old)row('ad','Добавлена',old.ad);mo=[...fm.children].slice(n-1);const de=$('.de',fm);if(de){fm.append(de);mo.push(de)}V.t.isConnected&&$('input',t1).focus({preventScroll:true})};fm.append(b);mo=[b];
  if(old){const de=el('button','de','Удалить книгу');de.onclick=()=>drop1(old);fm.append(de);mo.push(de)}}
 ok.onclick=async()=>{const er=Object.keys(V).filter(q=>!check(q))[0];if(er){V[er].focus();V[er].scrollIntoView({block:'center',behavior:still?'auto':'smooth'});return}ok.disabled=true;const day=today,done=sta==='Прочитано',g=V.g.value;
  Object.assign(x,{t:V.t.value.trim(),a:V.a.value.trim(),y:V.y.value.trim(),p:V.p.value.trim(),e:V.e.value.trim(),l:V.l.value.trim(),v:done?V.v.value.trim():'',g:!g?old?old.g:['Проза']:old?.g.includes(g)?old.g:[g],r:done?mk:0,s:!done?sta:x.f==='Аудио'?'Прослушано':sta,ad:V.ad?.value||old?.ad||day,rd:done?V.rd?.value||old?.rd||day:'',yi:V.yi.value.trim()});
  for(const q of['sr','tr','bi','ln','ag'])if(V[q])x[q]=V[q].value.trim();if(V.mt)x.mt=V.mt.value.split(',').map(v=>v.trim()).filter(Boolean);for(const q of['yi','sr','tr','bi','ln','ag','mt'])if(!x[q]?.length)delete x[q];
  if(old)for(const q of Object.keys(old))if(!(q in x))delete old[q];if(n)x.isbn=n;
  let img='';if(pic)img=x.src;else if(!old.src)delete x.src;prep(x);if(old)Object.assign(old,x);else BK.push(x);const z=old||x;
  paper.splice(0,paper.length,...BK.filter(q=>q.f==='Бумажная'));built=false;$('#stat').replaceChildren();total();list();if(!$('#stat').hidden){built=true;stats()}cur=BK;open(z);
  const Q=news(),w=Q.find(q=>q.book.i===z.i);if(w){w.book=pure(z);if(img)w.img=img;delete w.sha}else Q.push({book:pure(z),img:img||undefined,fresh:!old});try{news(Q)}catch{return say('Память браузера заполнена, книга не сохранена')}send()};
 sv.append(ok);sc.append(top,th,fm);pan.replaceChildren(sc,bar(old?()=>open(old):scan),sv);show();(async()=>{for(const b of $$('button',th))try{await put($('img',b).src,b);return}catch{b.hidden=true}})()}
window.edit=x=>{adding=true;sel=null;pan.classList.add('ad');form({t:x.t,a:x.a,y:[[x.y,'']],yi:x.yi,sr:x.sr,tr:x.tr,mt:x.mt,bi:x.bi,ln:x.ln,ag:x.ag,p:x.p,e:x.e,g:x.g[0],f:x.f,l:[[x.l,'']],cv:[]},x.isbn,x)};
// сохранение: одна ветка case/… со всеми ещё не доехавшими книгами, дальше .github/workflows/case.yml собирает, проверяет и вливает
const say=(t,act,fn)=>{let s=$('#sav');if(!s){s=el('div');s.id='sav';s.setAttribute('role','status');document.body.append(s)}clearTimeout(say.t);s.replaceChildren(el('span','',t));if(act){const b=el('button','',act);b.onclick=fn;s.append(b)}requestAnimationFrame(()=>s.classList.add('on'));return s},hush=ms=>say.t=setTimeout(()=>$('#sav')?.classList.remove('on'),ms);
const gh=()=>import('/js/edit/gh.js');let busy=false,again=false,look=0;
async function send(){if(busy){again=true;return}busy=true;again=false;clearTimeout(look);say('Сохраняю');
 try{const G=await gh();if(!G.token()){busy=false;return key(G)}
  let late=false;const Q=news(),base=(await G.call('/git/ref/heads/main')).object.sha,names=new Set((await G.call('/contents/library/books?ref='+base)||[]).map(f=>f.name)),tree=[],gone1=new Set,file=(path,v)=>tree.push({path,mode:'100644',type:'blob',...v});
  for(const q of Q){if(q.del){if(names.has(q.book.i+'.json')&&twin(JSON.parse(await G.call(`/contents/library/books/${q.book.i}.json?ref=${base}`,{raw:true})),q.book))for(const f of[`books/${q.book.i}.json`,`k/${q.book.i}.webp`])tree.push({path:'library/'+f,mode:'100644',type:'blob',sha:null});else if(q.sent)late=true;else gone1.add(q.book.i);continue}
   if(q.fresh&&names.has(q.book.i+'.json')&&!twin(JSON.parse(await G.call(`/contents/library/books/${q.book.i}.json?ref=${base}`,{raw:true})),q.book)){const x=BK.find(z=>z.i===q.book.i);let i=next();while(names.has(i+'.json'))i++;q.book.i=x.i=i;q.book.n=x.n=String(i+1)}
   file(`library/books/${q.book.i}.json`,{content:JSON.stringify(q.book,null,1)+'\n'});
   if(q.img)file(`library/k/${q.book.i}.webp`,{sha:(await G.call('/git/blobs',{method:'POST',body:{content:q.img.split(',')[1],encoding:'base64'}})).sha})}
  if(gone1.size)news(news().filter(q=>!(q.del&&gone1.has(q.book.i))));
  // книгу добавили и сразу удалили: она ещё едет на сайт, удалим, когда доедет
  if(!tree.length){busy=false;if(late){say('Книга ещё едет на сайт, удалю следом');hush(5000);look=setTimeout(send,30000)}else hush(0);return}
  const last=Q[Q.length-1],sha=await G.pushCase({base,tree,title:Q.length>1?'Библиотека: книг '+Q.length:(last.del?'Библиотека: удалена ':'Библиотека: ')+last.book.t,name:'book-'+last.book.i});
  // пока отправляли, могли добавить ещё: отметку получают только отправленные версии
  news(news().map(q=>{const p=Q.find(z=>z.fresh===q.fresh&&z.del===q.del&&twin(z.book,q.book));if(!p||p.del&&late)return q;if(p.del)return{...q,sha};const was={...q.book,i:p.book.i,n:p.book.n};return same(was,p.book)?{...q,book:p.book,sha}:{...q,book:was}}));
  say(last.del&&Q.length<2?'Удалено, с сайта исчезнет через пару минут':'Сохранено, на сайте появится через пару минут');hush(5000);busy=false;if(again)send();else look=setTimeout(late?send:watch,late?30000:20000)}
 catch(e){busy=false;say('Не сохранилось. '+e.message,'Повторить',send)}}
async function watch(){const Q=news(),sha=Q.at(-1)?.sha;if(!sha)return;try{
  const live=await Promise.all(Q.map(q=>fetch(`books/${q.book.i}.json?${Date.now()}`,{cache:'no-store'}).then(r=>r.ok?r.json():r.status===404?404:null).catch(()=>null))),left=Q.filter((q,n)=>q.del?live[n]!==404:!(live[n]&&live[n]!==404&&same(live[n],q.book)));
  if(busy)return;news(left);if(!left.length){say(Q.every(q=>q.del)?'Удалено с сайта':Q.length>1?'Книги на сайте':'Книга на сайте');return hush(4000)}
  const run=((await(await gh()).call(`/commits/${sha}/check-runs`))?.check_runs||[]).find(r=>r.name==='case');if(run?.status==='completed'&&run.conclusion!=='success')return say('Проверка сайта не прошла','Повторить',send)}catch{}
 look=setTimeout(watch,20000)}
function key(G,done=send){const s=say('Нужен ключ GitHub'),i=el('input'),b=el('button','','Сохранить'),a=el('a','','Создать');i.type='password';i.setAttribute('aria-label','Ключ GitHub');i.autocomplete='off';a.href=G.KEY_URL;a.target='_blank';a.rel='noopener';b.onclick=async()=>{try{await G.saveToken(i.value.trim());done()}catch(e){$('span',s).textContent=e.message}};s.append(i,b,a);if(matchMedia('(pointer:fine)').matches)i.focus();
 // телефон: клавиатура ложится поверх страницы, поднимаем плашку над ней
 const v=window.visualViewport,up=()=>s.style.bottom=i.isConnected&&innerHeight-v.height>120?innerHeight-v.offsetTop-v.height+12+'px':'';v?.addEventListener('resize',up);v?.addEventListener('scroll',up)}
if(!OWN)gh().then(G=>key(G,()=>location.reload()));
else{const Q=news();if(Q.length)Q.every(q=>q.sha)?watch():say('Есть несохранённые книги','Сохранить',send)}
if(OWN){$('#addb').onclick=scan;if(location.hash==='#add')scan()}
