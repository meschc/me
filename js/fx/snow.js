// snow.js — тихая погода под блоком «Москва»: снег, дождь или плывущие облака, гаснет книзу.
// Тип приходит от weather.js событием 'weather'; если погода не загрузилась — ничего не рисуем.
// Для проверки: ?weather=rain | snow | cloud | none
import { reduce, fine } from '../core/env.js';

export function initSnow(panel) {
  if (!panel || reduce) return;
  const c = document.createElement('canvas');
  c.className = 'p-sky';
  c.setAttribute('aria-hidden', 'true');
  panel.prepend(c);
  const x = c.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  let w = 0, hh = 0, kind = 'none', parts = [], mx = -999, my = -999, raf = 0;

  const fit = () => { const r = c.getBoundingClientRect(); w = r.width; hh = r.height; c.width = w * dpr; c.height = hh * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); };
  new ResizeObserver(fit).observe(c);
  fit();

  const make = (top) => kind === 'cloud'
    ? { x: top ? Math.random() * w : -90, y: 12 + Math.random() * 90, v: 0.05 + Math.random() * 0.07, rx: 40 + Math.random() * 40, ry: 12 + Math.random() * 8, a: 0.05 + Math.random() * 0.05, ph: 0, dx: 0 }
    : kind === 'rain'
    ? { x: Math.random() * w, y: top ? Math.random() * hh : -10, v: 2.6 + Math.random() * 1.4, l: 6 + Math.random() * 6, a: 0.12 + Math.random() * 0.16, ph: 0, dx: 0 }
    : { x: Math.random() * w, y: top ? Math.random() * hh : -4, v: 0.25 + Math.random() * 0.35, r: 0.8 + Math.random() * 1.3, a: 0.25 + Math.random() * 0.35, ph: Math.random() * 6.28, dx: 0 };

  const start = (k) => {
    kind = k;
    parts = k === 'none' ? [] : Array.from({ length: k === 'rain' ? 36 : k === 'cloud' ? 4 : 34 }, () => make(true));
    cancelAnimationFrame(raf);
    if (parts.length) raf = requestAnimationFrame(f);
    else x.clearRect(0, 0, w, hh);
  };

  if (fine) {
    panel.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    panel.addEventListener('pointerleave', () => { mx = my = -999; });
  }

  let t = 0;
  function f() {
    if (document.hidden) { raf = requestAnimationFrame(f); return; }
    t += 0.016;
    x.clearRect(0, 0, w, hh);
    for (const p of parts) {
      // курсор мягко расталкивает частицы
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < 46) p.dx += ((p.x - mx) / (d || 1)) * 0.35;
      p.dx *= 0.92;
      if (kind === 'cloud') {
        p.x += p.v;
        const g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.rx);
        g.addColorStop(0, `rgba(140,150,165,${p.a})`); g.addColorStop(1, 'rgba(140,150,165,0)');
        x.fillStyle = g; x.beginPath(); x.ellipse(p.x, p.y, p.rx, p.ry * 2, 0, 0, 6.283); x.fill();
        if (p.x - p.rx > w) Object.assign(p, make(false));
        continue;
      }
      if (kind === 'rain') {
        p.y += p.v; p.x += p.dx - 0.4;
        const fade = 1 - p.y / hh;
        x.strokeStyle = `rgba(110,140,175,${p.a * fade})`; x.lineWidth = 1;
        x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + 1.6, p.y - p.l); x.stroke();
      } else {
        p.y += p.v; p.x += Math.sin(t * 0.9 + p.ph) * 0.18 + p.dx;
        const fade = 1 - p.y / hh;
        x.fillStyle = `rgba(150,160,175,${p.a * fade})`;
        x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
      }
      if (p.y > hh || p.x < -10 || p.x > w + 10) Object.assign(p, make(false));
    }
    raf = requestAnimationFrame(f);
  }

  const forced = new URLSearchParams(location.search).get('weather');
  if (forced) { start(forced); return; }
  addEventListener('weather', (e) => start(e.detail.kind));
}
