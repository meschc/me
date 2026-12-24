// index.js — редактор кейсов прямо на сайте. Грузится только у Кирилла (localStorage edit, включает ?edit),
// посетителям этот код не приходит. На страницах работ появляется «Добавить кейс», в кейсе — «Править»;
// правится та же страница: разметка и стили сайта, поверх них css/edit.css.
import { $, $$, h } from '../core/env.js';
import { icon } from '../icons.js';
import { works, kinds } from '../data.js';
import { md, inline } from '../md.js';
import { inText } from '../brands.js';
import { lang } from '../i18n.js';
import { toc } from '../ui/toc.js';
import { seg, segMount } from '../ui/seg.js';
import { reveal } from '../fx/reveal.js';
import { say } from '../fx/toast.js';
import { ei } from './icons.js';
import { mountText, BLOCKS, linkIcon } from './text.js';
import { slug } from './doc.js';
import * as store from './store.js';
import * as pub from './publish.js';
import * as sync from './sync.js';
import { token, saveToken, KEY_URL } from './gh.js';
import { mountCard } from './card.js';

const I = (n) => (n === 'cmp' ? icon('chevrons-left-right') : ei(n));
const view = $('#view');
// свойства, которые уже есть в кейсах сайта
const ROWS = { ru: ['Роль', 'Работа', 'Стек', 'Тип', 'Модель', 'Пользователей', 'Конкурс'], en: ['Role', 'Work', 'Stack', 'Type', 'Model', 'Users', 'Contest'] };
let cur = null; // открытый редактор

