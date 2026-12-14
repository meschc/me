// posters.js — постеры календарём: шкала года с праздниками и листы по порядку дат.
// Дата — 'ММ-ДД' или 'last-sun-11' (последнее воскресенье ноября, День матери); null — праздник без даты.
import { t, plural, locale } from '../i18n.js';
const DAY = 864e5;

// дата праздника в году y
const on = (date, y) => {
  if (!date) return null;
  const last = date.match(/^last-sun-(\d+)$/);
  if (last) { const d = new Date(y, +last[1], 0); d.setDate(d.getDate() - d.getDay()); return d; }
  const [m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const yearPart = (d) => (d - new Date(d.getFullYear(), 0, 1)) / (new Date(d.getFullYear() + 1, 0, 1) - new Date(d.getFullYear(), 0, 1));

export function html(list, now = new Date()) {
  const fmt = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long' });
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const items = list.map(({ k, t: name, q, date }, i) => {
    const d = on(date, today.getFullYear());
    const next = d && (d < today ? on(date, today.getFullYear() + 1) : d);
    return { k, t: name, q, i, d, left: next ? Math.round((next - today) / DAY) : null };
  });
  const dated = items.filter((x) => x.d).sort((a, b) => a.d - b.d);
  const soon = dated.reduce((m, x) => (m && m.left <= x.left ? m : x), null);
  const when = (x) => !x.d ? t('ui.anyDay') : x.left === 0 ? t('ui.today', { date: fmt.format(x.d) }) : t('ui.inDays', { date: fmt.format(x.d), n: x.left, days: plural(x.left, 'ui.days') });
  const sheet = (x) => `<figure class="pcal-item${x === soon ? ' is-next' : ''}" data-p="${x.k}" style="--k:${[1, -0.7, 0.85, -1, 0.6, -0.8][x.i % 6]}">
      <div class="paper" data-zoom style="--r:${[-1.2, .8, -.5, 1, -.9, .6][x.i % 6]}deg"><img src="img/posters/${x.k}.webp" alt="${t('ui.posterAlt', { t: x.t })}" loading="lazy"></div>
      <figcaption data-zoom-cap><b>${x.t}</b>${x.q ? `<q>${x.q}</q>` : ''}<span>${x === soon ? `<em>${t('ui.nextPoster')}</em> · ` : ''}${when(x)}</span></figcaption>
    </figure>`;
  return `<div class="pcal bf">
  <div class="pcal-scale" aria-hidden="true">
    ${t('ui.months').map((m) => `<span>${m}</span>`).join('')}
    ${dated.map((x) => `<i class="pcal-mark${x === soon ? ' is-next' : ''}" data-p="${x.k}" style="left:${(yearPart(x.d) * 100).toFixed(2)}%;--r:${[-4, 3, -2, 4, -3, 2][x.i % 6]}deg" title="${fmt.format(x.d)}"><img src="img/posters/${x.k}.webp" alt=""></i>`).join('')}
    <i class="pcal-now" style="left:${(yearPart(today) * 100).toFixed(2)}%"><span>${t('ui.nowMark')}</span></i>
  </div>
  <div class="pcal-list">${[...dated, ...items.filter((x) => !x.d)].map(sheet).join('')}</div>
</div>`;
}

// наведение на лист подсвечивает его точку на шкале, и наоборот
export function mount(root) {
  const box = root.querySelector('.pcal');
  if (!box) return;
  const mark = (k) => box.querySelectorAll('[data-p]').forEach((el) => el.classList.toggle('hl', el.dataset.p === k));
  box.addEventListener('pointerover', (e) => { const el = e.target.closest('[data-p]'); mark(el ? el.dataset.p : null); });
  box.addEventListener('pointerleave', () => mark(null));

  // листы откликаются на прокрутку: при быстром скролле чуть отстают и покачиваются, потом пружиной встают на место
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let last = scrollY, v = 0, shown = 0, raf = 0;
  const tick = () => {
    if (!box.isConnected) return removeEventListener('scroll', onScroll);
    v *= 0.86;
    shown += (v - shown) * 0.18;
    box.style.setProperty('--sv', shown.toFixed(3));
    raf = Math.abs(shown) > 0.01 || Math.abs(v) > 0.01 ? requestAnimationFrame(tick) : 0;
  };
  const onScroll = () => {
    v = Math.max(-40, Math.min(40, v + (scrollY - last) * 0.6));
    last = scrollY;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  addEventListener('scroll', onScroll, { passive: true });
}
