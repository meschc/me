// work.js — страница небольшой работы: кадр, описание, ссылка наружу
import { icon } from '../icons.js';
import { workById } from '../data.js';
import { rows, media } from './parts.js';

export const html = (id) => {
  const w = workById(id);
  return `
<article class="single" data-stagger>
  <a class="back bf" href="#/">${icon('arrow-left')} Все работы</a>
  <div class="case-id bf">${w.logo ? `<img class="case-logo" src="${w.logo}" alt="">` : ''}
    <h1>${w.title}</h1>
    <p class="sub">${w.lead}</p>
  </div>
  ${w.embed ? `<div class="embed bf"><iframe src="${w.embed}" title="${w.title}" loading="lazy" allow="clipboard-write"></iframe></div>` : (w.gallery || w.posters) ? '' : `<div class="bf">${media(w, true)}</div>`}
  <p class="bf">${w.desc}</p>
  ${w.gallery ? `<div class="wgrid bf">${w.gallery.map((g) => `<figure><a class="wcard" href="#/widgets" data-w="${g.id}" aria-label="${g.n}/30 ${g.t}"><img src="${g.screen}" alt="${g.t}" loading="lazy"><img class="wflat" src="${g.src}" alt="" loading="lazy"></a><figcaption><b>${g.n}/30</b> ${g.t}</figcaption></figure>`).join('')}</div>` : ''}
  ${w.posters ? `<div class="posters bf">${w.posters.map(([k, t], i) => `<figure class="paper" data-zoom style="--r:${[-1.2, .8, -.5, 1, -.9, .6][i % 6]}deg"><img src="img/posters/${k}.webp" alt="Постер «${t}»" loading="lazy"></figure>`).join('')}</div>` : ''}
  <div class="bf">${rows(w.rows)}</div>
  ${w.href ? `<div class="bf"><a class="btn sm" href="${w.href}" target="_blank" rel="noopener">Открыть ${w.hrefLabel} ${icon('arrow-up-right')}</a></div>` : ''}
</article>`;
};

