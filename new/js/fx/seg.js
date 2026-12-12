// seg.js — сегменты с пилюлей на пружине (фильтр работ)
import { $, $$, fontsReady } from '../core/env.js';
import { Spring } from '../core/spring.js';
export function seg(el, onPick) {
  const pill = $('i', el), btns = $$('button', el);
  const px = new Spring(0, { k: 280, c: 28, onUpdate: (v) => (pill.style.transform = `translateX(${v}px)`) });
  const pw = new Spring(0, { k: 280, c: 28, onUpdate: (v) => (pill.style.width = v + 'px') });
  let cur = btns[0];
  const move = (b, now) => (now ? (px.set(b.offsetLeft), pw.set(b.offsetWidth)) : (px.to(b.offsetLeft), pw.to(b.offsetWidth)));
  btns.forEach((b) => {
    b.addEventListener('mouseenter', () => move(b));
    b.addEventListener('click', () => {
      cur = b; btns.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      move(b); onPick(b.dataset.kind);
    });
  });
  el.addEventListener('mouseleave', () => move(cur));
  fontsReady().then(() => move(cur, true));
}
