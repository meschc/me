// magnetic.js — теги тянутся за курсором и пружинят обратно
import { $$, fine } from '../core/env.js';
import { spring2d } from '../core/spring.js';
export function magnetic(root) {
  if (!fine) return;
  $$('.tag', root).forEach((t) => {
    const s = spring2d(t, { k: 220, c: 14 });
    t.addEventListener('pointermove', (e) => { const r = t.getBoundingClientRect(); s.x.to((e.clientX - r.left - r.width / 2) * 0.35); s.y.to((e.clientY - r.top - r.height / 2) * 0.45); });
    t.addEventListener('pointerleave', () => { s.x.to(0); s.y.to(0); });
  });
}
