// panel.js — правая панель: карточка текущей работы или оглавление кейса. Содержимое меняется с blur-fade.
import { $, $$, h, reduce } from '../core/env.js';
import { Spring } from '../core/spring.js';
import { icon } from '../icons.js';
import { works } from '../data.js';

export function createPanel(root, { go }) {
  const body = $('.panel-body', root);
  let current = '';

  const swap = (html, key) => {
    if (key === current) return;
    current = key;
    const next = h(`<div class="panel-view">${html}</div>`);
    const prev = $('.panel-view', body);
    if (prev && !reduce) {
      prev.classList.add('out');
      prev.addEventListener('animationend', () => prev.remove(), { once: true });
      setTimeout(() => prev.remove(), 400);
    } else prev?.remove();
    body.append(next);
    return next;
  };

  const thumbs = (w) => {
    const list = w.shots || (w.img ? [w.img] : []);
    if (!list.length) return '<div class="p-thumbs"><div class="p-thumb dark"></div></div>';
    return `<div class="p-thumbs">${list.map((s, i) => `<img class="p-thumb${i ? '' : ' on'}" src="${s}" alt="" loading="lazy">`).join('')}</div>`;
  };

  function showWork(id) {
    const i = works.findIndex((w) => w.id === id), w = works[i];
    if (!w) return;
    const prev = works[(i - 1 + works.length) % works.length], next = works[(i + 1) % works.length];
    const v = swap(`
      ${thumbs(w)}
      <div class="p-head"><b>${w.title}</b>${w.href ? `<a class="p-ext" href="${w.href}" target="_blank" rel="noopener" aria-label="Открыть ${w.title}">${icon('arrow-up-right')}</a>` : ''}</div>
      <p class="p-lead">${w.lead}</p>
      <dl class="p-rows">${w.rows.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
      <div class="p-ctrl">
        <button class="icon-btn" data-go="${prev.id}" aria-label="Предыдущая: ${prev.title}">${icon('arrow-left')}</button>
        <button class="icon-btn" data-go="${next.id}" aria-label="Следующая: ${next.title}">${icon('arrow-right')}</button>
        <span class="p-count">${String(i + 1).padStart(2, '0')} / ${String(works.length).padStart(2, '0')}</span>
      </div>`, 'work:' + id);
    if (!v) return;
    $$('[data-go]', v).forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
    // миниатюры: наведение листает кадры
    const imgs = $$('.p-thumb', v);
    if (imgs.length > 1) {
      const box = $('.p-thumbs', v);
      box.addEventListener('pointermove', (e) => {
        const r = box.getBoundingClientRect(), k = Math.min(imgs.length - 1, Math.floor(((e.clientX - r.left) / r.width) * imgs.length));
        imgs.forEach((im, j) => im.classList.toggle('on', j === k));
      });
      box.addEventListener('pointerleave', () => imgs.forEach((im, j) => im.classList.toggle('on', !j)));
    }
  }

  // оглавление кейса со скользящей полоской на пружине
  function showToc(sections, w) {
    const v = swap(`
      <div class="p-head"><b>${w.title}</b>${w.href ? `<a class="p-ext" href="${w.href}" target="_blank" rel="noopener" aria-label="Живая версия">${icon('arrow-up-right')}</a>` : ''}</div>
      <dl class="p-rows">${w.rows.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join('')}</dl>
      <nav class="toc" aria-label="Содержание"><span class="toc-track"></span><span class="toc-bar"></span>
        ${sections.map((s) => `<a href="#${s.id}">${s.title}</a>`).join('')}
      </nav>`, 'toc:' + w.id);
    if (!v) return;
    const nav = $('.toc', v), bar = $('.toc-bar', nav), links = $$('a', nav);
    const by = new Spring(0, { k: 220, c: 26, onUpdate: (x) => (bar.style.transform = `translateY(${x}px)`) });
    const bh = new Spring(0, { k: 220, c: 26, onUpdate: (x) => (bar.style.height = x + 'px') });
    let first = true;
    const mark = (a) => {
      links.forEach((l) => l.classList.toggle('on', l === a));
      first ? (by.set(a.offsetTop + 4), bh.set(a.offsetHeight - 8)) : (by.to(a.offsetTop + 4), bh.to(a.offsetHeight - 8));
      first = false;
    };
    links.forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(a.hash.slice(1))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }));
    requestAnimationFrame(() => links[0] && mark(links[0]));
    return (id) => { const a = links.find((l) => l.hash === '#' + id); a && mark(a); };
  }

  function showNote(html, key) { swap(html, key); }

  return { showWork, showToc, showNote };
}
