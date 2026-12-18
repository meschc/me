// globe.js — наведи на страну в строке «Россия, Таиланд, ЮАР» ([data-globe="ru|th|za"]): под строкой всплывает
// объёмный глобус из точек и поворачивается к этой стране, её метка крупнее и подписана. Между странами глобус
// плавно доворачивается, без наведения на конкретную — медленно покачивается.
// Точки суши — assets/land-dots.json (scripts/land-dots.mjs).
import { t } from '../i18n.js';

const PINS = { ru: [55.75, 37.62], th: [13.75, 100.5], za: [-33.92, 18.42] };
const HOME = [8, 58];
const R = Math.PI / 180, SIZE = 200;
let dots = [], loading = null, box, cap, ctx, raf = 0, t0 = 0, on = false, focus = null;
const view = { lat: HOME[0], lon: HOME[1] };

const load = () => (loading ??= fetch('/assets/land-dots.json').then((r) => r.json()).then((d) => { dots = d; }).catch(() => {}));

function draw(now) {
  const time = (now - t0) / 1000;
  // цель: выбранная страна или покачивание вокруг «дома»; доворачиваем плавно
  const [tl, tn] = focus ? PINS[focus] : [HOME[0] + Math.sin(time * 0.23) * 6, HOME[1] + Math.sin(time * 0.35) * 28];
  view.lat += (tl - view.lat) * 0.08; view.lon += (tn - view.lon) * 0.08;
  const s = SIZE / 2 - 6, c = SIZE / 2;
  const sl = Math.sin(view.lat * R), cl = Math.cos(view.lat * R);
  const proj = (lat, lon) => {
    const p = lat * R, l = (lon - view.lon) * R, cp = Math.cos(p);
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
  for (const [id, [lat, lon]] of Object.entries(PINS)) {
    const [x, y, z] = proj(lat, lon);
    if (z <= 0) continue;
    const big = id === focus, dim = focus && !big;
    const k = (time * 0.9 + lon / 50) % 1;
    ctx.fillStyle = `rgba(34,145,255,${((dim ? 0.15 : 0.35) * (1 - k)).toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, y, (big ? 5 : 3) + k * (big ? 14 : 9), 0, 7); ctx.fill();
    ctx.globalAlpha = dim ? 0.45 : 1;
    ctx.fillStyle = '#2291ff'; ctx.beginPath(); ctx.arc(x, y, big ? 4.6 : 3.2, 0, 7); ctx.fill();
    ctx.strokeStyle = dark ? '#111' : '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (on) raf = requestAnimationFrame(draw);
}

export function initGlobe() {
  box = document.createElement('div'); box.className = 'globe pop'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<canvas width="${SIZE * 2}" height="${SIZE * 2}"></canvas><div class="globe-cap"></div>`;
  document.body.append(box);
  cap = box.querySelector('.globe-cap'); ctx = box.querySelector('canvas').getContext('2d'); ctx.scale(2, 2);
  let row = null;
  const show = async (el) => {
    await load();
    if (!dots.length) return;
    focus = PINS[el.dataset.globe] ? el.dataset.globe : null;
    cap.textContent = focus ? t(`ui.countries.${focus}`) : t('ui.globe');
    // глобус встаёт под той страной, на которую навели, и переезжает за курсором
    if (row !== el || !on) {
      row = el;
      const r = el.getBoundingClientRect(), w = box.offsetWidth;
      box.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2))}px`;
      const below = r.bottom + w + 60 < innerHeight;
      box.style.top = `${below ? r.bottom + 8 : r.top - box.offsetHeight - 8}px`;
    }
    if (!on) { on = true; t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
    box.classList.add('on');
  };
  const hide = () => { on = false; row = null; box.classList.remove('on'); };
  // уход со страны на соседнюю не прячет глобус: прячем, только когда курсор ушёл из строки
  document.addEventListener('pointerover', (e) => { const el = e.target.closest?.('[data-globe]'); if (el) show(el); });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest?.('[data-globe]');
    if (!el) return;
    const next = e.relatedTarget?.closest?.('[data-globe]');
    if (!next) setTimeout(() => { if (!document.querySelector('[data-globe]:hover')) hide(); }, 120);
  });
  document.addEventListener('focusin', (e) => { if (e.target.matches?.('[data-globe]')) show(e.target); });
  document.addEventListener('focusout', (e) => { if (e.target.matches?.('[data-globe]')) hide(); });
  addEventListener('route', hide); addEventListener('scroll', hide, { passive: true });
}
