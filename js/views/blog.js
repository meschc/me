// blog.js — блог из Телеграм-канала: список постов и страница поста. Данные: blog/posts.json (scripts/tg_import.py)
import { icon } from '../icons.js';
import { t, plural, locale } from '../i18n.js';
import { thumb } from '../data.js';
import { worksOf, linked, inside } from '../links.js';
import { $, $$, reduce, ms } from '../core/env.js';
import { seg, segMount } from '../ui/seg.js';
import { revealNew } from '../fx/reveal.js';
import { go } from './parts.js';
import { listRow } from './home.js';

let posts = null;
const plain = (h) => h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : [])).catch(() => []);
// На сайт не попадают: id из blog/hidden.json, репосты из чужих каналов, посты с тегом #личное и однострочные (без переноса и короче 120 знаков), если в них нет ссылки на работу
const short = (p) => !p.html.includes('<br>') && plain(p.html).length < 120 && !linked(p).length;
const shown = (hidden) => (p) => !hidden.includes(p.id) && !p.fwd && !p.html.includes('#личное') && !short(p);
// заголовок поста — первая строка; длинная режется по концу предложения, тире или двоеточию, без «…» посреди слова,
// а остаток строки уходит в описание. Всё считается само из текста поста в канале, руками ничего не пишется.
const head = (p) => {
  const line = plain(p.html.split(/<br>/)[0]).replace(/\s+/g, ' ').trim();
  if (line.length <= 80) return { title: line, rest: '' };
  const m = line.slice(0, 96).match(/^(.{24,}?[.!?…])\s/) || line.slice(0, 90).match(/^(.{24,}?)\s[—–-]\s/) || line.slice(0, 90).match(/^(.{24,}?):\s/) || line.slice(0, 84).match(/^(.{24,}),\s/);
  if (m) return { title: m[1].replace(/\.$/, ''), rest: line.slice(m[0].length) };
  const cut = line.slice(0, 80).replace(/\s+\S*$/, '');
  return { title: `${cut}…`, rest: line.slice(cut.length).trim() };
};
// named — первая строка настоящий заголовок: до 80 знаков, без ссылки, и под ней есть текст.
// Иначе у поста заголовка нет: он показывается просто текстом, а title нужен только вкладке, поиску, превью и соседним постам.
const named = (p) => { const [first, ...rest] = p.html.split(/<br>/); return plain(first).trim().length <= 80 && !/href="http/.test(first) && !!plain(rest.join(' ')).trim(); };
const fix = (p) => { if (!p.html) return p; const h = head(p); return { ...p, title: h.title, named: named(p) }; };
const load = async () => (posts ??= await Promise.all([json('blog/posts.json'), json('blog/hidden.json')])
  .then(([all, hidden]) => all.filter(shown(hidden)).map(fix)));
const date = (p) => (p.date ? new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(p.date)).replace(' г.', '') : '');
// картинка поста: своя, а если её нет — обложка работы, про которую пост
const cover = (p) => p.media[0]?.src || (worksOf(p)[0]?.img && thumb(worksOf(p)[0].img));
const PAGE = 30;

// первая строка поста служит заголовком; в тексте её повторять не нужно
const body = (p) => (p.named ? p.html.split(/<br>/).slice(1).join('<br>').replace(/^(<br>)+/, '') : p.html);
// пост без заголовка: первый абзац остаётся в тексте и выглядит как текст, но для поиска и диктора он h1
const say = (p) => { const [first, ...rest] = p.html.split(/<br>/); return `<h1>${first}</h1>${rest.map((x) => `<br>${x}`).join('')}`; };

const row = (p, out) => `
  <a class="post-row" href="${out ? p.link : `/blog/${p.id}/`}"${out ? ' target="_blank" rel="noopener"' : ''}>
    <span class="post-meta">${date(p)}${p.reactions ? `<span class="post-likes">${icon('heart')} ${p.reactions}</span>` : ''}</span>
    <span class="post-text">${p.html && !p.named ? `<span class="post-say">${plain(p.html).slice(0, 240)}</span>` : `<b>${p.title || t('ui.untitled')}</b><span>${plain(body(p)).slice(0, 160)}</span>`}</span>
    ${cover(p) ? `<img class="post-thumb" src="${cover(p)}" alt="" loading="lazy">` : '<span></span>'}
  </a>`;

