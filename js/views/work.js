// work.js — страница небольшой работы: кадр, описание, ссылка наружу
import { icon } from '../icons.js';
import { workById } from '../data.js';
import { rows, media } from './parts.js';
import { t } from '../i18n.js';
import { html as postersView } from './posters.js';

export const html = (id) => {
  const w = workById(id);
  return `
<article class="single" data-stagger>
  <a class="back bf" href="/works/">${icon('arrow-left')} ${t('ui.allWorks')}</a>
  <div class="case-id bf">${w.logo ? `<img class="case-logo" src="${w.logo}" alt="">` : ''}
    <h1>${w.title}</h1>
    <p class="sub">${w.lead}</p>
  </div>
  ${w.embed ? `<div class="embed bf"><iframe src="${w.embed}" title="${w.title}" loading="lazy" allow="clipboard-write"></iframe></div>` : (w.gallery || w.posters) ? '' : `<div class="bf">${media(w, true)}</div>`}
  ${w.desc ? `<p class="bf">${w.desc}</p>` : ''}
  ${w.gallery ? `<div class="wgrid bf">${w.gallery.map((g) => `<figure><a class="wcard" href="/widgets/" data-w="${g.id}" aria-label="${g.n}/30 ${g.t}"><img src="${g.screen}" alt="${g.t}" loading="lazy"><img class="wflat" src="${g.src}" alt="" loading="lazy"></a><figcaption><b>${g.n}/30</b> ${g.t}</figcaption></figure>`).join('')}</div>` : ''}
  ${w.posters ? postersView(w.posters) : ''}
  <div class="bf">${rows(w.rows)}</div>
  ${w.href ? `<div class="bf"><a class="btn sm" href="${w.href}" target="_blank" rel="noopener">${t('ui.open', { label: w.hrefLabel })} ${icon('arrow-up-right')}</a></div>` : ''}
</article>`;
};

