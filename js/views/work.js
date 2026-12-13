// work.js — страница небольшой работы: кадр, описание, ссылка наружу
import { icon } from '../icons.js';
import { workById } from '../data.js';
import { rows, media } from './parts.js';

export const html = (id) => {
  const w = workById(id);
  return `
<article class="single" data-stagger>
  <a class="back bf" href="#/">${icon('arrow-left')} Все работы</a>
  <h1 class="bf">${w.title}</h1>
  <p class="sub bf">${w.lead}</p>
  ${w.gallery ? '' : `<div class="bf">${media(w, true)}</div>`}
  <p class="bf">${w.desc}</p>
  ${w.gallery ? `<div class="wgrid bf">${w.gallery.map((g) => `<figure><a class="wcard" href="#/widgets/${g.id}" aria-label="${g.n}/30 ${g.t}"><img src="${g.screen}" alt="${g.t}" loading="lazy"><img class="wflat" src="${g.src}" alt="" loading="lazy"></a><figcaption><b>${g.n}/30</b> ${g.t}</figcaption></figure>`).join('')}</div>` : ''}
  <div class="bf">${rows(w.rows)}</div>
  ${w.href ? `<div class="bf"><a class="btn sm" href="${w.href}" target="_blank" rel="noopener">Открыть ${w.hrefLabel} ${icon('arrow-up-right')}</a></div>` : ''}
</article>`;
};

// Страница одного виджета: #/widgets/03
export const widget = (route) => {
  const list = workById('widgets').gallery;
  const i = list.findIndex((g) => g.id === route.split('/')[1]);
  if (i < 0) return null;
  const g = list[i], prev = list[i - 1], next = list[i + 1];
  const tall = (f) => /\/full/.test(f);
  const frames = [g.screen, g.src, ...g.frames];
  return `
<article class="single" data-stagger>
  <a class="back bf" href="#/widgets">${icon('arrow-left')} Все виджеты</a>
  <h1 class="bf">${g.n}/30</h1>
  <p class="sub bf">${g.t}</p>
  <p class="bf">${g.post}</p>
  <div class="wshots bf">${frames.map((f) => `<span class="${tall(f) ? 'tall' : f === g.screen || /several|zoom/.test(f) ? 'wide' : ''}" data-zoom><img src="${f}" alt="" loading="lazy"></span>`).join('')}</div>
  <nav class="wnav bf">
    ${prev ? `<a href="#/widgets/${prev.id}">${icon('arrow-left')} ${prev.n}/30</a>` : '<span></span>'}
    ${next ? `<a href="#/widgets/${next.id}">${next.n}/30 ${icon('arrow-right')}</a>` : ''}
  </nav>
</article>`;
};
