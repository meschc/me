// field.js — сетка активности как магнитное поле: квадратики вокруг курсора разом расходятся от него и растут,
// как под линзой; чем ближе — тем сильнее (гауссов спад, радиус ~3 клетки), а не по одному под курсором.
// Пишем только transform и только тем клеткам, что в поле или только что из него вышли: дёшево и на 700 клетках.
import { fine, reduce } from '../core/env.js';

const R = 30;      // радиус поля, px
const PUSH = 0.6;  // насколько клетка отходит от курсора (доля расстояния)
const GROW = 0.45; // насколько растёт клетка прямо под курсором

export function field(grid) {
  if (!fine || reduce || grid.dataset.field) return;
  grid.dataset.field = '1';
  let cells = [], hot = new Set(), mx = 0, my = 0, raf = 0;
  const measure = () => {
    cells = [...grid.children].map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  };
  const frame = () => {
    raf = 0;
    const next = new Set();
    for (const c of cells) {
      const dx = mx - c.x, dy = my - c.y;
      if (Math.abs(dx) > R * 2.2 || Math.abs(dy) > R * 2.2) continue;
      const f = Math.exp(-(dx * dx + dy * dy) / (R * R));
      if (f < 0.03) continue;
      c.el.style.transform = `translate(${(-dx * PUSH * f).toFixed(2)}px,${(-dy * PUSH * f).toFixed(2)}px) scale(${(1 + GROW * f).toFixed(3)})`;
      c.el.style.zIndex = Math.round(f * 10) + 1;
      next.add(c);
    }
    hot.forEach((c) => { if (!next.has(c)) { c.el.style.transform = ''; c.el.style.zIndex = ''; } });
    hot = next;
  };
  grid.addEventListener('pointerenter', measure);
  grid.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(frame); });
  grid.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); raf = 0; hot.forEach((c) => { c.el.style.transform = ''; c.el.style.zIndex = ''; }); hot.clear(); });
  // сетка могла уехать (прокрутка страницы или ленты): пересчитать центры
  addEventListener('scroll', () => { if (hot.size) measure(); }, { passive: true });
  grid.parentElement.addEventListener('scroll', measure, { passive: true });
}
