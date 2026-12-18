// sky.js — ASCII-небо по погоде в Москве, как у unvalley.me (github.com/unvalley/ascii-sky), но своё и лёгкое:
// один канвас, знаки моноширинного шрифта, 15 кадров в секунду, никаких фильтров. Два места:
//   • справа вверху, под часами (panel) — вместо прежних облачков;
//   • полоса над подвалом на каждой странице (foot).
// Днём — по погоде: солнце, облака, дождь, снег, туман. Ночью — звёзды, луна и редкая падающая звезда.
// Всё серое, а «капелька цвета» — только солнце, часть звёзд и капель: акцентные токены сайта.
// Тип погоды приходит от weather.js событием 'weather' { kind, day }. Нет погоды — ночью звёзды, днём пусто.
// Для проверки: ?weather=clear|partly|overcast|fog|drizzle|rain|snow|storm и &night=1
import { reduce, fine } from '../core/env.js';

const CW = 7, CH = 12;                 // ячейка знака: ширина и высота в px
const FPS = 15;
const CLOUD = ' .:-=+*#%@';           // плотность облака, от края к середине
const EDGE = ".,'`-_~";               // рваный край облака
// солнце и луна: рисунки знаками, как в ASCII-арте
const SUN = ['   \\ | /   ', " '. .-. .' ", '-- (   ) --', " .' '-' '. ", '   / | \\   '];
const MOON = ['  _..._ ', ".'  .-' ", '/   /   ', '|  |    ', '\\   \\   ', " '._ '-.", "    `''`"];
const COVER = { clear: 0, partly: 0.34, overcast: 0.72, fog: 0.5, drizzle: 0.66, rain: 0.7, snow: 0.68, storm: 0.76 };

let now = null;
const subs = new Set();

// детерминированный шум: одна и та же ячейка всегда получает одно и то же число
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (v) => v * v * (3 - 2 * v);
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15;

const mskHour = () => +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Moscow' }).format(new Date());

export function initSky(panel) {
  const q = new URLSearchParams(location.search);
  if (q.get('weather')) now = { kind: q.get('weather'), day: q.get('night') !== '1' };
  else addEventListener('weather', (e) => { now = e.detail; subs.forEach((f) => f()); });
  if (panel && getComputedStyle(panel).display !== 'none') {
    const c = document.createElement('canvas');
    c.className = 'p-sky'; c.setAttribute('aria-hidden', 'true');
    panel.prepend(c);
    mount(c, { sun: [0.7, 12], band: [8, 18], area: panel });
  }
}

// полоса над подвалом: подвал перерисовывается с каждой страницей, канвас вместе с ним
export function footSky(root) {
  const c = root.querySelector('.foot-sky');
  if (c) mount(c, { sun: [0.78, 5], band: [0, 10], area: root });
}

