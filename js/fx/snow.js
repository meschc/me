// snow.js — тихая погода под блоком «Москва»: снег, дождь или плывущие облака, гаснет книзу.
// Всё рисуется линией в 1.5 px, как значки погоды рядом с часами.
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

  // облако — тот же контур, что у значка Lucide «cloud»
  const CLOUD = new Path2D('M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z');
  const make = (top) => kind === 'cloud'
    ? { x: top ? Math.random() * w : -60, y: 110 + Math.random() * 90, v: 0.06 + Math.random() * 0.08, s: 1.3 + Math.random() * 1.1, a: 0.28 + Math.random() * 0.22, ph: Math.random() * 6.28, dx: 0 }
    : kind === 'rain'
    ? { x: Math.random() * w, y: top ? Math.random() * hh : -10, v: 2.6 + Math.random() * 1.4, l: 6 + Math.random() * 6, a: 0.12 + Math.random() * 0.16, ph: 0, dx: 0 }
    : { x: Math.random() * w, y: top ? Math.random() * hh : -4, v: 0.25 + Math.random() * 0.35, r: 0.8 + Math.random() * 1.3, a: 0.25 + Math.random() * 0.35, ph: Math.random() * 6.28, dx: 0 };

  const start = (k) => {
    kind = k;
    parts = k === 'none' ? [] : Array.from({ length: k === 'rain' ? 36 : k === 'cloud' ? 3 : 26 }, () => make(true));
    // облака: под часами и разнесены по ширине и высоте, чтобы не наезжали друг на друга
    if (k === 'cloud') parts.forEach((p, i) => { p.x = (i + 0.3) * w / 3; p.y = 110 + i * 34; p.v = 0.08; });
    cancelAnimationFrame(raf);
    if (parts.length) raf = requestAnimationFrame(f);
    else x.clearRect(0, 0, w, hh);
  };

  if (fine) {
    panel.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; });
    panel.addEventListener('pointerleave', () => { mx = my = -999; });
  }

  let t = 0, bg = '#fff';
  const paint = () => { bg = getComputedStyle(document.body).backgroundColor || '#fff'; };
  paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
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
        // проявляется у левого края, гаснет у правого и книзу — без обрезанных краёв
        const edge = Math.min(1, (p.x + 40) / 80, (w - p.x) / 80) * (1 - p.y / hh);
        x.save();
        x.translate(p.x, p.y + Math.sin(t * 0.4 + p.ph) * 2);
        x.scale(p.s, p.s);
        x.lineWidth = 1.5 / p.s; x.lineJoin = 'round';
        x.strokeStyle = `rgba(150,160,175,${Math.max(0, p.a * edge)})`;
        // заливка фоном: если облака всё же сойдутся, верхнее закроет нижнее, линии не перекрестятся
        x.globalAlpha = Math.max(0, Math.min(1, edge)); x.fillStyle = bg; x.fill(CLOUD); x.globalAlpha = 1;
        x.stroke(CLOUD);
        x.restore();
        if (p.x > w + 10) Object.assign(p, make(false));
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
        // снежинка — три штриха, как точки-снежинки в значке «cloud-snow», только крупнее
        const k = p.r * 1.8;
        x.strokeStyle = `rgba(160,170,185,${p.a * fade})`; x.lineWidth = 1; x.lineCap = 'round';
        x.beginPath();
        for (let i = 0; i < 3; i++) { const an = t * 0.3 + p.ph + i * 1.047; x.moveTo(p.x - Math.cos(an) * k, p.y - Math.sin(an) * k); x.lineTo(p.x + Math.cos(an) * k, p.y + Math.sin(an) * k); }
        x.stroke();
      }
      if (p.y > hh || p.x < -10 || p.x > w + 10) Object.assign(p, make(false));
    }
    raf = requestAnimationFrame(f);
  }

  const forced = new URLSearchParams(location.search).get('weather');
  if (forced) { start(forced); return; }
  addEventListener('weather', (e) => start(e.detail.kind));
}
