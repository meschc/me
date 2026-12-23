// video.js — ролики [data-clip]: играют сами, пока видны на экране, вне экрана стоят.
// «Меньше движения» — не запускаем: остаётся постер, в кейсе ролик можно включить кнопкой.
import { $$, reduce } from '../core/env.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';

export function video(root) {
  const all = $$('[data-clip]', root);
  if (!all.length) return () => {};
  const held = new WeakSet(reduce ? all : []); // остановлены человеком или настройкой
  const start = (v) => { if (!v.src) v.src = v.dataset.src; v.muted = true; v.play().catch(() => {}); };
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting && !held.has(v)) start(v); else v.pause();
  }), { threshold: 0.25 });
  all.forEach((v) => {
    io.observe(v);
    const b = v.parentElement.querySelector('[data-clip-b]');
    if (!b) return;
    const draw = () => { b.innerHTML = icon(held.has(v) ? 'play' : 'pause'); b.setAttribute('aria-label', t(held.has(v) ? 'ui.resume' : 'ui.pause')); };
    const flip = () => { if (held.has(v)) { held.delete(v); start(v); } else { held.add(v); v.pause(); } draw(); };
    b.addEventListener('click', flip);
    v.addEventListener('click', flip);
    draw();
  });
  return () => { io.disconnect(); all.forEach((v) => v.pause()); };
}
