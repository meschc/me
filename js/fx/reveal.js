// reveal.js — правило сайта: любой элемент появляется из блюра, дочерние — с небольшой задержкой.
// Всё, что попало в экран одновременно (первый экран, новая порция при прокрутке), появляется одной очередью
// сверху вниз. Размечать новые блоки руками не нужно, reveal() делает это сам:
//  - блок экрана (прямой потомок #view, .case или [data-stagger]) получает .bf;
//  - в списке (LISTS) каждый пункт появляется сам, когда доходит до экрана: длинный список не мутнеет целиком;
//  - в составном блоке (KIDS) дети догоняют родителя с шагом 45 мс (css/base.css, .kids).
// Появление — CSS-анимация, а не transition: свои переходы элементов (фон, наведение) она не глушит.
import { $$ } from '../core/env.js';
const STEP = 0.05, MAX = 0.7; // шаг очереди и предел задержки, с
const KIDS_MAX = 10; // дальше десятого ребёнка задержка не растёт
const BLOCKS = '#view>*, .case>*, [data-stagger]>*';
const LISTS = '.post-list, .cards, .wgrid, .posters, .pcal-list, .slides, .cmps';
const KIDS = '.case-id, .case-h, .me-head>div, .sh, .btns, .inline, .foot, .post-nav, .post-foot, .rows';
const SKIP = `script, style, template, .case-toc, ${LISTS}`;

// в сборке страниц (node, scripts/build.mjs) наблюдателя нет: там ничего не появляется
const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((es) => es
  .filter((e) => e.isIntersecting)
  .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
  .forEach((e, i) => {
    e.target.style.setProperty('--d', `${Math.min(i * STEP, MAX)}s`);
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' });

// появление отыграло (или его перебила своя анимация элемента) — помечаем .seen, и больше оно не повторится
const SEEN = '.bf.in, .bf.in.kids>*, .bf.in>.kids>*';
if (io) ['animationend', 'animationcancel'].forEach((ev) => document.addEventListener(ev, (e) => {
  if (e.animationName === 'bf-in' && e.target.matches?.(SEEN)) e.target.classList.add('seen');
}, true));

// блок без анимации внутри получает .bf; блок, внутри которого уже есть .bf, остаётся обёрткой
function mark(root) {
  $$(BLOCKS, root).forEach((el) => { if (!el.matches(SKIP) && !el.querySelector('.bf')) el.classList.add('bf'); });
  $$(LISTS, root).forEach((list) => {
    list.classList.remove('bf');
    [...list.children].forEach((el) => el.classList.add('bf'));
  });
  $$(KIDS, root).forEach((el) => {
    el.classList.add('kids');
    [...el.children].forEach((c, i) => c.style.setProperty('--ki', Math.min(i, KIDS_MAX)));
  });
}

export function reveal(root) {
  if (!root || !io) return;
  mark(root);
  $$('.bf:not(.in)', root).forEach((el) => io.observe(el));
}

// новые пункты списка («Показать ещё», сортировка) появляются очередью, а не разом
export function revealNew(items) {
  items.forEach((el, i) => {
    el.classList.remove('in', 'seen'); el.classList.add('bf');
    el.style.setProperty('--d', `${Math.min(i * STEP, MAX)}s`);
  });
  requestAnimationFrame(() => requestAnimationFrame(() => items.forEach((el) => el.classList.add('in'))));
}
