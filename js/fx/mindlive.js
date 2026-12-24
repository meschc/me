// mindlive.js — живые схемы в кейсе «Мысль»: по одной от каждого из восьми движков, рисуют сами движки Мысли
// с create.kirmesch.ru. Блок [data-mind] в content/<язык>/mind.md: внутри картинка, она остаётся, если движки не загрузились.
import { $$, reduce } from '../core/env.js';
import { t, lang } from '../i18n.js';
import { icon } from '../icons.js';

const HOME = 'https://create.kirmesch.ru/mind/';
// [id понятия в Мысли, движок, параметры] — как в её каталоге (mind/data/terms.json); названия — works.mind.live.<id>
const SET = [
  ['hilbert', 'curves', { mode: 'hilbert' }],
  ['pythagoras', 'fractals', { mode: 'pythagoras' }],
  ['life', 'automata', { mode: 'life', pattern: 'gun' }],
  ['galton', 'particles', { mode: 'galton' }],
  ['lissajous', 'waves', { mode: 'lissajous', a: 3, b: 2 }],
  ['lorenz', 'chaos', { mode: 'lorenz' }],
  ['tsp', 'graphs', { mode: 'tsp' }],
  ['golden', 'symbol', { mode: 'golden' }],
];

export function mindLive(root) {
  $$('[data-mind]', root).forEach((box) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); start(box); } }, { rootMargin: '500px' });
    io.observe(box);
  });
}

async function start(box) {
  let M, hashStr;
  try { [M, { hashStr }] = await Promise.all([import(`${HOME}js/engines/index.js`), import(`${HOME}js/core/rng.js`)]); } catch { return; }
  if (!box.isConnected) return;

  const grid = document.createElement('div');
  grid.className = 'mind-grid';
  grid.innerHTML = SET.map(([id]) => `<a href="${HOME}${lang === 'en' ? 'en/' : ''}${id}/" target="_blank" rel="noopener"><canvas aria-hidden="true"></canvas><span>${t(`works.mind.live.${id}`)}${icon('arrow-up-right')}</span></a>`).join('');
  const items = $$('a', grid).map((a, i) => {
    const [id, engine, params] = SET[i];
    return { a, cv: a.querySelector('canvas'), v: M.createVisual(engine, params, hashStr(id)), on: false };
  });

  let colors;
  const paint = () => { const s = getComputedStyle(box); colors = { ink: s.getPropertyValue('--ink').trim(), paper: s.getPropertyValue('--bg').trim() }; };
  const draw = (it) => {
    const n = Math.round(it.cv.clientWidth * Math.min(devicePixelRatio || 1, 2));
    if (!n) return;
    if (it.cv.width !== n) it.cv.width = it.cv.height = n;
    const c = it.cv.getContext('2d');
    c.clearRect(0, 0, n, n);
    M.drawVisual(c, it.v, 0, 0, n, colors, { frame: false });
  };

  try {
    paint();
    // первый кадр — уже нарисованная схема, а не пустой холст
    items.forEach((it) => { for (let k = 0; k < (reduce ? 900 : 240); k++) it.v.engine.step(it.v.state, 1 / 60); });
    box.replaceChildren(grid);
    items.forEach(draw);
  } catch { return; }

  const theme = new MutationObserver(() => { paint(); items.forEach(draw); });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (reduce) return;

  let raf = 0, last = 0;
  const loop = (now) => {
    raf = 0;
    if (!box.isConnected) { io.disconnect(); theme.disconnect(); return; } // ушли на другую страницу
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const live = items.filter((it) => it.on);
    live.forEach((it) => { it.v.engine.step(it.v.state, dt); draw(it); });
    if (live.length) raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver((list) => {
    list.forEach((e) => { items.find((it) => it.a === e.target).on = e.isIntersecting; });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  });
  items.forEach((it) => io.observe(it.a));
}
