// award.js — экран награды, когда собраны все звёзды (js/fx/stars.js зовёт openAward).
// Как мобильное меню: страница не закрывается целиком, замыта только нижняя часть, поверх — 3D-медаль (js/fx/medal.js),
// заголовок и кнопка «Написать»: личный Telegram (me.telegramDm) с готовым текстом (t.me/<имя>?text=…).
// Открывается сам после последней звезды и снова — кнопкой «Награда» в поповере звёзд. Закрытие: крестик, Esc, клик по пустому месту.
import { $, reduce, ms } from '../core/env.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { me } from '../data.js';
import { mountMedal } from './medal.js';

const tgUser = () => me.telegramDm.replace(/^https:\/\//, '').replace(/\.t\.me\/?$/, '').replace(/^t\.me\//, '');
const tgLink = (n) => `https://t.me/${tgUser()}?text=${encodeURIComponent(t('award.tgText', { n }))}`;

let stop = null;
export function closeAward() {
  const el = $('.award');
  if (!el) return;
  el.classList.remove('on');
  removeEventListener('keydown', onKey);
  setTimeout(() => { stop?.(); stop = null; el.remove(); }, reduce ? 0 : ms('--t-mid'));
}
const onKey = (e) => { if (e.key === 'Escape') closeAward(); };

export async function openAward(n) {
  if ($('.award')) return;
  document.body.insertAdjacentHTML('beforeend', `
<div class="award" role="dialog" aria-modal="true" aria-labelledby="award-t" tabindex="-1">
  <div class="award-sheet"></div>
  <div class="award-body">
    <div class="award-medal"><canvas aria-hidden="true"></canvas>${icon('star', 'ic fill award-flat')}</div>
    <h2 id="award-t">${t('award.title')}</h2>
    <p class="sub">${t('award.sub', { n })}</p>
    <div class="btns">
      <a class="btn" href="${tgLink(n)}" target="_blank" rel="noopener">${icon('telegram', 'ic fill')} ${t('award.send')}</a>
      <button class="btn ghost" data-award-x>${t('award.close')}</button>
    </div>
  </div>
</div>`);
  const el = $('.award');
  el.addEventListener('click', (e) => { if (e.target.closest('[data-award-x]') || e.target === el || e.target.classList.contains('award-sheet')) closeAward(); });
  addEventListener('keydown', onKey);
  void el.offsetWidth; el.classList.add('on');
  el.focus({ preventScroll: true }); // фокус на диалог, а не на кнопку: без лишней обводки, Tab идёт по кнопкам
  // медаль: three.js догружается сейчас; не вышло (нет WebGL) — остаётся плоская звезда
  const c = $('canvas', el);
  stop = await mountMedal(c);
  if (stop && el.isConnected) el.classList.add('ready'); else if (stop) { stop(); stop = null; }
}
