// reveal.js — blur-fade при появлении. Всё, что попало в экран одновременно (первый экран при загрузке,
// новая порция при прокрутке), появляется одной очередью сверху вниз, а не разом.
import { $$ } from '../core/env.js';
const STEP = 0.05, MAX = 0.7; // шаг очереди и предел задержки, с
const io = new IntersectionObserver((es) => es
  .filter((e) => e.isIntersecting)
  .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
  .forEach((e, i) => {
    e.target.style.setProperty('--d', `${Math.min(i * STEP, MAX)}s`);
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' });

export function reveal(root) {
  $$('.bf:not(.in)', root).forEach((el) => io.observe(el));
}
