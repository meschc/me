// posters.js — постеры календарём: шкала года с праздниками и листы по порядку дат.
// Дата — 'ММ-ДД' или 'last-sun-11' (последнее воскресенье ноября, День матери); null — праздник без даты.
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const fmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' });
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
const daysWord = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'день' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'дня' : 'дней');

export function html(list, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const items = list.map(([k, t, date], i) => {
    const d = on(date, today.getFullYear());
    const next = d && (d < today ? on(date, today.getFullYear() + 1) : d);
    return { k, t, i, d, left: next ? Math.round((next - today) / DAY) : null };
  });
  const dated = items.filter((x) => x.d).sort((a, b) => a.d - b.d);
  const soon = dated.reduce((m, x) => (m && m.left <= x.left ? m : x), null);
  const when = (x) => !x.d ? 'в любой день' : x.left === 0 ? `${fmt.format(x.d)}, сегодня` : `${fmt.format(x.d)}, через ${x.left} ${daysWord(x.left)}`;
  const sheet = (x) => `<figure class="pcal-item${x === soon ? ' is-next' : ''}" data-p="${x.k}">
      <div class="paper" data-zoom style="--r:${[-1.2, .8, -.5, 1, -.9, .6][x.i % 6]}deg"><img src="img/posters/${x.k}.webp" alt="Постер «${x.t}»" loading="lazy"></div>
      <figcaption><b>${x.t}</b><span>${x === soon ? '<em>Следующий</em> · ' : ''}${when(x)}</span></figcaption>
    </figure>`;
  return `<div class="pcal bf">
  <div class="pcal-scale" aria-hidden="true">
    ${MONTHS.map((m) => `<span>${m}</span>`).join('')}
    ${dated.map((x) => `<i class="pcal-mark${x === soon ? ' is-next' : ''}" data-p="${x.k}" style="left:${(yearPart(x.d) * 100).toFixed(2)}%;--r:${[-4, 3, -2, 4, -3, 2][x.i % 6]}deg" title="${fmt.format(x.d)}"><img src="img/posters/${x.k}.webp" alt=""></i>`).join('')}
    <i class="pcal-now" style="left:${(yearPart(today) * 100).toFixed(2)}%"><span>сегодня</span></i>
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
}
