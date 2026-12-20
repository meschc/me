// works.js — переключатель вида работ (список / полный) и смена кадров в полном виде
import { $, $$, fine, reduce, ms } from '../core/env.js';
import { segMount } from '../ui/seg.js';
import { revealNew } from './reveal.js';

const KEY = 'works-view';

export function works(root) {
  const box = $('.views', root);
  if (!box) return;
  const btns = $$('[data-view]', $('.view-tg', root));
  // на странице всех работ вид по умолчанию — блоки, и выбор там хранится отдельно
  const key = root.querySelector('.works.wide') ? `${KEY}-wide` : KEY;
  const set = (v, anim) => {
    btns.forEach((b) => b.classList.toggle('on', b.dataset.view === v));
    if (anim && !reduce) {
      box.classList.add('swapping');
      setTimeout(() => { box.dataset.view = v; box.classList.remove('swapping'); }, ms('--t-fast'));
    } else box.dataset.view = v;
    localStorage.setItem(key, v);
  };
  set(localStorage.getItem(key) || box.dataset.view);
  btns.forEach((b) => b.addEventListener('click', () => set(b.dataset.view, true)));

  // фильтр по типу (общий сегмент js/ui/seg.js): «Все» — текущие работы без архива, архив — своей вкладкой
  // на главной в «Всех» лишние работы ([data-cut]) скрыты до «Показать ещё»; кнопка только во «Всех»
  const items = $$('.wl-row, .work', box);
  const more = $('[data-more-works]', root), moreBox = more?.parentElement;
  let open = false, kind = 'all';
  more?.addEventListener('click', () => {
    open = true; moreBox.hidden = true;
    const next = items.filter((el) => el.hasAttribute('data-cut'));
    next.forEach((el) => { el.hidden = false; });
    revealNew(next);
  });
  segMount($('.seg.kinds', root), (k) => {
    kind = k;
    const apply = () => {
      items.forEach((el) => { el.hidden = k === 'all' ? el.dataset.kind === 'archive' || (!open && el.hasAttribute('data-cut')) : el.dataset.kind !== k; });
      if (moreBox) moreBox.hidden = open || kind !== 'all';
      $$('.bf', box).forEach((el) => !el.hidden && el.classList.add('in'));
    };
    if (reduce) return apply();
    box.classList.add('swapping');
    setTimeout(() => { apply(); box.classList.remove('swapping'); }, ms('--t-fast'));
  });

  // полный вид: кадры сменяются сами, когда работа на экране, и быстрее под курсором
  $$('[data-cycle]', root).forEach((m) => {
    const imgs = $$('img', m), dots = $$('.dots i', m);
    if (imgs.length < 2) return;
    let i = 0, t = 0, fast = false, seen = false;
    const show = (k) => { i = k % imgs.length; imgs.forEach((im, j) => im.classList.toggle('on', j === i)); dots.forEach((d, j) => d.classList.toggle('on', j === i)); };
    const loop = () => { clearTimeout(t); if (!seen || reduce) return; t = setTimeout(() => { show(i + 1); loop(); }, fast ? 1100 : 3200); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; loop(); }, { threshold: 0.5 }).observe(m);
    if (fine) {
      m.addEventListener('pointerenter', () => { fast = true; show(i + 1); loop(); });
      m.addEventListener('pointerleave', () => { fast = false; loop(); });
    }
  });
}
