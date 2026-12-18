// mnav.js — мобильное меню: снизу «Написать» и кнопка меню (язык и тема — в шапке сверху).
// По кнопке пункты раскрываются веером на 45°: каждый — капсула со значком и подписью, повёрнутая по своему лучу
// (наклон от 0° до 45°, текст читается без поворота головы), значок снаружи, подпись к центру веера.
// Жидкий слой: подложки капсул, кнопки и капли под пальцем склеивает SVG-фильтр, поэтому капсулы
// вытягиваются из кнопки каплями, а капсула под пальцем тянется за ним. Текст и значки лежат слоем выше, чёткие.
// Тап — веер открыт, жми пункт. Зажать кнопку и повести к пункту — отпустил, перешёл.
import { $, $$, h } from '../core/env.js';
import { icon } from '../icons.js';
import { me } from '../data.js';
import { current, url } from '../router.js';
import { t } from '../i18n.js';
import { play } from '../fx/sound.js';

// геометрия: центр веера P вынесен вправо за экран (PX, PY от центра кнопки), лучи от 135° до 180° (влево).
// На шаге 9° капсулы толщиной 36 px не слипаются (зазор ≥ 11 px, больше, чем склеивает фильтр) только если начинаются не ближе R_IN к центру веера —
// поэтому центр и уехал за край: так веер узкий, а капсулы всё равно над кнопкой и на экране
const FROM = 135, TO = 180, PX = 150, PY = -46, R_IN = 300, R_OUT = 414, R_BTN = 26;
const HOLD = 220; // мс: столько держать кнопку, чтобы веер открылся под пальцем
const DEAD = 40;  // px: ближе к центру кнопки пункт не выбирается — палец ещё на крестике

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

  // центр капсулы k относительно центра кнопки и её наклон
  const ray = (k) => {
    const d = (ang[k] * Math.PI) / 180, r = (R_IN + R_OUT) / 2;
    return `--x:${Math.round(PX + Math.cos(d) * r)}px;--y:${Math.round(PY - Math.sin(d) * r)}px;--rot:${180 - ang[k]}deg;--ki:${k}`;
  };
  const root = h(`<div class="m-nav" style="--len:${R_OUT - R_IN}px">
  <svg class="m-defs" aria-hidden="true"><filter id="m-goo" x="-10%" y="-10%" width="120%" height="120%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b"/>
    <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10" result="g"/>
    <feComposite in="SourceGraphic" in2="g" operator="over"/>
  </filter></svg>
  <div class="m-sheet" aria-hidden="true"></div>
  <div class="m-liquid" aria-hidden="true"><i class="m-core"></i><i class="m-drop"></i>${items.map((_, k) => `<i class="m-cap" style="${ray(k)}"></i>`).join('')}</div>
  <nav class="m-fan" aria-hidden="true">
    ${items.map(([href, i, label, r], k) => `<a class="m-cap" href="${href}"${r !== null ? ` data-r="${r}"` : ''} style="${ray(k)}">${icon(i)}<span>${label}</span></a>`).join('')}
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
  const drop = $('.m-drop', root), caps = $$('.m-liquid .m-cap', root);
  const links = $$('a', fan);
  const isOpen = () => document.body.classList.contains('m-open');

  // капля под пальцем — через переменные, движение делает CSS
  const dropAt = (dx, dy, on) => {
    drop.style.setProperty('--dx', `${dx}px`); drop.style.setProperty('--dy', `${dy}px`);
    drop.classList.toggle('on', on);
  };

  // подсветка пункта под пальцем: тик звука и короткая отдача (вибрация есть только на Android)
  let hl = -1;
  const pick = (k) => {
    if (k === hl) return;
    [links, caps].forEach((l) => l.forEach((a, i) => a.classList.toggle('hl', i === k)));
    if (k >= 0) { play('hover'); navigator.vibrate?.(6); }
    hl = k;
  };
  const set = (open) => {
    document.body.classList.toggle('m-open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    fan.setAttribute('aria-hidden', String(!open));
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('on', open);
    if (!open) { pick(-1); dropAt(0, 0, false); }
  };
  // вектор от центра кнопки к пальцу
  const vec = (x, y) => { const b = btn.getBoundingClientRect(); return [x - (b.left + b.width / 2), y - (b.top + b.height / 2)]; };
  // какой пункт ближе к пальцу по углу из центра веера; на самой кнопке — ничего
  const at = (dx, dy) => {
    if (Math.hypot(dx, dy) < DEAD) return -1;
    let a = (Math.atan2(PY - dy, dx - PX) * 180) / Math.PI; if (a < -45) a += 360;
    if (a < FROM - step || a > TO + step) return -1;
    let best = 0;
    ang.forEach((v, i) => { if (Math.abs(v - a) < Math.abs(ang[best] - a)) best = i; });
    return best;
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
    const [dx, dy] = vec(e.clientX, e.clientY), d = Math.hypot(dx, dy);
    if (!g.drag && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) startDrag();
    if (!g.drag) return;
    dropAt(dx, dy, d > R_BTN);
    pick(at(dx, dy));
  });
  const end = (cancel) => {
    if (!g) return;
    clearTimeout(g.timer);
    if (g.drag) {
      skipClick = true; // click после жеста не должен тут же закрыть веер
      setTimeout(() => (skipClick = false), 400);
      if (!cancel && hl >= 0) { const a = links[hl]; set(false); a.click(); }
      else { pick(-1); dropAt(0, 0, false); } // мимо пунктов — капля втягивается, веер остаётся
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