function mount(c, { sun: [sxK, syRow], band: [b0, b1], area }) {
  const x = c.getContext('2d');
  const dpr = Math.min(2, devicePixelRatio || 1);
  let cols = 0, rows = 0, ink = '#999', warm = '#f90', star = '#fc0', drop = '#29f', moon = '#bbb';
  let mx = -99, my = -99, visible = true, raf = 0, last = 0, t = Math.random() * 100;
  let parts = [], meteor = null;

  const fit = () => {
    const r = c.getBoundingClientRect();
    c.width = r.width * dpr; c.height = r.height * dpr;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.font = '10px "Medeo Mono", ui-monospace, monospace'; x.textBaseline = 'top';
    cols = Math.ceil(r.width / CW); rows = Math.ceil(r.height / CH);
    seed();
  };
  const paint = () => {
    const cs = getComputedStyle(document.documentElement), v = (n) => cs.getPropertyValue(n).trim();
    ink = v('--ink-3'); moon = v('--ink-2'); drop = v('--blue');
    warm = `hsl(${v('--tag-orange')})`; star = `hsl(${v('--tag-yellow')})`;
  };
  // осадки — частицы в координатах сетки
  const seed = () => {
    const k = now?.kind;
    const n = k === 'snow' ? cols * rows * 0.05 : /rain|storm/.test(k) ? cols * rows * 0.06 : k === 'drizzle' ? cols * rows * 0.035 : 0;
    parts = Array.from({ length: Math.round(n) }, () => ({ i: Math.random() * cols, j: Math.random() * rows, v: 0.6 + Math.random() * 0.6, ph: Math.random() * 6.28, c: Math.random() < 0.18 }));
  };

  const glyph = (ch, i, j, col, a) => { x.globalAlpha = Math.max(0, Math.min(1, a)); x.fillStyle = col; x.fillText(ch, i * CW, j * CH); };

  function draw() {
    x.clearRect(0, 0, cols * CW, rows * CH);
    const day = now ? now.day : (() => { const h = mskHour(); return h >= 8 && h < 17; })();
    const kind = now?.kind || 'clear';
    if (!now && day) return; // без погоды днём не выдумываем небо
    const cover = COVER[kind] ?? 0;
    // солнце или луна — маленький рисунок знаками; у солнца цветной только круг, лучи серые и дышат
    const orb = new Map();
    if (cover < 0.6) {
      const art = day ? SUN : MOON, ci = Math.round(cols * sxK - art[0].length / 2), cj = Math.round(syRow - art.length / 2);
      const pulse = 0.55 + 0.3 * Math.sin(t * 1.3);
      art.forEach((line, dj) => [...line].forEach((ch, di) => {
        if (ch === ' ') return;
        const ring = day && '()-.\'`_'.includes(ch) && dj > 0 && dj < art.length - 1 && di > 2 && di < line.length - 3;
        orb.set((cj + dj) * cols + ci + di, day ? (ring ? [ch, warm, 0.95] : [ch, ink, pulse]) : [ch, moon, 0.85]);
      }));
    }
    const wind = t * 0.22;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      // курсор раздувает облака: точка выборки шума отъезжает от него
      let si = i, sj = j;
      const dm = Math.hypot(i - mx, (j - my) * 1.7);
      if (dm < 7) { const k = (7 - dm) * 0.45 / (dm || 1); si += (i - mx) * k; sj += (j - my) * k; }
      // облака: шум по сетке; ячейка выше, чем шире, поэтому по вертикали шаг крупнее
      if (cover) {
        // облака живут в своей полосе и к её краям редеют — получаются отдельные клубы, а не сплошная лента
        const env = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (j - b0) / (b1 - b0)))));
        let n = fbm(si * 0.1 - wind, sj * 0.3 + 7.3) - (1 - env) * 0.4;
        if (kind === 'fog') n = n * 0.5 + (Math.sin(sj * 0.9 + si * 0.05 + t * 0.6) * 0.5 + 0.5) * 0.5;
        const d = (n - (1 - cover)) / cover;
        if (d > 0) {
          const edge = d < 0.16;
          const ch = kind === 'fog' ? '~-=~'[Math.floor(hash(i, j) * 4)] : edge ? EDGE[Math.floor(hash(i, j + 3) * EDGE.length)] : CLOUD[Math.min(CLOUD.length - 1, 1 + Math.floor(d * (CLOUD.length - 1)))];
          const flash = kind === 'storm' && Math.sin(t * 0.9) > 0.985 ? 0.35 : 0;
          glyph(ch, i, j, d > 0.35 ? moon : ink, 0.55 + d * 0.6 + flash);
          continue;
        }
      }
      const o = orb.get(j * cols + i);
      if (o) { glyph(o[0], i, j, o[1], o[2]); continue; }
      if (!day) {
        // звёзды мерцают, примерно каждая шестая — тёплая
        const h = hash(i * 1.3, j * 2.7);
        if (h < 0.045) {
          const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + h * 900);
          glyph('.·+*'[Math.floor(tw * 3.99)], i, j, h < 0.008 ? star : ink, 0.35 + tw * 0.6);
        }
      }
    }
    // падающая звезда ночью при ясном небе: хвост из трёх знаков
    if (!day && cover < 0.5 && !reduce) {
      if (!meteor && Math.random() < 0.004) meteor = { i: Math.random() * cols * 0.6, j: Math.random() * rows * 0.3, life: 0 };
      if (meteor) {
        meteor.life += 1; meteor.i += 1.6; meteor.j += 0.5;
        ['*', '-', '-', '.'].forEach((ch, k) => glyph(ch, Math.round(meteor.i - k * 1.4), Math.round(meteor.j - k * 0.45), k ? ink : star, 0.9 - k * 0.2));
        if (meteor.life > 18 || meteor.i > cols) meteor = null;
      }
    }
    // осадки поверх облаков
    for (const p of parts) {
      const snow = kind === 'snow';
      p.j += snow ? p.v * 0.12 : p.v * 0.55;
      p.i += snow ? Math.sin(t + p.ph) * 0.06 : -0.12;
      const d = Math.hypot(p.i - mx, (p.j - my) * 1.7);
      if (d < 4) p.i += (p.i - mx) / (d || 1) * 0.5;
      if (p.j > rows) { p.j = -1; p.i = Math.random() * cols; }
      if (p.i < 0) p.i += cols;
      glyph(snow ? '*+.'[Math.floor(p.ph) % 3] : kind === 'drizzle' ? "'" : '/', Math.round(p.i), Math.round(p.j), p.c ? drop : ink, snow ? 0.8 : 0.6);
    }
    x.globalAlpha = 1;
  }

  function loop(ts) {
    raf = 0;
    if (!c.isConnected) return stop();
    if (!visible || document.hidden) return;
    if (ts - last >= 1000 / FPS) { last = ts; t += 1 / FPS; draw(); }
    raf = requestAnimationFrame(loop);
  }
  const run = () => { if (!raf && !reduce && c.isConnected) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(([e]) => { if (!c.isConnected) return stop(); visible = e.isIntersecting; if (visible) run(); });
  const ro = new ResizeObserver(() => { fit(); draw(); });
  const mo = new MutationObserver(() => { paint(); draw(); });
  const vis = () => run();
  const sub = () => { if (!c.isConnected) return stop(); seed(); draw(); run(); };
  const move = (e) => { const r = c.getBoundingClientRect(); mx = (e.clientX - r.left) / CW; my = (e.clientY - r.top) / CH; };
  const leave = () => { mx = my = -99; };
  function stop() {
    cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); mo.disconnect(); subs.delete(sub);
    document.removeEventListener('visibilitychange', vis);
    area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', leave);
  }
  paint(); fit();
  io.observe(c); ro.observe(c);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.addEventListener('visibilitychange', vis);
  subs.add(sub);
  if (fine) { area.addEventListener('pointermove', move); area.addEventListener('pointerleave', leave); }
  // шрифт мог ещё не загрузиться: перерисовать, когда загрузится
  document.fonts?.ready.then(() => { if (c.isConnected) { fit(); draw(); } });
  draw(); run();
}
