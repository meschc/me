// peek.js — наведи на ссылку с [data-peek]: превью летит за курсором на пружинах
import { $, fine } from '../core/env.js';
import { Spring } from '../core/spring.js';
export function initPeek() {
  const el = $('.peek');
  if (!el || !fine) return;
  const p = { x: 0, y: 0, s: 0.9 };
  const ap = () => (el.style.transform = `translate(${p.x}px,${p.y}px) scale(${p.s})`);
  const sx = new Spring(0, { k: 200, c: 22, onUpdate: (v) => { p.x = v; ap(); } });
  const sy = new Spring(0, { k: 200, c: 22, onUpdate: (v) => { p.y = v; ap(); } });
  const ss = new Spring(0.9, { k: 300, c: 20, onUpdate: (v) => { p.s = v; ap(); } });
  const X = (e) => Math.min(e.clientX + 16, innerWidth - 256);
  let cur = null;
  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest('[data-peek]');
    if (!a || a === cur) return;
    cur = a;
    $('img', el).src = a.dataset.peek; $('div', el).textContent = a.dataset.note || '';
    el.classList.toggle('tall', 'peekTall' in a.dataset);
    sx.set(X(e)); sy.set(e.clientY + 18); ss.set(0.9); ss.to(1); el.classList.add('on');
  });
  document.addEventListener('pointermove', (e) => { if (cur) { sx.to(X(e)); sy.to(e.clientY + 18); } });
  document.addEventListener('pointerout', (e) => {
    if (cur && !cur.contains(e.relatedTarget)) { cur = null; el.classList.remove('on'); ss.to(0.9); }
  });
}
