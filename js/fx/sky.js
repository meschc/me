// sky.js — ASCII-небо по картинам Моне (движок unvalley/ascii-sky, js/sky/). Два места:
//   • полоса во всю ширину внизу каждой страницы (.sky-foot в index.html) — страница перетекает в небо;
//   • угол справа вверху, за часами (.p-sky, только когда видна правая колонка).
// Погода — от weather.js (событие 'weather' { kind }): ясно и переменная облачность — ясное небо,
// остальное — пасмурное. Снег и дождь падают поверх, и только при пасмурном небе. Тема сайта: светлая — день, тёмная — ночь.
// Погоду можно выбрать руками — плашка «Повелитель погоды» (js/fx/skypick.js): выбор хранится в localStorage 'sky', «Авто» его стирает.
// Для проверки: ?weather=clear|overcast|snow|rain|storm.
import { reduce } from '../core/env.js';

// небо не мешает показу страницы: движок и картины грузятся после неё, и только когда место неба рядом с экраном
const calm = new Promise((ok) => {
  const go = () => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 2000 }) : setTimeout(ok, 200));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
});
const near = (box) => new Promise((ok) => new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ok(); } }, { rootMargin: '500px' }).observe(box));

const GRAY = new Set(['overcast', 'fog', 'drizzle', 'rain', 'snow', 'storm']);
const FALLS = new Set(['snow', 'rain', 'drizzle', 'storm']);
const q = new URLSearchParams(location.search);
const KEY = 'sky';
let real = '';                      // погода в Москве от weather.js
let picked = (() => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } })();
let weather = q.get('weather') || picked;
let update = () => {};

// выбранная руками погода ('' — авто, по Москве)
export const skyWeather = () => picked;
export function setSkyWeather(kind) {
  picked = kind;
  try { kind ? localStorage.setItem(KEY, kind) : localStorage.removeItem(KEY); } catch { /* приватный режим */ }
  weather = picked || real;
  update();
}

const dark = () => document.documentElement.dataset.theme === 'dark';
const look = () => {
  const kind = GRAY.has(weather) ? 'overcast' : 'clear';
  const theme = kind === 'overcast' ? (dark() ? 'overcastNight' : 'overcast') : dark() ? 'dark' : 'light';
  return { kind, theme };
};

export function initSky() {
  const places = [];
  const foot = document.querySelector('.sky-foot');
  if (foot) places.push(foot);
  const panel = document.querySelector('.panel');
  if (panel && getComputedStyle(panel).display !== 'none') {
    const box = document.createElement('div');
    box.className = 'p-sky';
    box.setAttribute('aria-hidden', 'true');
    panel.prepend(box);
    places.push(box);
  }
  if (!places.length) return;
  const skies = places.map((box) => place(box));
  let was = '';
  update = () => {
    const now = look();
    const key = `${now.kind}/${now.theme}`;
    if (key !== was) { was = key; skies.forEach((s) => s.show(now)); }
    skies.forEach((s) => s.fall.paint());
  };
  new MutationObserver(update).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  addEventListener('weather', (e) => { real = e.detail.kind; if (!q.get('weather') && !picked) { weather = real; update(); } });
  update();
}

// одно место неба: канвас движка + слой осадков. Смена погоды или темы — новый канвас поверх старого,
// старый гаснет, когда новый нарисовал первый кадр (без мигания пустотой)
function place(box) {
  let current = null, want = null, mountSky = null;
  const fall = precipitation(box);
  const draw = ({ kind, theme }) => {
    const c = document.createElement('canvas');
    c.className = 'sky-c';
    box.insertBefore(c, fall.canvas);
    const old = current;
    const sky = mountSky(c, { kind, theme });
    current = { c, sky };
    sky.ready.then(() => requestAnimationFrame(() => {
      c.classList.add('on');
      if (old) { old.c.classList.remove('on'); setTimeout(() => { old.sky.stop(); old.c.remove(); }, 600); }
    })).catch(() => c.remove());
  };
  // пока движок не загружен, запоминаем только последнюю погоду и тему
  const show = (now) => { want = now; if (mountSky) draw(now); };
  Promise.all([near(box), calm]).then(() => import('../sky/index.js')).then((m) => { mountSky = m.mountSky; if (want) draw(want); }).catch(() => {});
  return { show, fall };
}

// осадки: знаки падают поверх неба. Без снега и дождя слой пустой и не крутится
function precipitation(box) {
  const c = document.createElement('canvas');
  c.className = 'sky-fall';
  box.append(c);
  const x = c.getContext('2d');
  let w = 0, h = 0, dpr = 1, raf = 0, last = 0, seen = false, parts = [];
  const active = () => FALLS.has(weather);
  const fit = () => {
    const r = c.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    w = r.width; h = r.height;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    parts = [];
  };
  const frame = (dt) => {
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    if (!active()) return;
    const snow = weather === 'snow', night = dark();
    const want = Math.round((w * h) / (snow ? 1600 : 1200));
    while (parts.length < want) parts.push({ x: Math.random() * w, y: Math.random() * h, z: 0.4 + Math.random() * 0.6, p: Math.random() * 6 });
    x.font = '500 11px ui-monospace, "SF Mono", Menlo, monospace';
    x.textBaseline = 'top';
    for (const s of parts) {
      if (snow) { s.y += dt * 22 * s.z; s.x += Math.sin(s.p + s.y * 0.03) * dt * 10; }
      else { s.y += dt * 260 * s.z; s.x -= dt * 50 * s.z; }
      if (s.y > h) { s.y = -10; s.x = Math.random() * w; }
      if (s.x < -10) s.x += w + 10;
      if (snow) x.fillStyle = night ? `rgba(235,240,255,${0.35 + s.z * 0.6})` : `rgba(64,72,86,${0.45 + s.z * 0.5})`;
      else x.fillStyle = night ? `rgba(160,180,240,${0.25 + s.z * 0.4})` : `rgba(90,104,130,${0.25 + s.z * 0.35})`;
      x.fillText(snow ? (s.z > 0.75 ? '*' : s.z > 0.55 ? '+' : '.') : '/', s.x, s.y);
    }
  };
  const loop = (ts) => {
    raf = requestAnimationFrame(loop);
    if (ts - last < 1000 / 30) return;
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
    last = ts;
    frame(dt);
  };
  const paint = () => {
    cancelAnimationFrame(raf); raf = 0; last = 0;
    if (!seen) return;
    if (!w) fit();
    if (active() && !reduce) raf = requestAnimationFrame(loop); else frame(0.5);
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; paint(); }).observe(c);
  new ResizeObserver(() => { fit(); paint(); }).observe(c);
  return { paint, canvas: c };
}
