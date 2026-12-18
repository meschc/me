// blog.js — блог из Телеграм-канала: список постов и страница поста. Данные: blog/posts.json (scripts/tg_import.py)
import { icon } from '../icons.js';
import { t, plural, locale } from '../i18n.js';
import { works } from '../data.js';
import { $, $$, reduce, ms } from '../core/env.js';
import { seg, segMount } from '../ui/seg.js';
import { revealNew } from '../fx/reveal.js';
import { go } from './parts.js';

let posts = null;
const plain = (h) => h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : [])).catch(() => []);
// На сайт не попадают: id из blog/hidden.json, репосты из чужих каналов, посты с тегом #личное и однострочные (без переноса и короче 120 знаков)
const short = (p) => !p.html.includes('<br>') && plain(p.html).length < 120;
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
const fix = (p) => { if (!p.html) return p; const h = head(p); return { ...p, title: h.title, lead: h.rest }; };
const load = async () => (posts ??= await Promise.all([json('blog/posts.json'), json('blog/hidden.json')])
  .then(([all, hidden]) => all.filter(shown(hidden)).map(fix)));
const date = (p) => (p.date ? new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(p.date)).replace(' г.', '') : '');
const cover = (p) => p.media[0]?.src;
const PAGE = 30;

// первая строка поста служит заголовком; в тексте её повторять не нужно
const body = (p) => {
  const [first, ...rest] = p.html.split(/<br>/);
  return plain(first).replace(/\s+/g, ' ').trim() === p.title ? rest.join('<br>').replace(/^(<br>)+/, '') : p.html;
};


const row = (p, out) => `
  <a class="post-row" href="${out ? p.link : `/blog/${p.id}/`}"${out ? ' target="_blank" rel="noopener"' : ''}>
    <span class="post-meta">${date(p)}${p.reactions ? `<span class="post-likes">${icon('heart')} ${p.reactions}</span>` : ''}</span>
    <span class="post-text"><b>${p.title || t('ui.untitled')}</b><span>${(p.lead ? `${p.lead} ${plain(p.html.split(/<br>/).slice(1).join(' '))}` : plain(body(p))).slice(0, 160)}</span></span>
    ${cover(p) ? `<img class="post-thumb" src="${cover(p)}" alt="" loading="lazy">` : '<span></span>'}
  </a>`;

// сортировка постов: новые, старые, по реакциям. «Статьи» (тексты на других площадках, blog/articles.json:
// title, date ГГГГ-ММ-ДД, source, url, views, comments) — отдельным блоком над постами: их мало
const SORTS = ['new', 'old', 'top'];
let articles = null;
const num = (n) => new Intl.NumberFormat(locale(), { notation: n >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
const stats = (a) => [a.views ? `<span>${icon('eye')} ${num(a.views)}</span>` : '', a.likes ? `<span>${icon('heart')} ${num(a.likes)}</span>` : '', a.comments ? `<span>${icon('message-circle')} ${num(a.comments)}</span>` : ''].join('');
const article = (a) => `
  <a class="post-row art-row" href="${a.url}" target="_blank" rel="noopener">
    <span class="post-meta">${date(a)}<span class="art-src">${a.source}</span></span>
    <span class="post-text"><b>${a.title}</b>${stats(a) ? `<span class="art-stats">${stats(a)}</span>` : ''}</span>
    <span class="art-go">${icon('arrow-up-right')}</span>
  </a>`;
const sorted = (all, by) => by === 'old' ? [...all].reverse() : by === 'top' ? [...all].sort((a, b) => (b.reactions || 0) - (a.reactions || 0)) : all;
const items = async (by, n) => { const all = sorted(await load(), by); return { html: all.slice(0, n).map((p) => row(p)).join(''), more: all.length > n }; };

async function list(n = PAGE, by = 'new') {
  if (!SORTS.includes(by)) by = 'new';
  articles ??= await json('blog/articles.json');
  const { html, more } = await items(by, n);
  return `
<article class="single blog" data-stagger>
  <h1 class="bf">${t('ui.blog')}</h1>
  <p class="sub bf">${t('ui.blogSub')}</p>
  ${articles.length ? `<section class="blog-part"><div class="sh bf"><h2>${t('ui.sorts.articles')}</h2></div><div class="post-list bf">${articles.map(article).join('')}</div></section>` : ''}
  <section class="blog-part">
    <div class="sh bf"><h2>${t('ui.posts')}</h2></div>
    ${seg(SORTS.map((k) => ({ id: k, title: t(`ui.sorts.${k}`) })), { label: t('ui.sort'), active: by })}
    <div class="post-list bf" data-by="${by}" data-n="${n}">${html}</div>
    <button class="btn sm ghost bf" data-more${more ? '' : ' hidden'}>${t('ui.showMore')}</button>
  </section>
</article>`;
}

// сортировка и «Показать ещё» меняют только список, страница не перезагружается
export function mountList(root) {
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
    ? `<button class="strip-b prev" data-strip="-1" aria-label="${t('ui.prev')}">${icon('arrow-left')}</button><button class="strip-b next" data-strip="1" aria-label="${t('ui.next')}">${icon('arrow-right')}</button>` : ''}</div>`;

async function post(id) {
  const all = await load();
  const i = all.findIndex((p) => p.id === +id);
  if (i < 0) return null;
  const p = all[i], newer = all[i - 1], older = all[i + 1];
  return `
<article class="single post" data-stagger>
  ${go('/blog/', t('ui.blog'), { dir: 'left', cls: 'back bf' })}
  <p class="post-meta bf">${date(p)}</p>
  ${p.title ? `<h1 class="bf">${p.title}</h1>` : ''}
  ${media(p)}
  <div class="post-body bf">${body(p)}</div>
  ${works.some((w) => w.blog?.includes(p.id)) ? `<p class="post-works bf">${t('ui.postAbout')} ${works.filter((w) => w.blog?.includes(p.id)).map((w) => `<a class="ln" href="/${w.id}/">${icon(w.icon, 'ic ico')}${w.title}</a>`).join(', ')}</p>` : ''}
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

// посты, где упоминается работа (works[].blog — id постов); короткие посты без страницы на сайте ведут в Телеграм
let raw = null;
export const mentions = async (ids) => {
  const [all, seen] = await Promise.all([raw ??= json('blog/posts.json'), load()]);
  return ids.map((id) => all.find((p) => p.id === id)).filter(Boolean).map(fix)
    .map((p) => row({ ...p, title: p.title || t('ui.tgPost') }, !seen.some((x) => x.id === p.id))).join('');
};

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
