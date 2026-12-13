// ascii.js — заглушка «Виджеты»: ASCII-рябь вокруг курсора
import { $$, reduce } from '../core/env.js';
export function ascii(root) {
  $$('canvas[data-ascii]', root).forEach((c) => {
    const x = c.getContext('2d');
    let w = 0, hh = 0, mx = 0.5, my = 0.5, tx = 0.5, ty = 0.5, t = 0;
    const fit = () => { const r = c.getBoundingClientRect(); w = r.width; hh = r.height; c.width = w * 2; c.height = hh * 2; x.setTransform(2, 0, 0, 2, 0, 0); x.font = '11px "Medeo Mono", monospace'; x.textBaseline = 'top'; };
    fit(); new ResizeObserver(fit).observe(c);
    c.parentElement.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; });
    c.parentElement.addEventListener('pointerleave', () => { tx = 0.5; ty = 0.5; });
    const S = ' ·:+*#';
    const f = () => {
      if (!c.isConnected) return;
      mx += (tx - mx) * 0.08; my += (ty - my) * 0.08;
      x.clearRect(0, 0, w, hh);
      for (let yy = 0; yy < hh; yy += 13) for (let xx = 0; xx < w; xx += 8) {
        const v = Math.sin(Math.hypot(xx - mx * w, (yy - my * hh) * 1.15) * 0.06 - t * 2.4) * 0.5 + 0.5;
        const ch = S[Math.floor(v * v * S.length) % S.length];
        if (ch === ' ') continue;
        x.fillStyle = `rgba(233,233,234,${0.1 + v * 0.3})`; x.fillText(ch, xx, yy);
      }
      t += 0.016;
      if (!reduce) requestAnimationFrame(f);
    };
    f();
  });
}
