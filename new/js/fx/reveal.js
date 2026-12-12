// reveal.js — blur-fade при появлении, внутри [data-stagger] по очереди
import { $$ } from '../core/env.js';
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -6% 0px' });

export function reveal(root) {
  $$('[data-stagger]', root).forEach((g) => $$('.bf', g).forEach((el, i) => el.style.setProperty('--d', i * 0.06 + 's')));
  $$('.bf', root).forEach((el) => io.observe(el));
}
