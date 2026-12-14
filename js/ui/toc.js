// toc.js — оглавление кейса: стоит слева от текста, закреплено; полоска бежит к текущей главе на пружине
import { $, $$, h, reduce } from '../core/env.js';
import { t } from '../i18n.js';
import { Spring } from '../core/spring.js';

export function toc(host, sections) {
  if (!host || !sections.length) return () => {};
  const nav = h(`<nav class="toc" aria-label="${t('ui.toc')}"><span class="toc-track"></span><span class="toc-bar"></span>
    ${sections.map((s) => `<a class="bf" href="#${s.id}">${s.title}</a>`).join('')}</nav>`);
  host.append(nav);
  const bar = $('.toc-bar', nav), links = $$('a', nav);
  const by = new Spring(0, { k: 220, c: 26, onUpdate: (x) => (bar.style.transform = `translateY(${x}px)`) });
  const bh = new Spring(0, { k: 220, c: 26, onUpdate: (x) => (bar.style.height = x + 'px') });
  let first = true;
  const mark = (a) => {
    links.forEach((l) => l.classList.toggle('on', l === a));
    const y = a.offsetTop + 4, hh = a.offsetHeight - 8;
    first ? (by.set(y), bh.set(hh)) : (by.to(y), bh.to(hh));
    first = false;
  };
  links.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById(a.hash.slice(1))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));
  requestAnimationFrame(() => links[0] && mark(links[0]));
  return (id) => { const a = links.find((l) => l.hash === '#' + id); a && mark(a); };
}