// сортировка постов: новые, старые, по реакциям.
// «Статьи» — отдельный блок над постами, из двух источников, по дате:
// 1) посты канала с тегом #статья (ведут на свою страницу /blog/id/ и в «Постах» не повторяются);
// 2) тексты на других площадках, blog/articles.json: title, date ГГГГ-ММ-ДД, source, url, views, likes, comments.
const SORTS = ['new', 'old', 'top'];
const ART_TAG = '#статья';
const ART_PAGE = 3;
const isArt = (p) => p.html.includes(ART_TAG);
let external = null;
const arts = async () => {
  external ??= await json('blog/articles.json');
  const own = (await load()).filter(isArt).map((p) => ({ title: p.title || t('ui.untitled'), date: p.date, source: t('socials.Телеканал'), url: `/blog/${p.id}/`, likes: p.reactions }));
  return [...own, ...external].sort((a, b) => new Date(b.date) - new Date(a.date));
};
const num = (n) => new Intl.NumberFormat(locale(), { notation: n >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
const stats = (a) => [a.views ? `<span>${icon('eye')} ${num(a.views)}</span>` : '', a.likes ? `<span>${icon('heart')} ${num(a.likes)}</span>` : '', a.comments ? `<span>${icon('message-circle')} ${num(a.comments)}</span>` : ''].join('');
// своя статья — стрелка вправо (переход внутри сайта), чужая площадка — стрелка наружу
const article = (a) => { const out = /^https?:/.test(a.url); return `
  <a class="post-row art-row" href="${a.url}"${out ? ' target="_blank" rel="noopener"' : ''}>
    <span class="post-meta">${date(a)}<span class="art-src">${a.source}</span></span>
    <span class="post-text"><b>${a.title}</b>${stats(a) ? `<span class="art-stats">${stats(a)}</span>` : ''}</span>
    <span class="art-go">${icon(out ? 'arrow-up-right' : 'arrow-right')}</span>
  </a>`; };
const sorted = (all, by) => by === 'old' ? [...all].reverse() : by === 'top' ? [...all].sort((a, b) => (b.reactions || 0) - (a.reactions || 0)) : all;
const items = async (by, n) => { const all = sorted((await load()).filter((p) => !isArt(p)), by); return { html: all.slice(0, n).map((p) => row(p)).join(''), more: all.length > n }; };
const moreBtn = (more, attr) => `<div class="more bf"><button class="btn sm ghost" ${attr}${more ? '' : ' hidden'}>${t('ui.showMore')}</button></div>`;

async function list(n = PAGE, by = 'new') {
  if (!SORTS.includes(by)) by = 'new';
  const [{ html, more }, all] = await Promise.all([items(by, n), arts()]);
  return `
<article class="single blog" data-stagger>
  <h1 class="bf">${t('ui.blog')}</h1>
  <p class="sub bf">${t('ui.blogSub')}</p>
  ${all.length ? `<section class="blog-part">
    <div class="sh bf"><h2>${t('ui.sorts.articles')}</h2></div>
    <div class="post-list bf" data-arts>${all.map((a, i) => article(a).replace('<a ', i < ART_PAGE ? '<a ' : '<a hidden ')).join('')}</div>
    ${moreBtn(all.length > ART_PAGE, 'data-more-arts')}
  </section>` : ''}
  <section class="blog-part">
    <div class="sh bf"><h2>${t('ui.posts')}</h2></div>
    ${seg(SORTS.map((k) => ({ id: k, title: t(`ui.sorts.${k}`) })), { label: t('ui.sort'), active: by })}
    <div class="post-list bf" data-by="${by}" data-n="${n}">${html}</div>
    ${moreBtn(more, 'data-more')}
  </section>
</article>`;
}

// сортировка и «Показать ещё» меняют только список, страница не перезагружается
export function mountList(root) {
  // статьи уже на странице, «Показать ещё» открывает следующие ART_PAGE штук
  const arts = $('[data-more-arts]', root);
  arts?.addEventListener('click', () => {
    const rest = $$('[data-arts] > [hidden]', root), next = rest.slice(0, ART_PAGE);
    next.forEach((r) => { r.hidden = false; });
    revealNew(next);
    arts.hidden = rest.length <= ART_PAGE;
  });
  const box = $('.post-list[data-by]', root);
  if (!box) return;
  let by = box.dataset.by, n = +box.dataset.n;
  const btn = $('[data-more]', root);
  const fill = async () => {
    const { html, more } = await items(by, n);
    const was = box.children.length;
    box.innerHTML = html; btn.hidden = !more;
    return was;
  };
  segMount($('.seg', root.querySelector('.blog')), (k) => {
    by = k; n = PAGE;
    history.replaceState(history.state, '', `/blog/?by=${k}`);
    if (reduce) return fill().then(() => $$('.post-row', box).forEach((r) => r.classList.add('bf', 'in')));
    box.classList.add('swapping');
    setTimeout(() => fill().then(() => { box.classList.remove('swapping'); revealNew($$('.post-row', box).slice(0, 12)); $$('.post-row', box).slice(12).forEach((r) => r.classList.add('bf', 'in')); }), ms('--t-fast'));
  });
  btn?.addEventListener('click', async () => {
    n += PAGE; const was = await fill();
    $$('.post-row', box).slice(0, was).forEach((r) => r.classList.add('bf', 'in'));
    revealNew($$('.post-row', box).slice(was));
  });
}

// медиа поста — лента-слайдер с прокруткой вбок; по клику фото открывается крупно
// видео в Телеграме: кадр с кнопкой «play», по клику пост открывается в новой вкладке
// несколько кадров: стрелки по краям ленты листают её (js/fx/strip.js), в увеличении — стрелки и клавиши
const media = (p) => !p.media.length ? '' : `
  <div class="strip${p.media.length === 1 ? '' : ' many'}"><div class="post-media${p.media.length === 1 ? ' one' : ''}">${p.media.map((m) => m.type === 'video'
    ? `<a class="post-video" href="${p.link}" target="_blank" rel="noopener" aria-label="${t('ui.videoTg')}"><img src="${m.src}" alt="" loading="lazy"><span class="play">${icon('play')}</span></a>`
    : `<span data-zoom><img src="${m.src}" alt="" loading="lazy"></span>`).join('')}</div>${p.media.length > 1
    ? `<button class="icon-btn raised strip-b prev" data-strip="-1" aria-label="${t('ui.prev')}">${icon('arrow-left')}</button><button class="icon-btn raised strip-b next" data-strip="1" aria-label="${t('ui.next')}">${icon('arrow-right')}</button>` : ''}</div>`;

async function post(id) {
  const all = await load();
  const i = all.findIndex((p) => p.id === +id);
  if (i < 0) return null;
  const p = all[i], newer = all[i - 1], older = all[i + 1], about = worksOf(p);
  return `
<article class="single post" data-stagger>
  ${go('/blog/', t('ui.blog'), { dir: 'left', cls: 'back bf' })}
  <p class="post-meta bf">${date(p)}</p>
  ${p.named ? `<h1 class="bf">${p.title}</h1>` : ''}
  ${media(p)}
  <div class="post-body bf">${inside(p.named ? body(p) : say(p))}</div>
  ${about.length ? `<div class="post-works"><p class="bf">${t('ui.postAbout')}</p>${about.map((w) => listRow(w)).join('')}</div>` : ''}
  <p class="post-foot bf"><a class="ln" href="${p.link}" target="_blank" rel="noopener">${t('ui.discuss')}</a>${p.reactions ? `<span class="post-likes">${icon('heart')} ${p.reactions} ${plural(p.reactions, 'ui.reactions')}</span>` : ''}</p>
  <nav class="post-nav bf">
    ${older ? `<a href="/blog/${older.id}/">${icon('arrow-left')}<span>${older.title || date(older)}</span></a>` : '<span></span>'}
    ${newer ? `<a href="/blog/${newer.id}/"><span>${newer.title || date(newer)}</span>${icon('arrow-right')}</a>` : ''}
  </nav>
</article>`;
}


// для сборки страниц (scripts/build.mjs): видимые посты и короткое описание поста
export const visible = () => load();
export const summary = (p) => plain(body(p)).replace(/\s+/g, ' ').trim();

// свежие посты для главной
export const latest = async (n = 3) => (await load()).slice(0, n).map((p) => row(p)).join('');

// обложка для разметки и превью ссылки: полный кадр, не миниатюра
export const picture = (p) => p.media[0]?.src || worksOf(p)[0]?.img;

// посты про работу, новые сверху; посты без страницы на сайте ведут в Телеграм
let raw = null;
export const mentions = async (id) => {
  const [all, seen] = await Promise.all([raw ??= json('blog/posts.json'), load()]);
  const on = (p) => seen.some((x) => x.id === p.id);
  return all.filter((p) => worksOf(p).some((w) => w.id === id && (on(p) || w.blog?.includes(p.id)))).map(fix)
    .map((p) => row({ ...p, title: p.title || t('ui.tgPost') }, !on(p))).join('');
};
// блок «В блоге» на странице работы: пустой скрыт, посты в него ставят main.js и сборка
export const mentionsBlock = (id) => `<section class="case-blog" data-stagger hidden><h2 class="bf">${t('ui.inBlog')}</h2><div class="post-list" data-mentions="${id}"></div></section>`;

// route: 'blog', 'blog?n=60' или 'blog/438'
export const html = (route) => {
  const [path, q] = route.split('?');
  const id = path.split('/')[1];
  const qs = new URLSearchParams(q);
  return id ? post(id) : list(+qs.get('n') || PAGE, qs.get('by') || 'new');
};
export const title = async (route) => {
  const id = route.split('?')[0].split('/')[1];
  if (!id) return t('ui.blog');
  const p = (await load()).find((x) => x.id === +id);
  return p?.title || t('ui.post');
};
