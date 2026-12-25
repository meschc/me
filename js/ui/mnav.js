// mnav.js — мобильное меню: снизу «Написать» и кнопка меню (язык и тема — в шапке сверху).
// По кнопке над ней вырастает стопка пилюль «значок + подпись», низ экрана под стопкой мягко размыт.
// Тап — стопка открыта, жми пункт. Зажать кнопку и повести палец вверх — пункт под пальцем подсвечивается,
// отпустил — переход. Без фильтров на весь экран: дорогой блюр только на узкой полосе снизу.
import { $, $$, h } from '../core/env.js';
import { icon } from '../icons.js';
import { me } from '../data.js';
import { current, url } from '../router.js';
import { t } from '../i18n.js';
import { play } from '../fx/sound.js';

const HOLD = 220; // мс: столько держать кнопку, чтобы стопка открылась под пальцем
const ROW = 52;   // высота пилюли 44 + зазор 8: по ней считается полоса стопки для дымки

export function createMobileNav() {
  const items = [
    [url(''), 'house', t('nav.home'), ''],
    [url('works'), 'layout-grid', t('nav.works'), 'works'],
    [url('blog'), 'newspaper', t('nav.blog'), 'blog'],
    [url('about'), 'user', t('nav.me'), 'about'],
    [url('contacts'), 'at-sign', t('nav.contacts'), 'contacts'],
    ['/cv/', 'file-text', t('nav.cv'), null],
  ];
  const n = items.length;
  // --ki — номер сверху (уходят сверху вниз), --ri — номер снизу (появляются от кнопки вверх)
  const root = h(`<nav class="m-nav" aria-label="${t('ui.menu')}" style="--stack-h:${n * ROW}px">
  <div class="m-sheet" aria-hidden="true"></div>
  <div class="m-stack" aria-hidden="true">
    ${items.map(([href, i, label, r], k) => `<a href="${href}"${r !== null ? ` data-r="${r}"` : ''} style="--ki:${k};--ri:${n - 1 - k}">${icon(i)}<span>${label}</span></a>`).join('')}
  </div>
  <div class="m-bar">
    <a class="btn m-write" href="${me.telegram}" target="_blank" rel="noopener">${icon('send')} ${t('ui.write')}</a>
    <a class="room" href="/homepage/" aria-label="${t('ui.room')}"></a>
    <div class="m-pill">
      <button class="icon-btn m-toggle" aria-label="${t('ui.menu')}" aria-expanded="false"><span class="swap"><span class="a">${icon('menu')}</span><span class="b">${icon('x')}</span></span></button>
    </div>
  </div>
</nav>`);
  document.body.append(root);
  const sheet = $('.m-sheet', root), stack = $('.m-stack', root), btn = $('.m-toggle', root);
  const links = $$('a', stack);
  const isOpen = () => document.body.classList.contains('m-open');

  // подсветка пункта под пальцем: тик звука и короткая отдача (вибрация есть только на Android)
  let hl = -1;
  const pick = (k) => {
    if (k === hl) return;
    links.forEach((a, i) => a.classList.toggle('hl', i === k));
    if (k >= 0) { play('hover'); navigator.vibrate?.(6); }
    hl = k;
  };
  const set = (open) => {
    document.body.classList.toggle('m-open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    stack.setAttribute('aria-hidden', String(!open));
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('on', open);
    if (!open) pick(-1);
  };
  // пункт по высоте пальца: строка стопки целиком, вместе с зазором; правее середины экрана
  const at = (x, y) => {
    if (x < innerWidth / 3) return -1;
    return links.findIndex((a) => { const r = a.getBoundingClientRect(); return y >= r.top - 4 && y <= r.bottom + 4; });
  };

  // жест «зажал и повёл»: палец остаётся за кнопкой (pointer capture), пока его не отпустят
  let g = null, skipClick = false;
  const startDrag = () => {
    if (!g || g.drag) return;
    g.drag = true;
    if (!isOpen()) { set(true); play('toggle'); }
  };
  btn.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    btn.setPointerCapture(e.pointerId);
    g = { x: e.clientX, y: e.clientY, drag: false };
    g.timer = setTimeout(startDrag, HOLD);
  });
  btn.addEventListener('pointermove', (e) => {
    if (!g) return;
    if (!g.drag && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) startDrag();
    if (g.drag) pick(at(e.clientX, e.clientY));
  });
  const end = (cancel) => {
    if (!g) return;
    clearTimeout(g.timer);
    if (g.drag) {
      skipClick = true; // click после жеста не должен тут же закрыть меню
      setTimeout(() => (skipClick = false), 400);
      if (!cancel && hl >= 0) { const a = links[hl]; set(false); a.click(); }
      else pick(-1); // отпустил мимо пунктов — стопка остаётся открытой, пункт можно нажать
    }
    g = null;
  };
  btn.addEventListener('pointerup', () => end(false));
  btn.addEventListener('pointercancel', () => end(true));
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('click', () => {
    if (skipClick) { skipClick = false; return; }
    set(!isOpen());
  });

  sheet.addEventListener('click', () => set(false));
  stack.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
  addEventListener('route', () => set(false));
  const mark = () => links.forEach((a) => a.classList.toggle('on', 'r' in a.dataset && a.dataset.r === current()));
  addEventListener('route', mark); mark();
  // линия под шапкой — только когда под ней уже есть прокрученный текст
  const sc = () => document.body.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', sc, { passive: true }); sc();
  return { close: () => set(false) };
}
