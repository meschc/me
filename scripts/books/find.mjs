// Поиск книги по ISBN: спрашивает источники разом и собирает варианты для формы.
// Чистый fetch без зависимостей: работает в Node, Deno, Cloudflare Workers.
const get=async(u,ms=9000)=>{const r=await fetch(u,{signal:AbortSignal.timeout(ms)});if(!r.ok)throw Error(new URL(u).host+' '+r.status);return r};
const text=async u=>(await get(u)).text();
const twice=async f=>{try{return await f()}catch{await new Promise(r=>setTimeout(r,500));return f()}};
const ENT={amp:'&',quot:'"',lt:'<',gt:'>',nbsp:' ',laquo:'«',raquo:'»',mdash:'—',ndash:'–',hellip:'…',apos:"'"};
const un=s=>s.replace(/&#x([\da-f]+);/gi,(_,h)=>String.fromCodePoint(parseInt(h,16))).replace(/&#(\d+);/g,(_,d)=>String.fromCodePoint(+d)).replace(/&([a-z]+);/g,(m,n)=>ENT[n]??m);
export const clean=s=>un(un(String(s??'').replace(/<br\s*\/?>|<\/p>/gi,' ').replace(/<!--.*?-->/gs,'').replace(/<[^>]+>/g,''))).replace(/\[\/?[a-z]+(=[^\]]*)?\]/gi,'').replace(/\s+/g,' ').trim();
// кавычки-лапки → ёлочки, длинное тире → короткое (правило текстов на сайте)
export const typo=s=>clean(s).replace(/(^|[\s(«])"/g,'$1«').replace(/"/g,'»').replace(/\s[—–]\s/g,' - ').replace(/^[—–]\s/,'- ');
export function isbn13(s){s=String(s||'').toUpperCase().replace(/[^0-9X]/g,'');if(s.length===10){let q=0;[...s].forEach((c,i)=>q+=(c==='X'?10:+c)*(10-i));if(q%11)return'';s='978'+s.slice(0,9);let k=0;[...s].forEach((c,i)=>k+=c*(i%2?3:1));return s+(10-k%10)%10}
 if(!/^97[89]\d{10}$/.test(s))return'';let k=0;[...s].forEach((c,i)=>k+=c*(i%2?3:1));return k%10?'':s}
const same=(raw,n)=>String(raw||'').split(/[,;]/).some(v=>isbn13(v)===n);
const year=s=>(String(s||'').match(/\b(1[5-9]|20)\d\d\b/)||[''])[0];

async function chitai(n){const H='https://www.chitai-gorod.ru',s=await text(H+'/search?phrase='+n),links=[...new Set([...s.matchAll(/href="(\/product\/[^"?#]+)/g)].map(m=>m[1]))].filter(l=>!/komplekt|naruc/.test(l)).slice(0,2);
 for(const l of links){const p=await text(H+l),m=clean(p.match(/property="og:title" content="([^"]*)"/)?.[1]).match(/^(.*?)(?: \(([^()]*)\))? 📖.*\(([\dXx-]+)\)$/u);if(!m||!same(m[3],n))continue;
  const f={};for(const[,a,b]of p.matchAll(/product-short-properties__label">([\s\S]*?)<\/span>([\s\S]*?)<\/li>/g))f[clean(a)]=clean(b);
  for(const[,a,b]of p.matchAll(/product-specs-item__title">([\s\S]*?)<\/span>([\s\S]*?)<\/li>/g))f[clean(a)]??=clean(b);
  const d=p.match(/product-description-short__text">([\s\S]*?)<\/div>/)?.[1];
  const k=Object.keys(f),v=r=>f[k.find(x=>r.test(x))]||'';return{link:H+l,t:m[1].replace(/\s*: (роман|повесть|поэма|сборник)$/,''),a:m[2],pub:year(v(/^Год/)),p:v(/стр/i).match(/\d+/)?.[0],e:v(/^Издательство/),l:d,g:[...p.matchAll(/href="\/catalog\/books\/[^"]*"[^>]*>([\s\S]*?)<\/a>/g)].slice(0,6).map(x=>clean(x[1])),cover:p.match(/property="og:image" content="([^"]*)"/)?.[1]}}}

async function labirint(n){const s=await text('https://www.labirint.ru/search/'+n+'/'),m=s.match(/data-product-id="(\d+)"/);if(!m)return;const u='https://www.labirint.ru/books/'+m[1]+'/',p=await text(u);
 const f=k=>{const i=p.search(new RegExp(`_name_[^>]*>${k}</div>`));return i<0?'':clean(p.slice(p.indexOf('</div>',i),p.indexOf('</div></div>',i)))};
 if(!same(f('ISBN'),n))return;const ds=p.match(/name="description" content="([^"]*)"/)?.[1]||'',h=p.match(/<h1[^>]*itemprop="name"[^>]*>([\s\S]*?)<\/h1>/)?.[1]||'',pb=f('Издательство');
 return{link:u,t:h.replace(/<!--\[-->[\s\S]*/,''),a:clean(ds).match(/Автор: (.+?)\. (?:Аннотация|📚|🔝)/u)?.[1],pub:year(pb),e:pb.replace(/\s*,\s*\d{4}.*/,''),p:f('Страниц').match(/\d+/)?.[0],l:p.match(/<div class="_text_[^"]*"><div>([\s\S]*?)<\/div>/)?.[1],g:[f('Жанр')].filter(Boolean),cover:`https://static10.labirint.ru/books/${m[1]}/cover.jpg`}}

async function fantlab(n){const s=await twice(async()=>(await get('https://api.fantlab.ru/search-editions?q='+n,5000)).json()),h=s.matches?.find(x=>same(x.isbn,n));if(!h)return;
 const o={link:'https://fantlab.ru/edition'+h.edition_id,t:h.name,a:h.autors,pub:year(h.year),e:h.publisher};
 try{const d=await twice(async()=>(await get(`https://api.fantlab.ru/edition/${h.edition_id}/extended`,5000)).json());Object.assign(o,{p:d.pages,cover:d.image?`https://fantlab.ru/images/editions/orig/${h.edition_id}`:'',e:d.creators?.publishers?.map(x=>x.name).join(', ')||o.e});
  const w=[...String((d.content||[]).join(' ')).matchAll(/href="\/work(\d+)"/g)];o.g=[(d.content||[]).join(' ').match(/\((роман|повесть|рассказ|поэма|сборник)/)?.[1]].filter(Boolean);
  if(w.length===1)try{const k=await twice(async()=>(await get('https://api.fantlab.ru/work/'+w[0][1],5000)).json());o.wrote=year(k.work_year);o.l=/^Внецикловый|^\S+ (роман|рассказ) цикла/.test(clean(k.work_description))?'':k.work_description}catch{}}catch{}return o}

async function openlibrary(n){const k='ISBN:'+n,b=(await(await get(`https://openlibrary.org/api/books?bibkeys=${k}&format=json&jscmd=data`)).json())[k];if(!b)return;
 return{link:b.url,t:b.title,a:(b.authors||[]).map(x=>x.name).join(', '),pub:year(b.publish_date),p:b.number_of_pages,e:(b.publishers||[]).map(x=>x.name).join(', '),g:(b.subjects||[]).slice(0,5).map(x=>x.name),cover:b.cover?.large}}

// чужие жанры → жанры полок Кирилла
const G=[['Антиутопия',/антиутоп|dystop/],['Поэма',/поэма/],['Поэзия',/поэзи|стих|лирик|poetry/],['Ужасы',/ужас|мистик|horror/],['Фантастика',/фантаст|фэнтези|science fiction/],['Типографика',/типограф|шрифт|typogr/],['Дизайн',/дизайн|design/],['Коммуникация',/риторик|общени|коммуникац|копирайт|текст/],['Психология',/психолог|самосоверш|саморазвит/],['Философия',/философ/],['Бизнес',/бизнес|менеджмент|маркетинг|предприним/],['Экономика',/эконом|финанс/],['Политика',/полити|право/],['Биография',/биограф|мемуар/],['Электротехника',/электр|радио/],['Авто',/автомоб|вождени/],['Научпоп',/научн|наук|физик|астроном/],['Сборник',/сборник|рассказ|сказк|миф/],['Роман',/роман|зарубежная классика|русская классика|novel/],['Проза',/современная проза|\bfiction/]];
const SRC=[['Читай-город',chitai],['Лабиринт',labirint],['FantLab',fantlab],['Open Library',openlibrary]];
export async function find(raw){const n=isbn13(raw);if(!n)return{ok:false,error:'isbn'};
 const R=await Promise.allSettled(SRC.map(([,f])=>f(n))),hit=[],failed=[];R.forEach((r,i)=>r.status==='rejected'?failed.push(SRC[i][0]):r.value?.t&&hit.push([SRC[i][0],r.value]));
 const ru=hit.filter(h=>h[0]!=='Open Library'),H=ru.length?ru:hit;if(!H.length)return{ok:false,isbn:n,failed};
 const key=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,''),opt=(k,f=typo)=>{const o=[];for(const[s,x]of H){const v=f(x[k]);if(v&&!o.some(q=>key(q[0])===key(v)))o.push([v,s])}return o};
 const y=[],wr=H.map(h=>h[1].wrote).find(Boolean),pb=[...H].sort((a,b)=>(a[0]==='Читай-город')-(b[0]==='Читай-город')).map(h=>[year(h[1].pub)]).filter(v=>v[0]);if(wr)y.push([wr,'написана']);if(pb[0]&&pb[0][0]!==wr)y.push([pb[0][0],'издана']);
 const g=H.flatMap(h=>h[1].g||[]).join(' ').toLowerCase();
 return{ok:true,isbn:n,failed,t:opt('t'),a:opt('a'),y,p:opt('p'),e:opt('e',s=>typo(s).replace(/,.*/,'')),l:opt('l').filter(v=>v[0].length>30),g:G.filter(v=>v[1].test(g)).map(v=>v[0]).slice(0,3),cv:H.filter(h=>h[1].cover).map(h=>[h[1].cover,h[0]]),links:H.map(h=>[h[1].link,h[0]])}}
