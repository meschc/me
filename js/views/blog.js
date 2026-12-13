// blog.js — блог из Телеграм-канала: список постов и страница поста. Данные: blog/posts.json (scripts/tg_import.py)
import { icon } from '../icons.js';

let posts = null;
const plain = (h) => h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : [])).catch(() => []);
// На сайт не попадают: id из blog/hidden.json, репосты из чужих каналов, посты с тегом #личное и однострочные (без переноса и короче 120 знаков)
const short = (p) => !p.html.includes('<br>') && plain(p.html).length < 120;
const shown = (hidden) => (p) => !hidden.includes(p.id) && !p.fwd && !p.html.includes('#личное') && !short(p);
const load = async () => (posts ??= await Promise.all([json('blog/posts.json'), json('blog/hidden.json')])
  .then(([all, hidden]) => all.filter(shown(hidden))));
const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const date = (p) => (p.date ? day.format(new Date(p.date)).replace(' г.', '') : '');
const cover = (p) => p.media[0]?.src;
const PAGE = 30;

// первая строка поста служит заголовком; в тексте её повторять не нужно
const body = (p) => {
  const [first, ...rest] = p.html.split(/<br>/);
  return plain(first).trim() === p.title ? rest.join('<br>').replace(/^(<br>)+/, '') : p.html;
};

const row = (p) => `
  <a class="post-row" href="/blog/${p.id}/">
    <span class="post-meta">${date(p)}${p.reactions ? `<span class="post-likes">${icon('heart')} ${p.reactions}</span>` : ''}</span>
    <span class="post-text"><b>${p.title || 'Без заголовка'}</b><span>${plain(body(p)).slice(0, 140)}</span></span>
    ${cover(p) ? `<img class="post-thumb" src="${cover(p)}" alt="" loading="lazy">` : '<span></span>'}
  </a>`;

// сортировка: новые, старые, по реакциям
const SORTS = [['new', 'Новые'], ['old', 'Старые'], ['top', 'Обсуждаемые']];
const sorted = (all, by) => by === 'old' ? [...all].reverse() : by === 'top' ? [...all].sort((a, b) => (b.reactions || 0) - (a.reactions || 0)) : all;

async function list(n = PAGE, by = 'new') {
  const all = sorted(await load(), by);
  return `
<article class="single blog" data-stagger>
  <h1 class="bf">Блог</h1>
  <p class="sub bf">Тексты из <a class="ln" href="https://t.me/themeschc" target="_blank" rel="noopener">Телеканала</a>: дизайн, разборы, свои проекты. Новые посты появляются здесь сами.</p>
  <div class="seg bf" role="group" aria-label="Сортировка">${SORTS.map(([k, t]) => `<a href="/blog/?by=${k}"${k === by ? ' aria-current="true"' : ''}>${t}</a>`).join('')}</div>
  <div class="post-list bf">${all.slice(0, n).map(row).join('')}</div>
  ${all.length > n ? `<a class="btn sm ghost bf" href="/blog/?by=${by}&n=${n + PAGE}">Показать ещё</a>` : ''}
</article>`;
}

// медиа поста — лента-слайдер с прокруткой вбок; по клику фото открывается крупно
const media = (p) => !p.media.length ? '' : `
  <div class="post-media${p.media.length === 1 ? ' one' : ''}">${p.media.map((m) => m.type === 'video'
    ? `<a class="post-video" href="${p.link}" target="_blank" rel="noopener"><img src="${m.src}" alt="" loading="lazy"><span>${icon('play')} Видео в Телеграме</span></a>`
    : `<span data-zoom><img src="${m.src}" alt="" loading="lazy"></span>`).join('')}</div>`;

async function post(id) {
  const all = await load();
  const i = all.findIndex((p) => p.id === +id);
  if (i < 0) return null;
  const p = all[i], newer = all[i - 1], older = all[i + 1];
  return `
<article class="single post" data-stagger>
  <a class="back bf" href="/blog/">${icon('arrow-left')} Блог</a>
  <p class="post-meta bf">${date(p)}</p>
  ${p.title ? `<h1 class="bf">${p.title}</h1>` : ''}
  ${media(p)}
  <div class="post-body bf">${body(p)}</div>
  <p class="post-foot bf"><a class="ln" href="${p.link}" target="_blank" rel="noopener">Обсудить в Телеграме</a>${p.reactions ? `<span class="post-likes">${icon('heart')} ${p.reactions} ${plural(p.reactions)}</span>` : ''}</p>
  <nav class="post-nav bf">
    ${older ? `<a href="/blog/${older.id}/">${icon('arrow-left')}<span>${older.title || date(older)}</span></a>` : '<span></span>'}
    ${newer ? `<a href="/blog/${newer.id}/"><span>${newer.title || date(newer)}</span>${icon('arrow-right')}</a>` : ''}
  </nav>
</article>`;
}

const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'реакция' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'реакции' : 'реакций');

// для сборки страниц (scripts/build.mjs): видимые посты и короткое описание поста
export const visible = () => load();
export const summary = (p) => plain(body(p)).replace(/\s+/g, ' ').trim();

// свежие посты для главной
export const latest = async (n = 3) => (await load()).slice(0, n).map(row).join('');

// route: 'blog', 'blog?n=60' или 'blog/438'
export const html = (route) => {
  const [path, q] = route.split('?');
  const id = path.split('/')[1];
  const qs = new URLSearchParams(q);
  return id ? post(id) : list(+qs.get('n') || PAGE, qs.get('by') || 'new');
};
export const title = async (route) => {
  const id = route.split('?')[0].split('/')[1];
  if (!id) return 'Блог';
  const p = (await load()).find((x) => x.id === +id);
  return p?.title || 'Пост';
};
