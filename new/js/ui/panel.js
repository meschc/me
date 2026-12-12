// panel.js — правая колонка тихая: часы и ссылки статичны, а в кейсе под ними появляется оглавление
import { $, $$, h, reduce } from '../core/env.js';
import { Spring } from '../core/spring.js';

export function createPanel(root) {
  const body = $('.panel-body', root);

  const swap = (html) => {
    $$('.panel-view', body).forEach((v) => { v.classList.add('out'); setTimeout(() => v.remove(), reduce ? 0 : 240); });
    if (!html) return null;
    const next = h(`<div class="panel-view">${html}</div>`);
    body.append(next);
    return next;
  };

  // оглавление кейса: полоска бежит к текущей главе на пружине
  function showToc(sections) {
    const v = swap(`<p class="p-label">Содержание</p><nav class="toc" aria-label="Содержание"><span class="toc-track"></span><span class="toc-bar"></span>
      ${sections.map((s) => `<a href="#${s.id}">${s.title}</a>`).join('')}</nav>`);
    const nav = $('.toc', v), bar = $('.toc-bar', nav), links = $$('a', nav);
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

  return { showToc, clear: () => swap('') };
}
