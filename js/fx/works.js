// works.js — переключатель вида работ (список / полный) и смена кадров в полном виде
import { $, $$, fine, reduce } from '../core/env.js';

const KEY = 'works-view';

export function works(root) {
  const box = $('.views', root);
  if (!box) return;
  const btns = $$('[data-view]', $('.view-tg', root));
  const set = (v, anim) => {
    btns.forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    if (anim && !reduce) {
      box.classList.add('swapping');
      setTimeout(() => { box.dataset.view = v; box.classList.remove('swapping'); }, 180);
    } else box.dataset.view = v;
    localStorage.setItem(KEY, v);
  };
  set(localStorage.getItem(KEY) || 'list');
  btns.forEach((b) => b.addEventListener('click', () => set(b.dataset.view, true)));

  // полный вид: кадры сменяются сами, когда работа на экране, и быстрее под курсором
  $$('[data-cycle]', root).forEach((m) => {
    const imgs = $$('img', m), dots = $$('.dots i', m);
    if (imgs.length < 2) return;
    let i = 0, t = 0, fast = false, seen = false;
    const show = (k) => { i = k % imgs.length; imgs.forEach((im, j) => im.classList.toggle('on', j === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i)); };
    const loop = () => { clearTimeout(t); if (!seen || reduce) return; t = setTimeout(() => { show(i + 1); loop(); }, fast ? 1100 : 3200); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; loop(); }, { threshold: 0.5 }).observe(m);
    if (fine) {
      m.addEventListener('pointerenter', () => { fast = true; show(i + 1); loop(); });
      m.addEventListener('pointerleave', () => { fast = false; loop(); });
    }
  });
}
