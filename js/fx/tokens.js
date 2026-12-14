// tokens.js — сетка активности Claude за год, как контрибуции GitHub.
// Данные: assets/tokens.json — [{ d: 'ГГГГ-ММ-ДД', t: токенов за день }], его каждую ночь обновляет мак Кирилла (ccusage).
// Пока файла нет или он пуст, блок остаётся скрытым.
import { t, locale } from '../i18n.js';

const DAY = 864e5;
const iso = (d) => d.toISOString().slice(0, 10);
const fmt = (n) => new Intl.NumberFormat(locale(), { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export async function mountTokens(root) {
  const box = root.querySelector('[data-tokens]');
  if (!box) return;
  const list = await fetch('/assets/tokens.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  if (!Array.isArray(list) || !list.length) return;
  const by = new Map(list.map((x) => [x.d, +x.t || 0]));

  // 53 недели до сегодняшнего дня, колонка — неделя с понедельника
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const start = new Date(today - (52 * 7 + ((today.getUTCDay() + 6) % 7)) * DAY);
  const days = [];
  for (let d = start; d <= today; d = new Date(+d + DAY)) days.push({ d: iso(d), t: by.get(iso(d)) || 0, first: d.getUTCDate() === 1 });

  // оттенок — по квартилям ненулевых дней, чтобы один рекордный день не обесцветил остальные
  const vals = days.map((x) => x.t).filter(Boolean).sort((a, b) => a - b);
  if (!vals.length) return;
  const q = [0.25, 0.5, 0.75].map((p) => vals[Math.floor(p * (vals.length - 1))]);
  const level = (v) => (!v ? 0 : v <= q[0] ? 1 : v <= q[1] ? 2 : v <= q[2] ? 3 : 4);
  const total = vals.reduce((a, b) => a + b, 0);
  const dayFmt = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const monFmt = new Intl.DateTimeFormat(locale(), { month: 'short', timeZone: 'UTC' });

  box.querySelector('.tk-total').textContent = t('ui.tokensTotal', { n: fmt(total), days: vals.length });
  box.querySelector('.tk-grid').innerHTML = days.map((x) => `<i class="l${level(x.t)}" title="${dayFmt.format(new Date(x.d))}${x.t ? ` · ${fmt(x.t)}` : ''}"></i>`).join('');
  // подписи месяцев над колонкой, где начинается месяц
  box.querySelector('.tk-months').innerHTML = days.map((x, i) => (x.first ? `<span style="--c:${Math.floor(i / 7) + 1}">${monFmt.format(new Date(x.d)).replace('.', '')}</span>` : '')).join('');
  box.hidden = false;
  // на узком экране сразу показываем последние месяцы
  const sc = box.querySelector('.tk-scroll'); sc.scrollLeft = sc.scrollWidth;
}

export const tokensBlock = () => `
  <figure class="tokens" data-tokens hidden>
    <figcaption><b>${t('ui.tokensTitle')}</b><span class="tk-total"></span></figcaption>
    <div class="tk-scroll"><div class="tk-months" aria-hidden="true"></div><div class="tk-grid" role="img" aria-label="${t('ui.tokensAria')}"></div></div>
    <div class="tk-legend" aria-hidden="true"><span>${t('ui.less')}</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>${t('ui.more')}</span></div>
  </figure>`;
