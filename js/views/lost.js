// lost.js — своя страница 404: адреса нет, адрес в строке остаётся, за находку — звезда (js/fx/stars.js, 'lost').
// Если адрес похож на работу (/ukald/ → /uklad/), подсказываем её. Адрес из строки — чужой ввод: только экранированным.
import { icon } from '../icons.js';
import { shown } from '../data.js';
import { t } from '../i18n.js';
import { worksSection } from './home.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// расстояние Левенштейна: сколько букв поправить, чтобы из a вышло b
const dist = (a, b) => {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
};
const near = (route) => {
  const head = route.split(/[/?#]/)[0].toLowerCase();
  const best = shown().map((w) => [w, dist(head, w.id)]).sort((x, y) => x[1] - y[1])[0];
  return best && best[1] <= (best[0].id.length > 4 ? 2 : 1) ? best[0] : null;
};

export const title = () => t('lost.title');
export const html = (route) => {
  const w = near(route);
  return `
<article class="single lost" data-stagger>
  <p class="lost-path bf">404 · <code>/${esc(route.slice(0, 80))}${route.length > 80 ? '…' : ''}</code></p>
  <h1 class="bf">${t('lost.title')}</h1>
  <p class="sub bf">${w ? t('lost.near', { title: esc(w.title) }) : t('lost.sub')}</p>
  <div class="btns bf">${w ? `<a class="btn sm" href="/${w.id}/">${esc(w.title)} ${icon('arrow-right')}</a><a class="btn ghost sm" href="/">${t('ui.toHome')}</a>` : `<a class="btn sm" href="/">${icon('house')} ${t('ui.toHome')}</a>`}</div>
</article>
${worksSection({ title: t('ui.works'), exclude: w?.id || '', fresh: true })}`;
};
