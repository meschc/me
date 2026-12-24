// site.js — правка самих страниц: тексты и ссылки на месте, порядок и скрытие работ. Включает кнопка «Править» внизу.
// Откуда текст, узнаём по нему самому: ищем его в i18n/<язык>.json. Тексты главной и «Кто я» — целиком на том же движке, что кейс.
// Черновик один на сайт, ключ site: { txt: { ru: { ключ: { v, was } } }, md: { ru: { home: { v, was } } }, links: { было: стало }, order, hidden }
import { $, $$, h } from '../core/env.js';
import { works, workById, me, socials } from '../data.js';
import { lang } from '../i18n.js';
import { inline } from '../md.js';
import { listRow, fullCard } from '../views/home.js';
import { experience } from '../views/parts.js';
import { reveal } from '../fx/reveal.js';
import { say } from '../fx/toast.js';
import { ei } from './icons.js';
import { mountText } from './text.js';
import { textTools } from './bubble.js';
import { edit, openPop, closePop, items, follower, publisher } from './ui.js';
import { rest } from './files.js';
import * as store from './store.js';
import * as sync from './sync.js';
import * as pub from './publish.js';

const KEY = 'site', view = $('#view');
const norm = (s) => String(s).replace(/[\s\u00a0\u202f]+/g, ' ').trim();
const page = () => location.pathname.replace(/^\/en(?=\/)/, '').split('/')[1] || '';
const empty = () => ({ txt: { ru: {}, en: {} }, md: { ru: {}, en: {} }, links: {}, order: null, hidden: null });
let on = null; // включённая правка

/* ---------- словарь: видимый текст → ключи ---------- */
const plain = (v) => { const t = document.createElement('template'); t.innerHTML = inline(v); return norm(t.content.textContent); };
async function dictionary() {
  const [own, ru] = await Promise.all([lang, 'ru'].map(async (l) => (await fetch(`/i18n/${l}.json`, { cache: 'no-store' })).json()));
  const map = new Map(), add = (text, x) => { if (text.length > 1) map.set(text, [...(map.get(text) || []), x]); };
  const walk = (v, mine, path) => {
    if (v && typeof v === 'object') { for (const k of Object.keys(v)) walk(v[k], mine?.[k], [...path, k]); return; }
    if (typeof v !== 'string' || /^(_|weather|sky|stars|award)$/.test(path[0]) || path[1] === 'months') return;
    const was = typeof mine === 'string' ? mine : v, key = path.join('.');
    if (/\{(?!role\})\w+\}/.test(was)) return; // подставляются числа и даты — правится не здесь
    const role = was.includes('{role}'), rich = /<\w|\]\(/.test(was);
    add(rich ? plain(was) : norm(role ? was.replace('{role}', me.role) : was), { key, was, role, rich, none: mine === undefined && lang !== 'ru' });
  };
  walk(ru, own, []);
  return map;
}
// у работы — её собственные строки; один и тот же текст в меню и заголовке меняется вместе
const pick = (list, el) => {
  const id = el.closest('[data-id]')?.dataset.id || (workById(page()) && page()), mine = list.filter((x) => x.key.startsWith(`works.${id}.`)), other = list.filter((x) => !x.key.startsWith('works.'));
  return mine.length ? mine : other.length ? other : list.length === 1 ? list : [];
};

/* ---------- текст со ссылками обратно в строку словаря ---------- */
const KEEP = { A: ['class', 'href', 'target', 'rel'], SPAN: ['class', 'data-globe', 'tabindex'] };
function source(el) {
  const c = el.cloneNode(true); c.querySelectorAll('svg,img,.ico,.ed-fav').forEach((x) => x.remove());
  [...c.querySelectorAll('*')].reverse().forEach((x) => {
    if (x.tagName === 'A' || x.matches('span.geo')) { [...x.attributes].forEach((a) => KEEP[x.tagName].includes(a.name) || x.removeAttribute(a.name)); x.classList.remove('ed-f'); } else x.replaceWith(...x.childNodes);
  });
  return c.innerHTML.replace(/&nbsp;|\u00a0/g, ' ').trim();
}

