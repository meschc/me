// blog.js — блог из Телеграм-канала: список постов и страница поста. Данные: blog/posts.json (scripts/tg_import.py)
import { icon } from '../icons.js';

let posts = null;
const json = (url) => fetch(url).then((r) => (r.ok ? r.json() : [])).catch(() => []);
// blog/hidden.json — id постов, которые не показываем на сайте (личное, служебное)
const load = async () => (posts ??= await Promise.all([json('blog/posts.json'), json('blog/hidden.json')])
  .then(([all, hidden]) => all.filter((p) => !hidden.includes(p.id))));
const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const date = (p) => (p.date ? day.format(new Date(p.date)).replace(' г.', '') : '');
const plain = (h) => h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const cover = (p) => p.media[0]?.src;
const PAGE = 30;

// первая строка поста служит заголовком; в тексте её повторять не нужно
const body = (p) => p.html.replace(/^(<b>)?[^<]*(<\/b>)?(<br>)+/, (m) => (plain(m).trim() === p.title ? '' : m));

const row = (p) => `
  <a class="post-row" href="#/blog/${p.id}">
    <span class="post-meta">${date(p)}</span>
    <span class="post-text"><b>${p.title || 'Без заголовка'}</b><span>${plain(body(p)).slice(0, 140)}</span></span>
    ${cover(p) ? `<img class="post-thumb" src="${cover(p)}" alt="" loading="lazy">` : '<span></span>'}
  </a>`;

async function list(n = PAGE) {
  const all = await load();
  return `
<article class="single blog" data-stagger>
  <h1 class="bf">Блог</h1>
  <p class="sub bf">Тексты из <a class="ln" href="https://t.me/themeschc" target="_blank" rel="noopener">Телеканала</a>: дизайн, разборы, свои проекты. Новые посты появляются здесь сами.</p>
  <div class="post-list bf">${all.slice(0, n).map(row).join('')}</div>
  ${all.length > n ? `<a class="btn sm ghost bf" href="#/blog?n=${n + PAGE}">Показать ещё</a>` : ''}
</article>`;
}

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
  <a class="back bf" href="#/blog">${icon('arrow-left')} Блог</a>
  <p class="post-meta bf">${date(p)}</p>
  ${p.title ? `<h1 class="bf">${p.title}</h1>` : ''}
  ${media(p)}
  <div class="post-body bf">${body(p)}</div>
  <p class="bf"><a class="ln" href="${p.link}" target="_blank" rel="noopener">Обсудить в Телеграме</a></p>
  <nav class="post-nav bf">
    ${older ? `<a href="#/blog/${older.id}">${icon('arrow-left')}<span>${older.title || date(older)}</span></a>` : '<span></span>'}
    ${newer ? `<a href="#/blog/${newer.id}"><span>${newer.title || date(newer)}</span>${icon('arrow-right')}</a>` : ''}
  </nav>
</article>`;
}

// route: 'blog', 'blog?n=60' или 'blog/438'
export const html = (route) => {
  const [path, q] = route.split('?');
  const id = path.split('/')[1];
  return id ? post(id) : list(+(new URLSearchParams(q).get('n')) || PAGE);
};
export const title = async (route) => {
  const id = route.split('?')[0].split('/')[1];
  if (!id) return 'Блог';
  const p = (await load()).find((x) => x.id === +id);
  return p?.title || 'Пост';
};
