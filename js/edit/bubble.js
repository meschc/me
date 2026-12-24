// bubble.js — панель над выделенным текстом и выбор ссылки. get() — текстовый редактор под курсором, id() — адрес кейса (у текстов страниц его нет)
import { $, $$, h } from '../core/env.js';
import { works } from '../data.js';
import { ei } from './icons.js';
import { linkIcon } from './text.js';
import { openPop, closePop } from './ui.js';

export function textTools(get, id) {
  const tb = h(`<div class="pop ed-bub">${[['bold', 'Жирный'], ['italic', 'Курсив'], ['ln', 'Ссылка', 'link'], ...(id ? [['chapter', 'Глава', 'heading'], ['sub', 'Подзаголовок', 'type']] : [])].map(([k, n, ic]) => `<button type="button" class="icon-btn" data-k="${k}" aria-label="${n}" data-tip="${n}" data-tip-up>${ei(ic || k)}</button>`).join('')}</div>`);
  const bubble = () => setTimeout(() => {
    const T = get(); if (!T) return;
    const { from, to, empty } = T.ed.state.selection, ok = !empty && T.ed.isFocused && !T.ed.isActive('media');
    tb.classList.toggle('on', ok); if (!ok) return;
    const a = T.ed.view.coordsAtPos(from), b = T.ed.view.coordsAtPos(to), x = a.top === b.top ? (a.left + b.left) / 2 : a.left + 80;
    tb.style.left = `${x + scrollX}px`; tb.style.top = `${a.top + scrollY - 46}px`;
    $$('button', tb).forEach((q) => q.classList.toggle('on', T.ed.isActive(q.dataset.k)));
  }, 0);
  tb.onmousedown = (e) => {
    e.preventDefault(); const T = get(), k = e.target.closest('button')?.dataset.k; if (!k) return;
    if (k === 'ln') return linkPop();
    const c = T.ed.chain().focus();
    if (k === 'bold' || k === 'italic') c.toggleMark(k).run(); else c.toggleNode(k, 'paragraph').run();
    bubble();
  };
  // ссылка: адрес, своя работа или глава этого кейса
  function linkPop() {
    const T = get();
    const { from, to } = T.ed.state.selection, was = T.ed.getAttributes('ln').href || '', p = T.ed.view.coordsAtPos(from);
    const all = [...T.chapters().filter((c) => c.title && id).map((c) => ({ href: `/${id()}/#${c.id}`, name: c.title, ic: ei('hash') })), ...works.map((w) => ({ href: `/${w.id}/`, name: w.title, ic: linkIcon(`/${w.id}/`) }))];
    tb.classList.remove('on');
    openPop(`<label class="ed-in"><input class="field" placeholder="${id ? 'Адрес, работа или глава' : 'Адрес или работа'}"></label><div class="ed-list"></div>`, { left: p.left, top: p.top, bottom: p.bottom }, { cls: 'ed-menu ed-link', mount: (el) => {
      const i = $('input', el), box = $('.ed-list', el);
      const put = (href) => { closePop(); const c = T.ed.chain().focus().setTextSelection({ from, to }).extendMarkRange('ln'); href ? c.setMark('ln', { href, note: '' }).setTextSelection(to).run() : c.unsetMark('ln').run(); };
      const list = () => { const q = i.value.trim().toLowerCase(), web = /^(https?:\/\/|\/)|^[\w-]+(\.[\w-]+)+/.test(q), norm = /^[\w-]+\./.test(i.value.trim()) ? `https://${i.value.trim()}` : i.value.trim();
        const found = web ? [{ href: norm, name: norm.replace(/^https?:\/\//, ''), ic: linkIcon(norm) || ei('link') }] : all.filter((x) => x.name.toLowerCase().includes(q)).slice(0, 7);
        box.innerHTML = found.map((x) => `<button type="button" data-href="${x.href}"><span class="ed-ic">${x.ic}</span><span>${x.name}</span></button>`).join('') + (was ? `<hr><button type="button" data-href="">${ei('x')}<span>Убрать ссылку</span></button>` : ''); };
      i.value = /^https?:/.test(was) ? was : ''; i.oninput = list; list(); i.focus({ preventScroll: true });
      i.onkeydown = (e) => { if (e.key === 'Enter') { const f = $('[data-href]', box); if (f) put(f.dataset.href); } };
      box.onclick = (e) => { const b = e.target.closest('[data-href]'); if (b) put(b.dataset.href); };
    } });
  }
  return { tb, bubble };
}