/* ---------- кнопки на страницах сайта ---------- */
const keyOf = () => new URLSearchParams(location.search).get('edit');
function decorate() {
  if (cur && !cur.root.isConnected) { cur.close(); cur = null; }
  if (cur || view.classList.contains('leave')) return;
  if (keyOf()) { start(keyOf()); return; }
  const id = location.pathname.replace(/^\/en\//, '/').split('/')[1], w = works.find((x) => x.id === id);
  if (w?.case && $('.case-id', view) && !$('[data-edit]', view)) {
    const b = h(`<button class="btn ghost sm" data-edit>${ei('pencil')} Править</button>`);
    b.onclick = () => go(id); ($('.case-cta', view) ? $('.case-cta', view).before(b) : $('.case-id', view).append(b));
  }
  const sh = !w && $('.works .sh', view);
  if (sh && !$('[data-edit]', sh)) {
    const b = h(`<button class="btn sm" data-edit aria-label="Добавить кейс">${ei('plus')} <span>Добавить кейс</span></button>`);
    b.onclick = () => choose(b);
    ($('.view-tg', sh) || sh.lastElementChild).before(b); sh.classList.add('ed-sh');
  }
}
// черновики со всех устройств и «Новый кейс»; выбирать не из чего — сразу новый
async function choose(b) {
  const box = () => b.getBoundingClientRect(), fresh = () => go(`new-${Date.now().toString(36)}`);
  b.disabled = true; let list; try { list = await sync.list(); } catch (e) { say(e.name === 'TimeoutError' ? 'GitHub не отвечает' : e.message, 'x'); list = store.drafts().map((key) => ({ key, name: JSON.parse(store.raw(key)).ru.title || 'Без названия' })); }
  b.disabled = false; if (!list.length && token()) { fresh(); return; }
  const el = openPop(`${list.map(() => `<div class="ed-draft"><button type="button" data-open>${ei('pencil')}<span></span></button><button type="button" class="icon-btn" data-del aria-label="Удалить черновик">${ei('trash-2')}</button></div>`).join('')}${list.length ? '<hr>' : ''}<button type="button" data-new>${ei('plus')}<span>Новый кейс</span></button>${token() ? '' : `<button type="button" data-key>${ei('link')}<span>Черновики с других устройств</span></button>`}`, box(), { cls: 'ed-menu ed-link' });
  $$('.ed-draft', el).forEach((x, i) => {
    $('span', x).textContent = list[i].name;
    $('[data-open]', x).onclick = () => { closePop(); const { key } = list[i]; if (key.startsWith('new-')) go(key); else location.href = `${lang === 'en' ? '/en' : ''}/${key}/?edit=${key}`; };
    $('[data-del]', x).onclick = () => { const q = openPop('<p class="ed-note"></p><button type="button" class="btn sm">Удалить</button>', box(), { cls: 'ed-ask' }); $('.ed-note', q).textContent = `Удалить черновик «${list[i].name}» на всех устройствах?`; $('.btn', q).onclick = async () => { closePop(); try { await sync.drop(list[i].key); say('Черновик удалён'); } catch (e) { say(e.message, 'x'); } }; };
  });
  $('[data-new]', el).onclick = () => { closePop(); fresh(); };
  if (!token()) $('[data-key]', el).onclick = () => askKey(box, () => choose(b));
}
const go = (key) => { history.pushState({}, '', `${location.pathname}?edit=${key}`); start(key); };
export function init() {
  document.head.append(h('<link rel="stylesheet" href="css/edit.css">'));
  new MutationObserver(decorate).observe(view, { childList: true, attributes: true, attributeFilter: ['class'] });
  decorate();
}

/* ---------- поле, которое правится на месте ---------- */
// raw — показываем как есть; иначе вне фокуса текст рисуется как на сайте: ссылки и логотипы сервисов
const edit = (el, get, set, ph, { raw = false, blur } = {}) => {
  el.contentEditable = 'plaintext-only'; el.classList.add('ed-f'); el.dataset.ph = ph;
  const show = () => { if (raw) el.textContent = get(); else el.innerHTML = inText(inline(String(get()))); };
  show();
  el.addEventListener('focus', () => { if (!raw) el.textContent = get(); });
  el.addEventListener('input', () => set(el.textContent.replace(/\s*\n\s*/g, ' ').trim()));
  el.addEventListener('blur', () => { show(); blur?.(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
  return el;
};

/* ---------- всплывающие панели на .pop ---------- */
let pop = null;
const closePop = () => { pop?.el.remove(); pop = null; };
function openPop(html, rect, { cls = '', mount, up } = {}) {
  closePop();
  const el = h(`<div class="pop ed-pop ${cls}">${html}</div>`);
  document.body.append(el);
  const below = rect.bottom + 8 + el.offsetHeight < innerHeight - 80 && !up;
  el.style.left = `${Math.max(12, Math.min(innerWidth - el.offsetWidth - 12, rect.left)) + scrollX}px`;
  el.style.top = `${(below ? rect.bottom + 8 : Math.max(12, rect.top - el.offsetHeight - 8)) + scrollY}px`;
  requestAnimationFrame(() => el.classList.add('on'));
  pop = { el }; mount?.(el);
  return el;
}
addEventListener('pointerdown', (e) => { if (pop && !pop.el.contains(e.target)) closePop(); }, true);
addEventListener('keydown', (e) => { if (e.key === 'Escape') setTimeout(closePop); }, true);
const items = (list) => list.map(([k, name, ic]) => `<button type="button" data-k="${k}">${I(ic)}<span>${name}</span></button>`).join('');

/* ---------- ключ GitHub: один раз на устройство ---------- */
const askKey = (at, done, { note = '', up } = {}) => openPop(`<p class="ed-note">${note || 'Нужен ключ GitHub с доступом к репозиториям me и drafts'}</p><form><input class="field" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="Ключ GitHub"><div class="btns"><button class="btn sm">Сохранить ключ</button><a class="btn ghost sm" href="${KEY_URL}" target="_blank" rel="noopener">Создать ${icon('arrow-up-right')}</a></div></form>`, at(), { cls: 'ed-ask', up, mount: (el) => {
  const i = $('input', el); i.focus({ preventScroll: true });
  $('form', el).onsubmit = async (e) => { e.preventDefault(); const v = i.value.trim(); if (!v) return; try { await saveToken(v); closePop(); done(); } catch (x) { $('.ed-note', el).textContent = x.message; } };
} });

/* ---------- сам редактор ---------- */
async function start(key) {
  cur = { root: view, close() {} };
  let offline = ''; try { await sync.pull(key); } catch (e) { offline = e.name === 'TimeoutError' ? 'GitHub не отвечает' : e.message; }
  const d = await store.open(key);
  let l = lang, T, timer, later, dead = false, last = JSON.stringify(d.st);
  const root = h('<div class="case ed"></div>');
  root.addEventListener('keydown', (e) => e.stopPropagation()); // «/» и другие клавиши сайта здесь — просто буквы
  view.replaceChildren(root); view.removeAttribute('data-prerendered');
  const S = () => d.st[l];
  // черновик пишется, только если что-то поменяли: просмотр кейса черновика не оставляет
  const keep = () => { clearTimeout(timer); const now = JSON.stringify(d.st); if (now === last) return; last = now; store.save(d); sync.touch(key); clearTimeout(later); later = setTimeout(share, 3000); };
  const saved = () => { clearTimeout(timer); timer = setTimeout(() => { keep(); bar?.classList.add('ok'); }, 400); bar?.classList.remove('ok'); };
  // на GitHub, чтобы продолжить с другого устройства; там уже другая версия — выбирает Кирилл
  let told = false;
  const again = () => { dead = true; clearTimeout(timer); clearTimeout(later); last = null; cur.close(); start(key); };
  const share = async () => {
    clearTimeout(later); if (dead || root.inert) return;
    let far; try { far = await sync.push(d); told = false; } catch (e) { if (!told && !dead) say(e.status ? e.message : 'Черновик пока только на этом устройстве', 'x'); told = true; return; }
    if (!far || dead || root.inert) return;
    openPop(`<p class="ed-note">Этот кейс правили и на другом устройстве: ${new Date(far.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Какую версию оставить?</p><div class="btns"><button type="button" class="btn sm" data-k="here">Эту</button><button type="button" class="btn ghost sm" data-k="far">С другого устройства</button></div>`, spot(), { cls: 'ed-ask', up: true, mount: (el) => { el.onclick = async (e) => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; closePop();
      if (k === 'here') { sync.over(key, far); share(); return; }
      try { await sync.take(key, far); again(); } catch (x) { say(x.message, 'x'); }
    }; } });
  };
  const seen = async () => { if (dead || root.inert) return; if (document.hidden) { keep(); share(); return; } keep(); try { if (await sync.pull(key) && !dead) again(); } catch { /* нет связи — правим местный */ } };
  const url = (p) => d.files[p] || (/^(img|assets)\//.test(p) ? `/${p}` : p);

  /* шапка: та же разметка, что в js/views/case.js */
  function head() {
    const s = S(), top = h(`<header class="case-top">
      <div class="case-id"><button type="button" class="case-logo ed-logo${d.st.logo ? '' : ' blank'}" aria-label="Логотип">${d.st.logo ? `<img src="${url(d.st.logo)}" alt="">` : ei('image')}</button>
        <div class="case-h"><h1 class="case-title"></h1><p class="sub"></p><p class="case-when"></p></div>
        <button type="button" class="btn sm ${d.st.href ? '' : 'ghost ed-cta none '}case-cta">${d.st.href ? `Открыть ${icon('arrow-up-right')}` : `${ei('link')} Адрес проекта`}</button></div>
      <dl class="rows"></dl></header>`);
    const set = (k) => (v) => { s[k] = v; saved(); };
    edit($('h1', top), () => s.title, (v) => { set('title')(v); if (key.startsWith('new-')) d.st.id = slug(v); card.sync(); }, 'Название', { raw: true });
    edit($('.sub', top), () => s.lead, (v) => { set('lead')(v); card.sync(); }, 'Одна строка о проекте', { raw: true });
    edit($('.case-when', top), () => s.when, set('when'), 'Год или период', { raw: true });
    $('.ed-logo', top).onclick = async () => { const f = await store.pickFile('image/*'); if (f) { d.st.logo = await store.add(d, f); saved(); redraw(); } };
    $('.case-cta', top).onclick = (e) => openPop('<label class="ed-in"><input class="field" placeholder="https://"></label>', e.currentTarget.getBoundingClientRect(), { mount: (el) => { const i = $('input', el); i.value = d.st.href; i.focus(); i.onkeydown = (ev) => { if (ev.key !== 'Enter') return; d.st.href = i.value.trim(); saved(); closePop(); redraw(); }; } });
    const dl = $('.rows', top);
    const row = (r) => {
      const el = h('<div><dt></dt><dd></dd></div>'), gone = () => setTimeout(() => { if (!r[0] && !r[1] && !el.contains(document.activeElement)) { s.rows = s.rows.filter((x) => x !== r); el.remove(); saved(); more(); } }, 0);
      edit($('dt', el), () => r[0], (v) => { r[0] = v; saved(); }, 'Свойство', { raw: true, blur: gone });
      edit($('dd', el), () => r[1], (v) => { r[1] = v; saved(); }, 'Значение', { blur: gone });
      return el;
    };
    // на сайте в шапке не больше четырёх свойств
    const more = () => { $('.ed-more', dl)?.remove(); if (s.rows.length >= 4) return; const b = h(`<button type="button" class="ed-more ed-ghost">${ei('plus')} Свойство</button>`); b.onclick = () => {
      const put = (name) => { closePop(); const r = [name, ''], el = row(r); s.rows.push(r); b.before(el); more(); $(name ? 'dd' : 'dt', el).focus(); };
      openPop(ROWS[l].filter((n) => !s.rows.some(([k]) => k === n)).map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('') + `<hr><button type="button" data-n="">${ei('plus')}<span>Своё</span></button>`, b.getBoundingClientRect(), { cls: 'ed-menu', mount: (el) => { el.onclick = (e) => { const x = e.target.closest('button'); if (x) put(x.dataset.n); }; } });
    }; dl.append(b); };
    s.rows.forEach((r) => dl.append(row(r))); more();
    return top;
  }

  /* оглавление: само собирается из глав */
  let sign = '';
  const tocBox = h('<div class="case-toc"></div>');
  const drawToc = () => {
    const list = T.chapters().filter((c) => c.title), now = JSON.stringify(list.map((c) => [c.id, c.toc || c.title]));
    if (now === sign) return; sign = now;
    tocBox.replaceChildren(); mark = toc(tocBox, list.map((c) => ({ id: c.id, title: c.toc || c.title })));
    $$('.bf', tocBox).forEach((x) => x.classList.remove('bf'));
  };
  let mark;
  const spy = () => { const on = $$('.ed-t>h2', root).filter((x) => x.getBoundingClientRect().top < innerHeight * 0.35).at(-1); if (on) mark?.(on.id); if (hovered && !handles.matches(':hover')) place(hovered); };

  function draw() {
    T?.ed.destroy(); closePop();
    const body = h('<div class="case-body"></div>'), host = h('<div></div>');
    body.append(tocBox, host); root.replaceChildren(head(), body); sign = '';
    T = mountText(host, d, S().body, { onChange: () => { S().body = T.text(); drawToc(); saved(); hovered = null; handles.classList.remove('on'); }, onSelect: bubble });
    T.ed.view.dom.addEventListener('keydown', slash);
    drawToc();
  }
  const redraw = () => { const y = scrollY; $('.case-top', root).replaceWith(head()); scrollTo(0, y); };

  /* справа от блока: «+» и ручка, за которую блок перетаскивается */
  const handles = h(`<div class="ed-hand"><button type="button" class="icon-btn" aria-label="Добавить блок">${ei('plus')}</button><button type="button" class="icon-btn" draggable="true" aria-label="Блок">${ei('grip-vertical')}</button></div>`);
  let hovered = null;
  const place = (el) => { const r = el.getBoundingClientRect(), c = root.querySelector('.ed-t').getBoundingClientRect(), pad = parseFloat(getComputedStyle(el).paddingTop) + (el.classList.contains('ed-b') ? 0 : -4); handles.style.left = `${(c.left + c.width / 2) + Math.min(300, c.width / 2) + 8 + scrollX}px`; handles.style.top = `${r.top + pad + scrollY}px`;
    if (innerWidth <= 760) { handles.style.left = `${c.right - handles.offsetWidth + scrollX}px`; handles.style.top = `${r.top + pad - handles.offsetHeight + scrollY}px`; }
    handles.classList.add('on'); };
  const at = () => { const v = T.ed.view, p = v.posAtDOM(hovered, 0), $p = v.state.doc.resolve(p); return hovered.classList.contains('ed-b') ? p : $p.before(1); };
  const over = (e) => {
    if (handles.contains(e.target) || pop) return;
    const c = root.querySelector('.ed-t'); if (!c || e.clientY < c.getBoundingClientRect().top) { return; }
    const el = [...c.children].find((x) => { const r = x.getBoundingClientRect(); return e.clientY >= r.top && e.clientY <= r.bottom; });
    if (el && el !== hovered) { hovered = el; place(el); }
  };
  const blockMenu = (rect, pos) => openPop(items(BLOCKS), rect, { cls: 'ed-menu', mount: (el) => { let i = 0; const b = $$('button', el), sel = () => b.forEach((x, k) => x.classList.toggle('on', k === i)); sel();
    el.onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (k) { closePop(); T.insert(k, pos); } };
    pop.key = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { i = (i + (e.key === 'ArrowDown' ? 1 : -1) + b.length) % b.length; sel(); return true; } if (e.key === 'Enter') { b[i].click(); return true; } return false; }; } });
  const [plus, grip] = $$('button', handles);
  plus.onclick = () => blockMenu(plus.getBoundingClientRect(), at());
  grip.ondragstart = (e) => { const v = T.ed.view, s = T.NodeSelection.create(v.state.doc, at()); v.dispatch(v.state.tr.setSelection(s)); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ' '); e.dataTransfer.setDragImage(hovered, 0, 0); v.dragging = { slice: s.content(), move: true }; };
  grip.onclick = () => {
    const pos = at(), v = T.ed.view, n = v.state.doc.nodeAt(pos), ch = n.type.name === 'chapter' && T.chapters().find((c) => c.pos === pos);
    openPop(`${ch ? `<label class="ed-in"><span>В оглавлении</span><input class="field" data-a="toc" placeholder="${ch.title}"></label><label class="ed-in"><span>Якорь</span><input class="field" data-a="id" placeholder="${ch.id}"></label><hr>` : ''}${items([['up', 'Выше', 'arrow-up'], ['down', 'Ниже', 'arrow-down'], ['del', 'Удалить', 'trash-2']])}`, grip.getBoundingClientRect(), { cls: 'ed-menu', mount: (el) => {
      $$('input', el).forEach((i) => { i.value = i.dataset.a === 'toc' ? ch.toc : ch.own; i.oninput = () => v.dispatch(v.state.tr.setNodeAttribute(pos, i.dataset.a, i.dataset.a === 'id' ? slug(i.value) : i.value.replace(/"/g, ''))); i.onkeydown = (e) => { if (e.key === 'Enter') closePop(); }; });
      el.onclick = (e) => { const k = e.target.closest('button')?.dataset.k; if (!k) return; const doc = v.state.doc, i = doc.resolve(pos).index(0), tr = v.state.tr;
        if (k === 'del') tr.delete(pos, pos + n.nodeSize);
        if (k === 'up' && i > 0) tr.delete(pos, pos + n.nodeSize).insert(pos - doc.child(i - 1).nodeSize, n);
        if (k === 'down' && i < doc.childCount - 1) tr.delete(pos, pos + n.nodeSize).insert(pos + doc.child(i + 1).nodeSize, n);
        v.dispatch(tr); closePop(); };
    } });
  };
  // «/» в пустой строке открывает тот же список блоков
  const slash = (e) => {
    if (pop?.key) { if (pop.key(e)) { e.preventDefault(); e.stopImmediatePropagation(); } else closePop(); return; }
    const { $from, empty } = T.ed.state.selection;
    if (e.key === '/' && empty && $from.parent.type.name === 'paragraph' && !$from.parent.content.size) { e.preventDefault(); const c = T.ed.view.coordsAtPos($from.pos); blockMenu({ left: c.left, top: c.top, bottom: c.bottom }, $from.pos); }
  };

  /* над выделенным текстом: жирный, курсив, ссылка, глава */
  const tb = h(`<div class="pop ed-bub">${[['bold', 'Жирный'], ['italic', 'Курсив'], ['ln', 'Ссылка', 'link'], ['chapter', 'Глава', 'heading'], ['sub', 'Подзаголовок', 'type']].map(([k, n, ic]) => `<button type="button" class="icon-btn" data-k="${k}" aria-label="${n}" data-tip="${n}" data-tip-up>${ei(ic || k)}</button>`).join('')}</div>`);
  const bubble = () => setTimeout(() => {
    if (dead || !T) return;
    const { from, to, empty } = T.ed.state.selection, ok = !empty && T.ed.isFocused && !T.ed.isActive('media');
    tb.classList.toggle('on', ok); if (!ok) return;
    const a = T.ed.view.coordsAtPos(from), b = T.ed.view.coordsAtPos(to), x = a.top === b.top ? (a.left + b.left) / 2 : a.left + 80;
    tb.style.left = `${x + scrollX}px`; tb.style.top = `${a.top + scrollY - 46}px`;
    $$('button', tb).forEach((q) => q.classList.toggle('on', T.ed.isActive(q.dataset.k)));
  }, 0);
  tb.onmousedown = (e) => {
    e.preventDefault(); const k = e.target.closest('button')?.dataset.k; if (!k) return;
    if (k === 'ln') return linkPop();
    const c = T.ed.chain().focus();
    if (k === 'bold' || k === 'italic') c.toggleMark(k).run(); else c.toggleNode(k, 'paragraph').run();
    bubble();
  };
  // ссылка: адрес, своя работа или глава этого кейса
  function linkPop() {
    const { from, to } = T.ed.state.selection, was = T.ed.getAttributes('ln').href || '', p = T.ed.view.coordsAtPos(from);
    const all = [...T.chapters().filter((c) => c.title).map((c) => ({ href: `/${d.st.id || key}/#${c.id}`, name: c.title, ic: ei('hash') })), ...works.map((w) => ({ href: `/${w.id}/`, name: w.title, ic: linkIcon(`/${w.id}/`) }))];
    tb.classList.remove('on');
    openPop(`<label class="ed-in"><input class="field" placeholder="Адрес, работа или глава"></label><div class="ed-list"></div>`, { left: p.left, top: p.top, bottom: p.bottom }, { cls: 'ed-menu ed-link', mount: (el) => {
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

  /* нижняя панель */
  const bar = h(`<div class="ed-bar"><button type="button" class="icon-btn" data-b="out" aria-label="Закрыть">${ei('x')}</button>${seg([{ id: 'ru', title: 'RU' }, { id: 'en', title: 'EN' }], { label: 'Язык', active: l })}<button type="button" class="btn ghost sm" data-b="card" aria-label="Обложка">${ei('credit-card')} <span>Обложка</span></button><button type="button" class="icon-btn" data-b="look" aria-label="Посмотреть без правки">${ei('eye')}</button><button type="button" class="btn sm" data-b="pub">Опубликовать</button></div>`);
  $('.seg', bar).classList.remove('bf');
  segMount($('.seg', bar), (k) => { l = k; draw(); card.sync(); });
  const card = mountCard({ d, S, url, saved, kinds: kinds.filter((k) => k.id !== 'all'),
    menu: (html, btn, pick) => openPop(html, btn.getBoundingClientRect(), { cls: 'ed-menu', mount: (el) => { el.onclick = (e) => { const b = e.target.closest('button'); if (b) { closePop(); pick(b); } }; } }) });
  /* публикация: ключ один раз, потом одно подтверждение */
  const pubBtn = $('[data-b=pub]', bar), spot = () => { const b = bar.getBoundingClientRect(); return { left: pubBtn.getBoundingClientRect().left, top: b.top, bottom: b.bottom }; };
  const busy = (on) => { root.inert = card.el.inert = on; pubBtn.disabled = on; pubBtn.textContent = on ? 'Публикую' : 'Опубликовать'; };
  const follow = async (job) => {
    busy(true);
    try { const url = await pub.watch(job); if (dead) return; dead = true; clearTimeout(timer); location.href = url; }
    catch (e) { busy(false); openPop(`<p class="ed-note">${e.message}</p>${e.url ? `<a class="btn ghost sm" href="${e.url}" target="_blank" rel="noopener">Подробнее</a>` : ''}`, spot(), { cls: 'ed-ask', up: true }); }
  };
  const send = async () => { keep(); clearTimeout(later); busy(true); let job; try { job = await pub.publish(d); } catch (e) { busy(false); if (!token()) needKey(e.message); else openPop(`<p class="ed-note">${e.message}</p>`, spot(), { cls: 'ed-ask', up: true }); return; } follow(job); };
  const ask = () => openPop(`<p class="ed-note">Кейс появится на kirmesch.ru/${d.st.id} через несколько минут</p><button type="button" class="btn sm">Опубликовать</button>`, spot(), { cls: 'ed-ask', up: true, mount: (el) => { $('.btn', el).onclick = () => { closePop(); send(); }; } });
  const needKey = (note) => askKey(spot, () => { share(); ask(); }, { note, up: true });
  bar.onclick = (e) => {
    const k = e.target.closest('[data-b]')?.dataset.b;
    if (k === 'card') card.toggle();
    if (k === 'look') { const on = document.body.classList.toggle('ed-look'); T.ed.setEditable(!on); $$('.ed-f').forEach((x) => { x.contentEditable = on ? 'false' : 'plaintext-only'; }); e.target.closest('button').classList.toggle('on', on); closePop(); tb.classList.remove('on'); }
    if (k === 'out') { keep(); const leave = () => { location.href = location.pathname; }; Promise.race([sync.push(d), new Promise((ok) => setTimeout(ok, 4000))]).then(leave, leave); }
    if (k === 'pub') { const bad = pub.check(d); if (bad) say(bad, 'x'); else if (token()) ask(); else needKey(); }
  };
  document.body.append(handles, tb, bar, card.el); document.body.classList.add('ed-on');
  addEventListener('pointermove', over); addEventListener('pointerdown', over); addEventListener('scroll', spy, { passive: true });
  cur = { root, close() { if (last !== null) { keep(); clearTimeout(later); sync.push(d).catch(() => {}); } dead = true; clearTimeout(timer); document.removeEventListener('visibilitychange', seen); T?.ed.destroy(); closePop(); [handles, tb, bar, card.el].forEach((x) => x.remove()); document.body.classList.remove('ed-on', 'ed-look'); removeEventListener('pointermove', over); removeEventListener('pointerdown', over); removeEventListener('scroll', spy); } };
  document.addEventListener('visibilitychange', seen);
  draw(); scrollTo(0, 0); if (offline) say(offline, 'x'); share();
  const job = pub.pending(); if (job?.key === key) follow(job); // страницу обновили посреди публикации
  window.__ed = T; // для проверок
}
