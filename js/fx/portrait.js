// portrait.js — фото, которое «размазывается» за курсором: строки сдвигаются по скорости мыши и пружинят обратно
import { fine, reduce } from '../core/env.js';

export function portrait(canvas, src) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const S = canvas.clientWidth || 96;
  canvas.width = canvas.height = S * dpr;
  const N = 48, rowH = (S * dpr) / N;
  const rows = Array.from({ length: N }, () => ({ x: 0, v: 0, t: 0 }));
  const img = new Image();
  let raf = 0, lastX = null, lastY = 0;

  const draw = () => {
    const W = S * dpr;
    ctx.clearRect(0, 0, W, W);
    const ih = img.naturalHeight, iw = img.naturalWidth;
    for (let i = 0; i < N; i++) {
      const r = rows[i], sy = (i / N) * ih, sh = ih / N, dy = i * rowH;
      // шлейф: два бледных отпечатка между исходным местом и сдвигом
      if (Math.abs(r.x) > 0.5) {
        ctx.globalAlpha = 0.18; ctx.drawImage(img, 0, sy, iw, sh, r.x * 0.35, dy, W, rowH + 0.5);
        ctx.globalAlpha = 0.32; ctx.drawImage(img, 0, sy, iw, sh, r.x * 0.7, dy, W, rowH + 0.5);
      }
      ctx.globalAlpha = 1; ctx.drawImage(img, 0, sy, iw, sh, r.x, dy, W, rowH + 0.5);
    }
  };
  const step = () => {
    let moving = false;
    for (const r of rows) {
      r.v += (r.t - r.x) * 0.16; r.v *= 0.74; r.x += r.v; r.t *= 0.86;
      if (Math.abs(r.v) > 0.05 || Math.abs(r.x) > 0.05) moving = true;
    }
    draw();
    raf = moving ? requestAnimationFrame(step) : 0;
  };
  const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(step); };

  img.onload = () => {
    draw();
    // при появлении фото один раз «проезжает» слева
    if (!reduce) { rows.forEach((r, i) => (r.x = -S * dpr * 0.5 * Math.sin((i / N) * Math.PI))); kick(); }
  };
  img.src = src;

  if (!fine) return;
  const area = canvas.closest('[data-portrait-area]') || canvas;
  area.addEventListener('pointermove', (e) => {
    const b = canvas.getBoundingClientRect();
    if (lastX === null) { lastX = e.clientX; lastY = e.clientY; return; }
    const vx = (e.clientX - lastX) * dpr, py = ((e.clientY - b.top) / b.height) * N;
    lastX = e.clientX; lastY = e.clientY;
    rows.forEach((r, i) => { const f = Math.exp(-((i - py) ** 2) / 60); r.t += vx * 1.6 * f; });
    kick();
  });
  area.addEventListener('pointerleave', () => { lastX = null; });
}
