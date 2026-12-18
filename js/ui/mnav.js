// mnav.js — мобильное меню: снизу «Написать» и кнопка меню (язык и тема — в шапке сверху).
// По кнопке пункты раскрываются веером на 90° вокруг крестика: от «вверх» до «влево», подписи снаружи дуги.
// Два способа: тап — веер открыт, жми пункт; зажать кнопку и провести палец к пункту — отпустил, перешёл.
import { $, $$, h } from '../core/env.js';
import { icon } from '../icons.js';
import { me } from '../data.js';
import { current, url } from '../router.js';
import { t } from '../i18n.js';
import { play } from '../fx/sound.js';

// геометрия веера: углы от 90° (вверх) до 180° (влево); радиус — чтобы между значками 52 px был зазор ~10 px,
// на узком телефоне (320) чуть меньше, чтобы левая подпись не упиралась в край; подписи на 48 px дальше значков
const FROM = 90, TO = 180;
const R_ICON = Math.min(196, Math.max(160, innerWidth - 130)), R_LABEL = R_ICON + 48;
const HOLD = 220; // мс: столько держать кнопку, чтобы веер открылся под пальцем
const DEAD = 44;  // px: ближе к центру кнопки пункт не выбирается — палец ещё на крестике

export function createMobileNav() {
  const items = [
    [url(''), 'house', t('nav.home'), ''],
    [url('works'), 'layout-grid', t('nav.works'), 'works'],
    [url('blog'), 'newspaper', t('nav.blog'), 'blog'],
    [url('about'), 'user', t('nav.me'), 'about'],
    [url('contacts'), 'at-sign', t('nav.contacts'), 'contacts'],
    ['/cv/', 'file-text', t('nav.cv'), null],
  ];
  const step = (TO - FROM) / (items.length - 1);
  const ang = items.map((_, i) => FROM + i * step);
  const pos = (a, r) => { const d = (a * Math.PI) / 180; return [Math.round(Math.cos(d) * r), Math.round(-Math.sin(d) * r)]; };

  const root = h(`<div class="m-nav">
  <div class="m-sheet" aria-hidden="true"></div>
  <nav class="m-fan" aria-hidden="true">
    ${items.map(([href, i, label, r], k) => {
      const [x, y] = pos(ang[k], R_ICON), [lx, ly] = pos(ang[k], R_LABEL);
      return `<a href="${href}"${r !== null ? ` data-r="${r}"` : ''} style="--x:${x}px;--y:${y}px;--lx:${lx - x}px;--ly:${ly - y}px;--ki:${k}"><i>${icon(i)}</i><span>${label}</span></a>`;
    }).join('')}
  </nav>
  <div class="m-bar">
    <a class="btn m-write" href="${me.telegram}" target="_blank" rel="noopener">${icon('send')} ${t('ui.write')}</a>
    <div class="m-pill">
      <button class="icon-btn m-toggle" aria-label="${t('ui.menu')}" aria-expanded="false"><span class="swap"><span class="a">${icon('menu')}</span><span class="b">${icon('x')}</span></span></button>
    </div>
  </div>
</div>`);
  document.body.append(root);
  const sheet = $('.m-sheet', root), fan = $('.m-fan', root), btn = $('.m-toggle', root);
  const links = $$('a', fan);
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
    fan.setAttribute('aria-hidden', String(!open));
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('on', open);
    if (!open) pick(-1);
  };
  // какой пункт ближе к пальцу по углу; центр — середина кнопки
  const at = (x, y) => {
    const b = btn.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const dx = x - cx, dy = cy - y;
    if (Math.hypot(dx, dy) < DEAD) return -1;
    let a = (Math.atan2(dy, dx) * 180) / Math.PI; if (a < -45) a += 360;
    if (a < FROM - step || a > TO + step) return -1;
    let best = 0;
    ang.forEach((v, i) => { if (Math.abs(v - a) < Math.abs(ang[best] - a)) best = i; });
    return best;
  };

  // жест «зажал и провёл»: палец остаётся за кнопкой (pointer capture), пока его не отпустят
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
      skipClick = true; // click после жеста не должен тут же закрыть веер
      setTimeout(() => (skipClick = false), 400);
      if (!cancel && hl >= 0) { const a = links[hl]; set(false); a.click(); }
      else pick(-1); // отпустил мимо пунктов — веер остаётся открытым, пункт можно нажать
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
  fan.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); btn.focus(); } });
  addEventListener('route', () => set(false));
  const mark = () => links.forEach((a) => a.classList.toggle('on', 'r' in a.dataset && a.dataset.r === current()));
  addEventListener('route', mark); mark();
  // линия под шапкой — только когда под ней уже есть прокрученный текст
  const sc = () => document.body.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', sc, { passive: true }); sc();
  return { close: () => set(false) };
}
