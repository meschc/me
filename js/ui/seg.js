// seg.js — один переключатель-сегмент на весь сайт: фильтр работ (главная, все работы, кейс) и сортировка блога.
// Разметка — seg(), поведение — segMount(): белая плашка плавно, без пружины, едет под выбранную кнопку.
import { $, $$, reduce } from '../core/env.js';

// items: [{ id, title, n? }] — n показывается мелкой цифрой после названия
export const seg = (items, { label = '', active = items[0]?.id, cls = '' } = {}) =>
  `<div class="seg${cls ? ` ${cls}` : ''} bf" role="tablist" aria-label="${label}">${items.map((x) =>
    `<button role="tab" data-key="${x.id}" aria-selected="${x.id === active}"${x.id === active ? ' class="on"' : ''}>${x.title}${x.n != null ? `<em>${x.n}</em>` : ''}</button>`).join('')}<i aria-hidden="true"></i></div>`;

export function segMount(el, onPick) {
  if (!el) return;
  const pill = $(':scope > i', el), tabs = $$('button', el);
  const place = (b, instant) => {
    if (!b || !pill) return;
    pill.classList.toggle('still', Boolean(instant || reduce));
    pill.style.transform = `translateX(${b.offsetLeft}px)`;
    pill.style.width = `${b.offsetWidth}px`;
  };
  const current = () => tabs.find((b) => b.classList.contains('on')) || tabs[0];
  tabs.forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('on')) return;
    tabs.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
    place(b);
    // в узком экране сегмент листается вбок — выбранная кнопка должна быть видна
    if (el.scrollWidth > el.clientWidth) el.scrollTo({ left: b.offsetLeft - 24, behavior: reduce ? 'auto' : 'smooth' });
    onPick?.(b.dataset.key, b);
  }));
  requestAnimationFrame(() => place(current(), true));
  document.fonts?.ready.then(() => place(current(), true));
  addEventListener('resize', () => place(current(), true));
}
