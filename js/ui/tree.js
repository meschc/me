// tree.js — дерево папок слева: раскрытие на пружине, подсветка-«пилюля», поиск и клавиатура
import { $, $$, h, reduce, fontsReady, tok, ms } from '../core/env.js';
import { Spring } from '../core/spring.js';
import { icon } from '../icons.js';

const KEY = 'tree-open';
const saved = JSON.parse(localStorage.getItem(KEY) || 'null');

export function createTree(root, items, { onOpen }) {
  const list = h('<div class="tree-list bf" role="tree"></div>');
  const active = h('<span class="tree-pill" aria-hidden="true"></span>');
  list.append(active);
  root.append(list);

  let place = () => {};
  let settle = () => {};

  /* ---------- построение ---------- */
  const folders = [];
  const row = (n, depth) => {
    const el = h(`<button class="tree-row" role="treeitem" style="--depth:${depth}" data-id="${n.id}">
      ${icon(n.folder ? 'folder' : n.icon)}<span class="tree-label">${n.title}</span>${n.href ? icon('arrow-up-right', 'ic ext') : ''}</button>`);
    el.node = n;
    // длинное название не влезает — под курсором оно плавно уезжает влево и читается целиком
    el.addEventListener('pointerenter', () => {
      const lb = el.querySelector('.tree-label'), over = lb.scrollWidth - lb.clientWidth;
      if (over <= 2 || lb.classList.contains('long')) return;
      lb.innerHTML = `<span>${lb.textContent}</span>`;
      lb.classList.add('long');
      lb.style.setProperty('--shift', `${-(over + 12)}px`);
      lb.style.setProperty('--t', `${Math.max(0.8, (over + 12) / 45)}s`);
    });
    return el;
  };
  const build = (nodes, parent, depth) => nodes.forEach((n) => {
    const r = row(n, depth);
    parent.append(r);
    if (!n.folder) return;
    const box = h(`<div class="tree-kids" role="group" data-of="${n.id}"></div>`);
    parent.append(box);
    const f = { node: n, row: r, box, open: saved ? saved.includes(n.id) : !!n.open };
    f.height = new Spring(0, { k: 260, c: 30, onUpdate: (v) => { box.style.height = v + 'px'; place(); } });
    folders.push(f);
    r.folder = f;
    build(n.children, box, depth + 1);
  });
  build(items, list, 0);

  const rows = () => $$('.tree-row', list).filter((r) => !r.hidden && !r.parentElement.closest('[data-shut="1"], [hidden]'));

  /* ---------- папки ---------- */
  const persist = () => localStorage.setItem(KEY, JSON.stringify(folders.filter((f) => f.open).map((f) => f.node.id)));
  const setFolder = (f, open, instant) => {
    f.open = open;
    f.row.classList.toggle('open', open);
    f.row.setAttribute('aria-expanded', open);
    f.row.querySelector('.ic').outerHTML = icon(open ? 'folder-open' : 'folder');
    f.box.dataset.shut = open ? '0' : '1';
    const full = f.box.scrollHeight;
    if (instant) f.height.set(open ? full : 0);
    else { f.height.set(f.box.offsetHeight); f.height.to(open ? full : 0); }
    if (open && !instant && !reduce) $$(':scope > .tree-row', f.box).forEach((r, i) => {
      // Web Animations, а не класс .pop: перезапуск класса в Safari иногда оставлял пункты невидимыми;
      // fill 'backwards' — после анимации у пункта снова обычные стили, ничего не «застревает»
      r.getAnimations().forEach((a) => a.cancel());
      r.animate([{ opacity: 0, filter: `blur(${tok('--blur-s')})`, transform: 'translateX(-6px)' }, { opacity: 1, filter: 'none', transform: 'none' }],
        { duration: ms('--t-mid'), easing: tok('--ease'), delay: i * ms('--stagger'), fill: 'backwards' });
    });
    // после раскрытия высота «auto», чтобы вложенные папки не обрезались
    clearTimeout(f.t);
    if (open) f.t = setTimeout(() => { if (f.open) f.box.style.height = 'auto'; settle(); }, reduce ? 0 : 450);
    else f.t = setTimeout(settle, reduce ? 0 : 450);
    place();
    persist();
  };
  folders.forEach((f) => setFolder(f, f.open, true));

  /* ---------- активный файл: синяя плашка переезжает к нему на пружинах ---------- */
  const st = { x: 0, y: 0 };
  const ap = () => (active.style.transform = `translate(${st.x}px,${st.y}px)`);
  const sx = new Spring(0, { k: 320, c: 30, onUpdate: (v) => { st.x = v; ap(); } });
  const sy = new Spring(0, { k: 320, c: 30, onUpdate: (v) => { st.y = v; ap(); } });
  const sw = new Spring(0, { k: 320, c: 30, onUpdate: (v) => (active.style.width = v + 'px') });
  const pa = { target: null, go(r, instant) {
    this.target = r;
    // пункт внутри свёрнутой папки или скрыт поиском — плашку прячем
    if (!r || r.hidden || r.parentElement.closest('[data-shut="1"], [hidden]')) { active.style.opacity = 0; return; }
    const a = r.getBoundingClientRect(), b = list.getBoundingClientRect();
    // пункт уехал за край папки со своей прокруткой — плашку не показываем поверх соседей
    const sc = r.closest('.tree-kids.scroll')?.getBoundingClientRect();
    active.style.opacity = sc && (a.bottom < sc.top + 8 || a.top > sc.bottom - 8) ? 0 : 1;
    const x = a.left - b.left, y = a.top - b.top;
    active.style.height = a.height + 'px';
    instant ? (sx.set(x), sy.set(y), sw.set(a.width)) : (sx.to(x), sy.to(y), sw.to(a.width));
  } };
  place = () => { if (pa.target) pa.go(pa.target, true); };
  // папка раскрывается или сворачивается — высота списка меняется, плашка должна остаться на своём пункте
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => place()); ro.observe(root); ro.observe(list); }

  /* ---------- длинная папка «Работы»: своя прокрутка, затухание у края, плашка едет вместе со списком ---------- */
  const edge = (box) => {
    box.classList.toggle('more-up', box.scrollTop > 2);
    box.classList.toggle('more-down', box.scrollTop + box.clientHeight < box.scrollHeight - 2);
  };
  folders.filter((f) => f.node.scroll).forEach((f) => {
    f.box.classList.add('scroll');
    f.box.addEventListener('scroll', () => { edge(f.box); place(); }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => edge(f.box)).observe(f.box);
  });
  // активный пункт внутри прокручиваемой папки — подкручиваем к нему, страницу не трогаем
  // после раскрытия вложенной папки: обновить затухание краёв и докрутить к активному пункту
  settle = () => {
    folders.filter((f) => f.node.scroll).forEach((f) => edge(f.box));
    if (pa.target) { reveal(pa.target); pa.go(pa.target, true); }
  };
  const reveal = (r) => {
    const box = r.closest('.tree-kids.scroll');
    if (!box) return;
    const a = r.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.top < b.top + 16) box.scrollTop -= b.top + 16 - a.top;
    else if (a.bottom > b.bottom - 16) box.scrollTop += a.bottom - b.bottom + 16;
  };

  /* ---------- клик и клавиатура ---------- */
  const activate = (r) => {
    const n = r.node;
    // папка со своей страницей («Работы» → /works/): клик открывает и папку, и страницу
    if (r.folder && n.route != null && !r.classList.contains('on')) { setFolder(r.folder, true); return onOpen(n.route); }
    if (r.folder) return setFolder(r.folder, !r.folder.open);
    if (n.href) return window.open(n.href, '_blank', 'noopener');
    onOpen(n.route);
  };
  list.addEventListener('click', (e) => { const r = e.target.closest('.tree-row'); if (r) activate(r); });
  list.addEventListener('keydown', (e) => {
    const all = rows(), i = all.indexOf(document.activeElement);
    if (i < 0) return;
    const r = all[i];
    const move = (j) => { e.preventDefault(); all[Math.max(0, Math.min(all.length - 1, j))].focus(); };
    if (e.key === 'ArrowDown') move(i + 1);
    else if (e.key === 'ArrowUp') move(i - 1);
    else if (e.key === 'ArrowRight' && r.folder && !r.folder.open) { e.preventDefault(); setFolder(r.folder, true); }
    else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (r.folder?.open) setFolder(r.folder, false);
      else { const up = r.closest('.tree-kids')?.previousElementSibling; up?.focus(); }
    }
  });

  /* ---------- поиск: оставляет совпадения и их папки ---------- */
  const filter = (q) => {
    q = q.trim().toLowerCase();
    const walk = (box) => {
      let any = false;
      $$(':scope > .tree-row', box).forEach((r) => {
        const lab = r.querySelector('.tree-label'), t = r.node.title;
        let hit = !q || t.toLowerCase().includes(q);
        if (r.folder) {
          const kids = walk(r.folder.box);
          if (q && kids && !r.folder.open) setFolder(r.folder, true, true);
          hit = hit || kids;
          r.folder.box.hidden = !hit;
        }
        const at = q ? t.toLowerCase().indexOf(q) : -1;
        lab.innerHTML = at >= 0 ? `${t.slice(0, at)}<mark>${t.slice(at, at + q.length)}</mark>${t.slice(at + q.length)}` : t;
        r.hidden = !hit;
        any = any || hit;
      });
      return any;
    };
    const found = walk(list);
    root.classList.toggle('empty', !found);
    requestAnimationFrame(() => pa.go(pa.target, true));
  };

  fontsReady().then(() => pa.go(pa.target, true));

  return {
    setActive(route) {
      const r = $$('.tree-row', list).find((x) => x.node.route === route);
      $$('.tree-row.on', list).forEach((x) => x.classList.remove('on'));
      if (!r) return pa.go(null);
      r.classList.add('on');
      // открываем папку, если активный пункт внутри закрытой
      const box = r.closest('.tree-kids');
      const f = box && folders.find((x) => x.box === box);
      if (f && !f.open) setFolder(f, true);
      reveal(r);
      pa.go(r, !pa.target);
    },
    expandAll: (open) => folders.forEach((f) => setFolder(f, open)),
    filter,
    first: () => rows()[0],
  };
}
