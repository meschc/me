// work.js — страница небольшой работы: кадр, описание, ссылка наружу
import { icon } from '../icons.js';
import { workById } from '../data.js';
import { rows, media, cta } from './parts.js';
import { worksSection } from './home.js';
import { t } from '../i18n.js';
import { html as postersView } from './posters.js';

export const html = (id) => {
  const w = workById(id);
  return `
<article class="single" data-stagger>
  <a class="back bf" href="/works/">${icon('arrow-left')} ${t('ui.allWorks')}</a>
  <div class="case-id bf">${w.logo ? `<img class="case-logo" src="${w.logo}" alt="">` : ''}
    <div class="case-h"><h1>${w.title}</h1>
    <p class="sub">${w.lead}</p></div>${cta(w)}
  </div>
  ${w.desc ? `<p class="bf">${w.desc}</p>` : ''}
  ${w.rows?.length ? `<div class="bf">${rows(w.rows)}</div>` : ''}
  ${w.embed ? `<div class="embed bf"><iframe src="${w.embed}" title="${w.title}" loading="lazy" allow="clipboard-write"></iframe></div>` : (w.gallery || w.posters) ? '' : `<div class="bf">${media(w, true)}</div>`}
  ${w.compare ? `<div class="cmps">${w.compare.map((c) => `<figure class="cmp-fig bf"><div class="cmp" style="--p:50%"><img src="${c.after}" alt="${t('ui.after')}: ${c.t}" loading="lazy"><div class="cmp-before"><img src="${c.before}" alt="${t('ui.before')}: ${c.t}" loading="lazy"></div><span class="cmp-tag a">${t('ui.before')}</span><span class="cmp-tag b">${t('ui.after')}</span><span class="cmp-line" aria-hidden="true"><i>${icon('chevrons-left-right')}</i></span><input type="range" min="0" max="100" value="50" aria-label="${t('ui.beforeAfter')}: ${c.t}"></div><figcaption>${c.t}</figcaption></figure>`).join('')}</div>` : ''}
  ${w.long ? `<figure class="longpage bf"><div class="barx"><i></i><i></i><i></i><span>${t('ui.fullVersion')}</span></div><div class="longpage-scroll" tabindex="0">${w.long.map((s) => `<img src="${s}" alt="" loading="lazy">`).join('')}</div><figcaption>${t('ui.scrollHint')}</figcaption></figure>` : ''}
  ${w.gallery ? `<div class="wgrid bf">${w.gallery.map((g) => `<figure><a class="wcard" href="/widgets/" data-w="${g.id}" aria-label="${g.n}/30 ${g.t}"><img src="${g.screen}" alt="${g.t}" loading="lazy"><img class="wflat" src="${g.src}" alt="" loading="lazy"></a><figcaption><b>${g.n}/30</b> ${g.t}</figcaption></figure>`).join('')}</div>` : ''}
  ${w.posters ? postersView(w.posters) : ''}
  ${w.slides ? `<div class="slides cols">${w.slides.slice(1).map((src) => `<div class="shot bf" data-zoom><img src="${src}" alt="" loading="lazy"></div>`).join('')}</div>` : ''}
</article>
${w.blog ? `<section class="case-blog" data-stagger><h2 class="bf">${t('ui.inBlog')}</h2><div class="post-list" data-mentions="${w.blog.join(',')}"></div></section>` : ''}
<section class="case-more" data-stagger>
${worksSection({ title: t('ui.otherWorks'), exclude: id })}
</section>`;
};