async function start() {
  if (on) return;
  on = { apply() {} }; sessionStorage.setItem('ed-site', '1'); btn.hidden = true;
  let offline = ''; try { await sync.pull(KEY); } catch (e) { offline = e.name === 'TimeoutError' ? 'GitHub не отвечает' : e.message; }
  const saved = store.raw(KEY), d = { key: KEY, st: saved ? JSON.parse(saved) : empty(), files: {} }, dict = await dictionary();
  const bar = h(`<div class="ed-bar ed-site"><button type="button" class="icon-btn" data-b="out" aria-label="Закрыть">${ei('x')}</button><button type="button" class="btn ghost sm" data-b="undo">Убрать правки</button><button type="button" class="btn sm" data-b="pub">Опубликовать</button></div>`);
  const pubBtn = $('[data-b=pub]', bar), spot = () => { const b = bar.getBoundingClientRect(); return { left: pubBtn.getBoundingClientRect().left, top: b.top, bottom: b.bottom }; };
  let dead = false, texts = [];
  const changed = () => { const s = d.st; return [s.txt.ru, s.txt.en, s.md.ru, s.md.en, s.links].some((x) => Object.keys(x).length) || !!s.order || !!s.hidden; };
  const state = () => { $('[data-b=undo]', bar).hidden = !changed(); };
  const F = follower(d, { spot, idle: () => !dead && !view.inert, reload: () => location.reload(), onSave: state });
  const save = () => { F.saved(); state(); };
  const { tb, bubble } = textTools(() => (dead ? null : texts.find((t) => t.ed.isFocused) || texts[0]));

  /* короткие тексты */
  const same = (key) => $$('[data-ed-k]', view).filter((x) => x.dataset.edK.split(' ').includes(key));
  const put = (list, value) => { for (const x of list) { const v = x.role ? value.replace(me.role, '{role}') : value; if (!v || v === x.was) delete d.st.txt[lang][x.key]; else d.st.txt[lang][x.key] = { v, was: x.none ? null : x.was }; } save(); };
  const now = (x) => { const v = d.st.txt[lang][x.key]?.v ?? x.was; return x.role ? v.replace('{role}', d.st.txt[lang]['me.role']?.v ?? me.role) : v; };
  function short(node) {
    const el = node.parentElement; if (!el || el.closest('button,script,style,svg,.ed-f,.ed-t,.ed-work,.post-body,.post-row,iframe,canvas')) return;
    const list = pick((dict.get(norm(node.textContent)) || []).filter((x) => !x.rich && (!el.closest('.ccard') || /^socials|^ui\.mail/.test(x.key))), el); if (!list.length) return;
    const box = document.createElement('ed-k'); /* не span: у страниц на него свои стили */ box.dataset.edK = list.map((x) => x.key).join(' '); node.replaceWith(box);
    edit(box, () => now(list[0]), (v) => put(list, v), '', { raw: true, blur: () => { if (!box.textContent) { box.textContent = list[0].was; } same(list[0].key).forEach((x) => { if (x !== box) x.textContent = now(list[0]); }); } });
  }
  function rich(el) {
    if (el.closest('.ed-f,.ed-t,.post-body,.post-row')) return;
    const list = pick((dict.get(norm(el.textContent)) || []).filter((x) => x.rich), el); if (!list.length) return;
    const first = source(el), v = d.st.txt[lang][list[0].key]?.v; if (v) el.innerHTML = v;
    el.contentEditable = 'true'; el.classList.add('ed-f'); el.dataset.edRich = '';
    el.oninput = () => { const s = source(el); put(list, s === first ? list[0].was : s); };
    el.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } };
    el.onpaste = (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
  }

  /* длинные тексты: главная и «Кто я» */
  async function long(name) {
    const head = $('.me-head', view); if (!head || $('.ed-long', view)) return;
    const host = h('<div class="ed-long"></div>'), old = []; for (let n = head.nextElementSibling; n && !n.matches('.inline') && !$('.rows', n); n = n.nextElementSibling) old.push(n);
    old.forEach((x) => x.remove()); head.after(host);
    let src = ''; for (const l of [lang, 'ru']) { const r = await fetch(`/content/${l}/${name}.md`, { cache: 'no-store' }); if (r.ok) { src = rest(await r.text()); break; } }
    if (!host.isConnected || dead) return;
    // {{experience}} — «Четыре года», считается само: показываем словами, в файл кладём обратно
    const VAR = '{{experience}}', words = experience(lang === 'ru'), open = (x) => x.replace(VAR, words), close = (x) => (src.includes(VAR) ? x.replace(words, VAR) : x);
    const T = mountText(host, d, open(d.st.md[lang][name]?.v ?? src), { onSelect: bubble, onChange: () => { const v = close(T.text()); if (rest(v).trim() === clean) delete d.st.md[lang][name]; else d.st.md[lang][name] = { v, was: src }; save(); } });
    const clean = rest(d.st.md[lang][name] ? src : close(T.text())).trim();
    texts.push(T);
  }

  /* адреса: Telegram, почта, соцсети */
  const known = () => [...new Set([me.telegram, me.telegramDm, me.email, ...socials.map((s) => s.href)])];
  const field = (at, value, ok, set) => openPop('<label class="ed-in"><input class="field" aria-label="Адрес"></label>', at.getBoundingClientRect(), { mount: (el) => { const i = $('input', el); i.value = value; i.oninput = () => { const v = i.value.trim(), good = ok.test(v); i.setAttribute('aria-invalid', !good); if (good) set(v); }; i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') closePop(); }; if (!at.closest('.ed-f')) i.focus({ preventScroll: true }); } });
  const URL_OK = /^(https?:\/\/[^\s'"<>\\`]+|\/[\w\-/#]*)$/, MAIL_OK = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;
  function address(a) {
    if (a.closest('[data-ed-rich]')) { const box = a.closest('[data-ed-rich]'); field(a, a.getAttribute('href'), URL_OK, (v) => { a.setAttribute('href', v); box.oninput(); }); return; }
    const was = known().find((x) => x === (a.dataset.edWas || a.dataset.copy || a.getAttribute('href'))); if (!was) return;
    a.dataset.edWas = was;
    field(a, d.st.links[was] || was, was.includes('@') ? MAIL_OK : URL_OK, (v) => { if (v === was) delete d.st.links[was]; else d.st.links[was] = v; const short = (x) => x.replace(/^https?:\/\//, ''), walk = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); while (walk.nextNode()) if ([short(was), a.dataset.edAt].includes(norm(walk.currentNode.textContent))) walk.currentNode.textContent = `${short(v)} `; a.dataset.edAt = short(v); save(); });
  }

  /* работы: порядок и скрытие */
  const ids = () => d.st.order || works.map((w) => w.id), hidden = () => d.st.hidden || works.filter((w) => w.hidden).map((w) => w.id);
  const boxes = () => $$('.work-rows,.work-list', view);
  const mine = (box) => [...box.children].filter((x) => x.dataset.id);
  const seen = (x) => x.offsetParent !== null && !x.classList.contains('poster');
  const place = (id, before) => { // id встаёт перед before; null — в конец
    const list = ids().filter((x) => x !== id); list.splice(before ? list.indexOf(before) : list.length, 0, id);
    d.st.order = list.join() === works.map((w) => w.id).join() ? null : list; order(); save();
  };
  const order = () => boxes().forEach((b) => mine(b).sort((x, y) => y.classList.contains('poster') - x.classList.contains('poster') || ids().indexOf(x.dataset.id) - ids().indexOf(y.dataset.id)).forEach((x) => b.append(x)));
  const dim = () => boxes().forEach((b) => mine(b).forEach((x) => x.classList.toggle('ed-hid', hidden().includes(x.dataset.id))));
  function menu(el, at) {
    const id = el.dataset.id, near = mine(el.parentElement).filter(seen), i = near.indexOf(el), off = hidden().includes(id);
    openPop(items([...(i > 0 ? [['up', 'Выше', 'arrow-up']] : []), ...(i >= 0 && i < near.length - 1 ? [['down', 'Ниже', 'arrow-down']] : []), off ? ['show', 'Показать', 'eye'] : ['hide', 'Скрыть', 'eye-off']]), at.getBoundingClientRect(), { cls: 'ed-menu', mount: (p) => { p.onclick = (e) => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; closePop();
      if (k === 'up') place(id, near[i - 1].dataset.id);
      else if (k === 'down') place(id, near[i + 2]?.dataset.id || after(near[i + 1].dataset.id));
      else { const list = k === 'hide' ? [...hidden(), id] : hidden().filter((x) => x !== id), was = works.filter((w) => w.hidden).map((w) => w.id); d.st.hidden = [...list].sort().join() === was.sort().join() ? null : list; dim(); save(); }
    }; } });
  }
  const after = (id) => ids()[ids().indexOf(id) + 1] || null;
  function hands() {
    boxes().forEach((b) => {
      works.filter((w) => w.hidden && !mine(b).some((x) => x.dataset.id === w.id)).forEach((w) => { const x = h(b.matches('.work-rows') ? listRow(w) : fullCard(w)); x.classList.remove('bf'); b.append(x); });
      mine(b).forEach((el) => {
        if ($('.ed-work', el)) return;
        const g = h(`<button type="button" class="icon-btn raised ed-work" aria-label="Порядок и показ">${ei('grip-vertical')}</button>`); el.append(g); el.draggable = false;
        let y = 0, moved = false;
        // слушаем окно, а не кнопку: строка переезжает на странице, и захват указателя на ней слетает
        const move = (e) => {
          if (!seen(el) || (!moved && Math.abs(e.clientY - y) < 6)) return;
          moved = true; el.classList.add('ed-drag');
          const near = mine(b).filter((x) => seen(x) && x !== el), next = near.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
          if (next ? el.nextElementSibling !== next : near.at(-1)?.nextElementSibling !== el) next ? next.before(el) : near.at(-1).after(el);
        };
        g.onpointerdown = (e) => { e.preventDefault(); y = e.clientY; moved = false; addEventListener('pointermove', move); addEventListener('pointerup', drop); addEventListener('pointercancel', drop); };
        const drop = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); el.classList.remove('ed-drag'); if (!moved) { menu(el, g); return; } const near = mine(b).filter(seen), i = near.indexOf(el); place(el.dataset.id, near[i + 1]?.dataset.id || after(near[i - 1]?.dataset.id)); };
      });
    });
    if (d.st.order || works.some((w) => w.hidden)) order();
    dim();
  }

  const apply = () => {
    if (dead) return; texts = texts.filter((t) => t.ed.view.dom.isConnected || t.ed.destroy());
    const p = page(); if (p === '' || p === 'about') long(p || 'home');
    $$('dd,p', view).forEach(rich);
    const walk = document.createTreeWalker(view, NodeFilter.SHOW_TEXT), nodes = []; while (walk.nextNode()) if (walk.currentNode.textContent.trim()) nodes.push(walk.currentNode);
    nodes.forEach(short); hands();
    $$('a', view).forEach((a) => { if (!a.closest('.ed-t')) a.draggable = false; });
  };
  // ссылки в правке никуда не ведут: по нажатию — адрес; переходы — в меню слева
  const click = (e) => { const a = e.target.closest('a,[data-copy]'); if (e.target.closest('.ed-work')) { e.preventDefault(); e.stopPropagation(); return; } if (!a || a.closest('.ed-t')) return; e.preventDefault(); e.stopPropagation(); address(a); };
  const keys = (e) => e.stopPropagation();
  view.addEventListener('click', click, true); view.addEventListener('keydown', keys);
  const P = publisher({ btn: pubBtn, spot, busy: (x) => { view.inert = x; }, note: () => 'Правки появятся на сайте через несколько минут', share: F.share, send: () => { F.pause(); return pub.publishSite(d); }, done: () => { dead = true; location.reload(); } });
  bar.onclick = (e) => {
    const k = e.target.closest('[data-b]')?.dataset.b;
    if (k === 'out') { F.pause(); sessionStorage.removeItem('ed-site'); const leave = () => location.reload(); Promise.race([sync.push(d), new Promise((ok) => setTimeout(ok, 4000))]).then(leave, leave); }
    if (k === 'undo') openPop('<p class="ed-note">Вернуть страницы к тому, что сейчас на сайте?</p><button type="button" class="btn sm">Убрать правки</button>', spot(), { cls: 'ed-ask', up: true, mount: (el) => { $('.btn', el).onclick = async () => { closePop(); view.inert = true; try { await sync.drop(KEY); location.reload(); } catch (x) { view.inert = false; say(x.message, 'x'); } }; } });
    if (k === 'pub') { if (changed()) P.start(); else say('Правок пока нет', 'x'); }
  };
  document.body.append(tb, bar); document.body.classList.add('ed-on', 'ed-pages');
  on = { apply }; state(); apply(); setTimeout(apply, 900); // часть блоков дорисовывается после показа
  if (offline) say(offline, 'x'); F.share();
  const job = pub.pending(); if (job?.key === KEY) P.follow(job);
}

const btn = h(`<button type="button" class="btn ghost sm ed-go">${ei('pencil')} <span>Править</span></button>`);
btn.onclick = start; btn.hidden = true; document.body.append(btn);
// зовёт index.js после каждой смены страницы; busy — открыт редактор кейса
export function sitePage(busy) {
  const p = page(), ok = !busy && !workById(p)?.case && !/^\/(en\/)?blog\/\d/.test(location.pathname);
  if (on) { on.apply(); return; }
  btn.hidden = !ok; if (ok && sessionStorage.getItem('ed-site')) start();
}
