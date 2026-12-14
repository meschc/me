// works.js — разводящая страница /works/: все работы сеткой карточек, фильтр по виду работы
import { icon } from '../icons.js';
import { works, kinds, thumb } from '../data.js';
import { t } from '../i18n.js';
import { $$ } from '../core/env.js';
import { tokensBlock, mountTokens } from '../fx/tokens.js';

export const title = () => t('nav.works');

// год берём из строки «Год» или «Период» в свойствах работы
const year = (w) => (w.rows || []).find(([k]) => /^(Год|Период|Year|Period)$/i.test(k))?.[1] || '';
const kindOf = (w) => (w.archive ? 'archive' : w.kind);
const cover = (w) => w.img ? thumb(w.img) : w.gallery?.[0]?.src || '';

const card = (w) => `
  <a class="wk bf" href="/${w.id}/" data-kind="${kindOf(w)}">
    <span class="wk-img${cover(w) ? '' : ' empty'}">${cover(w) ? `<img src="${cover(w)}" alt="" loading="lazy"${w.pos ? ` style="object-position:${w.pos}"` : ''}>` : ''}</span>
    <span class="wk-head">
      <span class="wl-tile${w.logoTile ? ' full' : ''}">${w.logo ? `<img src="${w.logo}" alt="">` : icon(w.icon)}</span>
      <span class="wk-t"><b>${w.title}</b><span>${[kinds.find((k) => k.id === kindOf(w))?.title, year(w)].filter(Boolean).join(' · ')}</span></span>
      ${icon('arrow-up-right', 'ic arr')}
    </span>
    <span class="wk-lead">${w.lead}</span>
  </a>`;

export const html = () => {
  const used = kinds.filter((k) => k.id === 'all' || works.some((w) => kindOf(w) === k.id));
  return `
<section class="works-page" data-stagger>
  <h1 class="bf">${t('nav.works')}</h1>
  <p class="sub bf">${t('ui.worksSub', { n: works.length })}</p>
  <div class="seg wk-seg bf" role="group" aria-label="${t('ui.worksFilter')}">
    ${used.map((k, i) => `<button class="${i ? "" : "on"}" data-kind="${k.id}" aria-pressed="${!i}">${k.title}<em>${k.id === 'all' ? works.length : works.filter((w) => kindOf(w) === k.id).length}</em></button>`).join('')}
  </div>
  <div class="wk-grid">${works.map(card).join('')}</div>
  ${tokensBlock()}
</section>`;
};

// фильтр: карточки не той категории прячутся
export function mount(root) {
  mountTokens(root);
  const chips = $$('.wk-seg button', root), cards = $$('.wk', root);
  chips.forEach((c) => c.addEventListener('click', () => {
    chips.forEach((x) => { x.classList.toggle('on', x === c); x.setAttribute('aria-pressed', String(x === c)); });
    const k = c.dataset.kind;
    cards.forEach((w) => { w.hidden = k !== 'all' && w.dataset.kind !== k; });
  }));
}
