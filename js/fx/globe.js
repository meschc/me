// globe.js — наведи на «Россия, Таиланд, ЮАР» ([data-globe]): под строкой всплывает объёмный глобус из точек,
// он медленно покачивается, а страны, где были клиенты, отмечены синими точками с пульсом.
// Точки суши — assets/land-dots.json (scripts/land-dots.mjs).
import { t } from '../i18n.js';

const PINS = [[55.75, 37.62, 'ru'], [13.75, 100.5, 'th'], [-33.92, 18.42, 'za']];
const R = Math.PI / 180, SIZE = 200;
let dots = [], loading = null, box, cv, ctx, raf = 0, t0 = 0, on = false;

const load = () => (loading ??= fetch('/assets/land-dots.json').then((r) => r.json()).then((d) => { dots = d; }).catch(() => {}));

function draw(now) {
  const time = (now - t0) / 1000;
  const lon0 = 58 + Math.sin(time * 0.35) * 28, lat0 = 8 + Math.sin(time * 0.23) * 6;
  const s = SIZE / 2 - 6, c = SIZE / 2;
  const sl = Math.sin(lat0 * R), cl = Math.cos(lat0 * R);
  const proj = (lat, lon) => {
    const p = lat * R, l = (lon - lon0) * R, cp = Math.cos(p);
    const z = sl * Math.sin(p) + cl * cp * Math.cos(l);
    return [c + s * cp * Math.sin(l), c - s * (cl * Math.sin(p) - sl * cp * Math.cos(l)), z];
  };
  const dark = document.documentElement.dataset.theme === 'dark';
  ctx.clearRect(0, 0, SIZE, SIZE);
  const g = ctx.createRadialGradient(c - s * 0.35, c - s * 0.4, s * 0.1, c, c, s);
  g.addColorStop(0, dark ? 'rgba(34,145,255,.16)' : 'rgba(34,145,255,.07)'); g.addColorStop(1, 'rgba(34,145,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, s, 0, 7); ctx.fill();
  ctx.strokeStyle = dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.08)'; ctx.lineWidth = 1; ctx.stroke();
  const ink = dark ? '255,255,255' : '20,20,20';
  for (let i = 0; i < dots.length; i += 2) {
    const [x, y, z] = proj(dots[i], dots[i + 1]);
    if (z <= 0) continue;
    ctx.fillStyle = `rgba(${ink},${(0.12 + z * 0.5).toFixed(2)})`;
    ctx.fillRect(x - 0.9, y - 0.9, 1.8, 1.8);
  }
  for (const [lat, lon] of PINS) {
    const [x, y, z] = proj(lat, lon);
    if (z <= 0) continue;
    const k = (time * 0.9 + lon / 50) % 1;
    ctx.fillStyle = `rgba(34,145,255,${(0.35 * (1 - k)).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, y, 3 + k * 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#2291ff'; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill();
    ctx.strokeStyle = dark ? '#111' : '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  if (on) raf = requestAnimationFrame(draw);
}

export function initGlobe() {
  box = document.createElement('div'); box.className = 'globe'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<canvas width="${SIZE * 2}" height="${SIZE * 2}"></canvas><div class="globe-cap"></div>`;
  document.body.append(box);
  cv = box.querySelector('canvas'); ctx = cv.getContext('2d'); ctx.scale(2, 2);
  const show = async (el) => {
    await load();
    if (!dots.length) return;
    box.querySelector('.globe-cap').textContent = t('ui.globe');
    const r = el.getBoundingClientRect();
    box.style.left = `${Math.min(innerWidth - SIZE - 24, Math.max(8, r.left + r.width / 2 - SIZE / 2 - 8))}px`;
    const below = r.bottom + SIZE + 60 < innerHeight;
    box.style.top = `${below ? r.bottom + 8 : r.top - SIZE - 52}px`;
    if (!on) { on = true; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
    box.classList.add('on');
  };
  const hide = () => { on = false; box.classList.remove('on'); };
  document.addEventListener('pointerover', (e) => { const el = e.target.closest?.('[data-globe]'); if (el) show(el); });
  document.addEventListener('pointerout', (e) => { const el = e.target.closest?.('[data-globe]'); if (el && !el.contains(e.relatedTarget)) hide(); });
  document.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-globe]')) show(e.target); });
  document.addEventListener('focusout', (e) => { if (e.target.matches?.('[data-globe]')) hide(); });
  addEventListener('route', hide); addEventListener('scroll', hide, { passive: true });
}
