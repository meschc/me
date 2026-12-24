// cmp.js — «было и стало»: два кадра друг на друге, граница едет за пальцем или курсором. Один компонент на весь сайт:
// страница работы (compare в data.js) и текст кейса (блок «:::compare» в md.js). Стили — .cmp в css/case.css
import { icon } from '../icons.js';
import { forPhone } from './pic.js';
import { $$, reduce } from '../core/env.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// labels: { before, after, both } — подписи из словаря, их передаёт экран; phone — вертикальный кадр телефона
export const cmp = ({ before, after, alt, labels: l, phone = false }) => `<div class="cmp${phone ? ' phone-cut' : ''}" data-cmp><img src="${esc(after)}"${forPhone(after)} alt="${esc(`${l.after}: ${alt}`)}" loading="lazy" draggable="false"><div class="cmp-before"><img src="${esc(before)}"${forPhone(before)} alt="${esc(`${l.before}: ${alt}`)}" loading="lazy" draggable="false"></div><span class="cmp-tag a">${l.before}</span><span class="cmp-tag b">${l.after}</span><span class="cmp-line" aria-hidden="true"><i>${icon('chevrons-left-right')}</i></span><input type="range" min="0" max="100" value="50" aria-label="${esc(`${l.both}: ${alt}`)}"></div>`;

export const cmpFig = (html, caption = '') => `<figure class="cmp-fig bf">${html}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;

const set = (c, p) => { c.classList.remove('hint'); c.style.setProperty('--p', `${p}%`); };

// одна пара обработчиков на страницу. Палец двигает границу только вбок: вертикальный жест остаётся прокруткой (touch-action: pan-y)
export function initCmp() {
  let drag = null, x0 = 0, y0 = 0, side = false;
  const move = (e) => {
    const r = drag.getBoundingClientRect(), p = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
    drag.querySelector('input').value = p;
    set(drag, p.toFixed(2));
  };
  document.addEventListener('pointerdown', (e) => {
    drag = e.button ? null : e.target.closest('[data-cmp]');
    if (!drag) return;
    drag.setPointerCapture(e.pointerId);
    [x0, y0, side] = [e.clientX, e.clientY, e.pointerType === 'mouse'];
    if (side) move(e);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = Math.abs(e.clientX - x0);
    side ||= dx > 6 && dx > Math.abs(e.clientY - y0);
    if (side) move(e);
  });
  document.addEventListener('pointerup', (e) => { if (drag) move(e); drag = null; });
  document.addEventListener('pointercancel', () => { drag = null; });
  // клавиатура: стрелки двигают невидимый range
  document.addEventListener('input', (e) => { const c = e.target.closest('[data-cmp]'); if (c) set(c, e.target.value); });
}

// первый раз на экране граница коротко качается — видно, что её можно двигать
export function cmpHint(root) {
  if (reduce) return;
  const io = new IntersectionObserver((list) => list.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.add('hint');
    e.target.addEventListener('animationend', () => e.target.classList.remove('hint'), { once: true });
  }), { threshold: 0.7 });
  $$('[data-cmp]', root).forEach((c) => io.observe(c));
}
