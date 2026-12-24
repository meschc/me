// heat.js — сетки активности за год (как контрибуции GitHub) на главной, под работами.
// Две карточки: GitHub (assets/github.json, раз в сутки пишет .github/workflows/github-stats.yml)
// и Claude Code (assets/tokens.json, каждую ночь пушит мак Кирилла через ccusage, scripts/mac/push-tokens.sh).
// Квадратики под курсором ведут себя как магнитное поле (field.js).
// Формат обоих файлов: [{ d: 'ГГГГ-ММ-ДД', t: число за день }]. Карточка без данных не показывается.
import { t, locale } from '../i18n.js';
import { B } from '../brands.js';
import { field } from './field.js';

const DAY = 864e5;
const iso = (d) => d.toISOString().slice(0, 10);
const fmt = (n) => new Intl.NumberFormat(locale(), { notation: n >= 1e4 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);

const SOURCES = [
  // у GitHub вместо названия — ник ссылкой на профиль и аватар с GitHub, у Claude — значок без подложки (Кирилл 18.12)
  { id: 'github', src: '/assets/github.json', logo: 'github', href: 'https://github.com/meschc', who: '@meschc', avatar: '/assets/img/github-avatar.png' },
  { id: 'claude', src: '/assets/tokens.json', logo: 'claude' },
];

const card = (s) => {
  const name = s.who || t(`ui.heat.${s.id}.title`);
  return `
  <figure class="heat bf" data-heat="${s.id}" hidden>
    <figcaption>
      ${s.avatar ? `<img class="heat-ava" src="${s.avatar}" alt="" width="24" height="24">` : `<span class="heat-ico">${B[s.logo]}</span>`}
      <b>${s.href ? `<a class="ln" href="${s.href}" target="_blank" rel="noopener">${name}</a>` : name}</b>
      <span class="heat-total"></span>
    </figcaption>
    <div class="heat-scroll" tabindex="0" role="group" aria-label="${t(`ui.heat.${s.id}.aria`)}"><div class="heat-months" aria-hidden="true"></div><div class="heat-grid" role="img" aria-label="${t(`ui.heat.${s.id}.aria`)}"></div></div>
  </figure>`;
};

export const statsBlock = () => `
<section class="stats" data-stagger hidden>
  <div class="sh bf"><h2>${t('ui.heat.title')}</h2></div>
  ${SOURCES.map(card).join('')}
  <div class="heat-legend bf" aria-hidden="true"><span>${t('ui.less')}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>${t('ui.more')}</span></div>
</section>`;

function fill(box, list, id) {
  const by = new Map(list.map((x) => [x.d, +x.t || 0]));
  // 53 недели до сегодняшнего дня, колонка — неделя с понедельника
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const start = new Date(today - (52 * 7 + ((today.getUTCDay() + 6) % 7)) * DAY);
  const days = [];
  for (let d = start; d <= today; d = new Date(+d + DAY)) days.push({ d: iso(d), t: by.get(iso(d)) || 0, first: d.getUTCDate() === 1 });
  // оттенок — по квартилям ненулевых дней, чтобы один рекордный день не обесцветил остальные
  const vals = days.map((x) => x.t).filter(Boolean).sort((a, b) => a - b);
  if (!vals.length) return false;
  const q = [0.25, 0.5, 0.75].map((p) => vals[Math.floor(p * (vals.length - 1))]);
  const level = (v) => (!v ? 0 : v <= q[0] ? 1 : v <= q[1] ? 2 : v <= q[2] ? 3 : 4);
  const total = vals.reduce((a, b) => a + b, 0);
  const dayFmt = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const monFmt = new Intl.DateTimeFormat(locale(), { month: 'short', timeZone: 'UTC' });
  box.querySelector('.heat-total').textContent = t(`ui.heat.${id}.total`, { n: fmt(total), days: vals.length });
  box.querySelector('.heat-grid').innerHTML = days.map((x) => `<i class="l${level(x.t)}" title="${dayFmt.format(new Date(x.d))}${x.t ? ` · ${fmt(x.t)}` : ''}"></i>`).join('');
  box.querySelector('.heat-months').innerHTML = days.map((x, i) => (x.first ? `<span style="--c:${Math.floor(i / 7) + 1}">${monFmt.format(new Date(x.d)).replace('.', '')}</span>` : '')).join('');
  return true;
}

export async function mountStats(root) {
  const section = root.querySelector('.stats');
  if (!section) return;
  const shown = await Promise.all(SOURCES.map(async (s) => {
    const box = section.querySelector(`[data-heat="${s.id}"]`);
    const list = await fetch(s.src, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
    if (!Array.isArray(list) || !list.length || !fill(box, list, s.id)) return false;
    box.hidden = false;
    return true;
  }));
  section.hidden = !shown.some(Boolean);
  section.querySelectorAll('.heat-grid').forEach(field);
  // на узком экране сетка прижата вправо: сегодня видно сразу. Прокручиваем после показа секции —
  // пока она скрыта, ширина прокрутки нулевая (из-за этого раньше сетка открывалась на январе)
  requestAnimationFrame(toRight);
  if (!toRight.bound) { toRight.bound = true; addEventListener('resize', toRight, { passive: true }); }
}

function toRight() { document.querySelectorAll('.heat-scroll').forEach((sc) => { sc.scrollLeft = sc.scrollWidth; }); }
