// skypick.js — «Повелитель погоды»: плашка снизу с выбором погоды для ASCII-неба (sky.js).
// Открывается жестом: долистал до подвала — ничего; тянешь дальше «с напряжением» — плашка выезжает снизу
// вслед за пальцем или колесом и на пороге защёлкивается. Не дотянул — уезжает обратно.
// Закрывается прокруткой вверх, Esc или кликом мимо. Первое закрытие — звезда 'weather' (stars.js).
import { $, reduce } from '../core/env.js';
import { t } from '../i18n.js';
import { seg, segMount } from '../ui/seg.js';
import { setSkyWeather, skyWeather } from './sky.js';
import { award } from './stars.js';

const KINDS = ['auto', 'clear', 'overcast', 'snow', 'rain'];
const WHEEL = 420;   // сколько «докрутить» колесом сверх низа страницы, px
const TOUCH = 110;   // сколько оттянуть пальцем, px
const SETTLE = 350;  // первая докрутка до низа не считается: сначала страница должна постоять внизу, мс

export function initSkyPick() {
  const box = document.createElement('div');
  box.className = 'sky-pick pop';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', t('sky.title'));
  const draw = () => {
    box.innerHTML = `<span>${t('sky.title')}</span>${seg(KINDS.map((k) => ({ id: k, title: t(`sky.${k}`) })), { label: t('sky.title'), active: skyWeather() || 'auto' })}`;
    const el = $('.seg', box);
    el.classList.remove('bf'); // плашка вне #view: появление из блюра (reveal.js) её не размечает
    segMount(el, (k) => setSkyWeather(k === 'auto' ? '' : k));
  };
  draw();
  document.body.append(box);
  // короткая страница стоит внизу сразу
  const now0 = () => (innerHeight >= document.documentElement.scrollHeight - 2 ? performance.now() : 0);

  let open = false, pull = 0, bottomSince = now0(), lastY = scrollY, idle = 0, touchY = null;
  const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const show = (p) => { box.style.setProperty('--pull', p.toFixed(3)); box.classList.toggle('pulling', p > 0 && !open); };
  const openIt = () => {
    if (open) return;
    open = true; pull = 0; show(0);
    draw();
    box.classList.add('on');
  };
  // звезда — когда плашка закрылась: тост встаёт на то же место внизу и не должен её перекрывать
  const close = () => { if (!open) return; open = false; box.classList.remove('on'); setTimeout(() => award('weather'), 300); };
  const relax = () => { clearTimeout(idle); idle = setTimeout(() => { pull = 0; show(0); }, 260); };
  const tug = (d, need) => {
    if (open || !atBottom() || performance.now() - bottomSince < SETTLE) return;
    pull = Math.max(0, pull + d);
    if (pull >= need) openIt(); else { show(reduce ? 0 : pull / need); relax(); }
  };

  addEventListener('scroll', () => {
    if (atBottom()) { if (!bottomSince) bottomSince = performance.now(); } else bottomSince = 0;
    if (open && scrollY < lastY - 40) close();
    if (scrollY < lastY) { pull = 0; show(0); }
    lastY = scrollY;
  }, { passive: true });
  addEventListener('wheel', (e) => { if (e.deltaY > 0) tug(e.deltaY, WHEEL); else if (open && e.deltaY < -20) close(); }, { passive: true });
  addEventListener('touchstart', (e) => { touchY = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (touchY == null) return;
    const y = e.touches[0].clientY, d = touchY - y;
    touchY = y;
    if (d > 0) tug(d, TOUCH);
  }, { passive: true });
  addEventListener('touchend', () => { touchY = null; if (!open) relax(); }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  addEventListener('pointerdown', (e) => { if (open && !box.contains(e.target)) close(); });
}
