// main.js — точка входа: собирает три колонки и связывает их через адрес
import { $, $$, reduce, ms } from './core/env.js';
import { icon } from './icons.js';
import { tree as treeData, workById, site, me } from './data.js';
import { t, t as tr, missing, useLang, applyStatic, locale, switchLang } from './i18n.js';
import { createTree } from './ui/tree.js';
import { createPanel } from './ui/panel.js';
import { onRoute, go, current, track, twin, localizeDom } from './router.js';
import { typoDom } from './core/typo.js';
import * as home from './views/home.js';
import * as work from './views/work.js';
import { mount as postersMount } from './views/posters.js';
import * as kase from './views/case.js';
import * as pages from './views/pages.js';
import * as blog from './views/blog.js';
import * as worksPage from './views/works.js';
import * as lost from './views/lost.js';
import { footer } from './views/parts.js';
import { mountStats } from './fx/heat.js';
import { initSound } from './fx/sound.js';
import { reveal } from './fx/reveal.js';
import { initCopy } from './fx/copy.js';
import { initPress } from './fx/press.js';
import { initClock } from './fx/clock.js';
import { initPeek } from './fx/peek.js';
import { initTips } from './fx/tips.js';
import { initStrip } from './fx/strip.js';
import { initGlobe } from './fx/globe.js';
import { initDocTip } from './fx/doctip.js';
import { initZoom, zoomKeys } from './fx/zoom.js';
import { initPaper } from './fx/paper.js';
import { initGallery } from './fx/gallery.js';
import { tilt } from './fx/tilt.js';
import { magnetic } from './fx/magnetic.js';
import { ascii } from './fx/ascii.js';
import { duo } from './fx/duo.js';
import { initCmp, cmpHint } from './ui/cmp.js';
import { mindLive } from './fx/mindlive.js';
import { wlive } from './fx/wlive.js';
import { facts } from './fx/facts.js';
import { toc } from './ui/toc.js';
import { createMobileNav } from './ui/mnav.js';
import { works as worksView } from './fx/works.js';
import { video } from './fx/video.js';
import { room } from './fx/room.js';
import { initSign } from './fx/sign.js';
import { initSay } from './fx/say.js';
import { initWeather } from './fx/weather.js';
import { initSky } from './fx/sky.js';
import { initSkyPick } from './fx/skypick.js';
import { initDetails } from './fx/details.js';
import { initStars, award } from './fx/stars.js';

// сначала язык: от него зависят все тексты ниже
await useLang();
// без словаря рисовать нечем: показываем готовую страницу из файла, ссылки в ней обычные
if (missing && t('ui.toHome') === 'ui.toHome') {
  document.documentElement.dataset.static = '';
  throw new Error('i18n: словарь не загрузился, осталась готовая страница');
}
applyStatic();

const view = $('#view');
const panel = createPanel($('.panel'));

/* ---------- левая колонка: дерево и его инструменты ---------- */
// повторный клик по открытому файлу встряхивает контент, как в старой версии
const shake = () => { view.classList.remove('shake'); void view.offsetWidth; view.classList.add('shake'); };
view.addEventListener('animationend', (e) => e.target === view && view.classList.remove('shake'));
const tree = createTree($('.tree'), treeData, { onOpen: (r) => {
  document.body.classList.remove('nav-open');
  r === current() ? shake() : go(r);
} });

const tg = $('[data-tool="toggle"]');
let allOpen = true;
tg.addEventListener('click', () => {
  allOpen = !allOpen;
  tree.expandAll(allOpen);
  tg.innerHTML = icon(allOpen ? 'chevrons-down-up' : 'chevrons-up-down');
  tg.setAttribute('aria-label', t(allOpen ? 'ui.foldAll' : 'ui.unfoldAll'));
  tg.dataset.tip = t(allOpen ? 'ui.foldTip' : 'ui.unfoldTip');
});
const search = $('.tree-search'), input = $('input', search);
const openSearch = () => { search.classList.add('on'); input.focus(); };
const closeSearch = () => { input.value = ''; tree.filter(''); search.classList.remove('on'); };
$('[data-tool="search"]').addEventListener('click', () => (search.classList.contains('on') ? closeSearch() : openSearch()));
// клик мимо поля закрывает поиск
document.addEventListener('pointerdown', (e) => { if (search.classList.contains('on') && !e.target.closest('.tree-search,[data-tool="search"]')) closeSearch(); });
input.addEventListener('input', () => tree.filter(input.value));
input.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeSearch(); e.target.blur(); }
  if (e.key === 'ArrowDown' || e.key === 'Enter') { e.preventDefault(); const f = tree.first(); f?.focus(); if (e.key === 'Enter') f?.click(); }
});
addEventListener('keydown', (e) => {
  const typing = /input|textarea/i.test(document.activeElement?.tagName);
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); document.body.classList.add('nav-open'); openSearch(); }
});
$('[data-skip]').addEventListener('click', () => { view.focus({ preventScroll: true }); view.scrollIntoView(); });
$('.menu-btn').addEventListener('click', () => document.body.classList.toggle('nav-open'));

/* ---------- центр: экраны ---------- */
let stop = () => {}, stopClips = () => {};
const watch = (els, fn, margin = '-40% 0px -55% 0px') => {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && fn(e.target)), { rootMargin: margin });
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
};

function mountHome() {
  blog.latest().then((h) => { const box = $('[data-latest]'); if (box) { box.innerHTML = h; box.querySelectorAll('.post-row').forEach((r) => r.classList.add('bf')); reveal(box); } });
  panel.clear();
  worksView(view); room(view);
  mountStats(view);
  $('.me-head', view)?.addEventListener('click', (e) => { if (!e.target.closest('button, .portrait')) e.currentTarget.classList.toggle('shown'); });
  initSay(view);
}

function mountCase(id) {
  const chapters = $$('.ch[data-title]', view);
  panel.clear();
  const mark = toc($('.case-toc', view), chapters.map((c) => ({ id: c.id, title: c.dataset.title })));
  reveal($('.case-toc', view));
  worksView(view);
  // оглавление живёт только рядом с текстом кейса: ниже конца кейса («В блоге», «Другие проекты») оно гаснет
  const tocEl = $('.case-toc', view), body = $('.case-body', view);
  const fade = () => { if (!tocEl || !body) return; const toc = tocEl.firstElementChild; const end = body.getBoundingClientRect().bottom; tocEl.classList.toggle('gone', !toc || end < 72 + toc.offsetHeight + 24); };
  addEventListener('scroll', fade, { passive: true }); fade();
  const off = () => removeEventListener('scroll', fade);
  const unwatch = watch(chapters, (el) => mark?.(el.id), '-30% 0px -60% 0px');
  return () => { unwatch(); off(); };
}

let shown = null; // адрес, который сейчас на экране
async function render(route) {
  const w = workById(route);
  let html, mount;
  if (!route) { html = home.html(); mount = mountHome; document.title = home.title(); }
  else if (w?.case) { html = await kase.html(route); mount = () => mountCase(route); }
  else if (w) { html = work.html(route); mount = () => { panel.clear(); postersMount(view); worksView(view); }; }
  else if (route === 'works') { html = worksPage.html(); mount = () => { panel.clear(); worksView(view); }; }
  else if (pages[route]) { html = pages[route](); mount = () => { panel.clear(); pages.fitDocs(); }; }
  else if (route.split(/[/?]/)[0] === 'blog' && (html = await blog.html(route))) { mount = () => { panel.clear(); blog.mountList(view); }; document.title = `${await blog.title(route)} · ${me.name}`; }
  else if (view.hasAttribute('data-prerendered')) { html = ''; mount = () => panel.clear(); } // страница есть, данные не загрузились
  else { html = lost.html(route); mount = () => { panel.clear(); worksView(view); award('lost'); }; document.title = `${lost.title()} · ${me.name}`; } // своя 404: адрес остаётся, за находку звезда
  // резюме: имя первым — так вкладку и сохранённую страницу находят рекрутеры (Кирилл 18.12)
  if (route === 'cv') document.title = t('cv.title', { name: me.name });
  else if (route && !route.startsWith('blog') && (w || pages[route] || route === 'works')) document.title = `${w ? w.title : $(`[data-id="${route}"] .tree-label`)?.textContent || ''} · ${me.name}`;
  track();

  // текст не загрузился, а готовая страница уже на экране — оставляем её
  const ready = view.hasAttribute('data-prerendered');
  if (ready && (missing || !html)) html = view.innerHTML;
  html += footer();
  stop();
  tree.setActive(route.split(/[/?]/)[0]);
  // клавиатура и диктор переходят на новую страницу вместе с ней; сортировка внутри блога фокус не трогает
  const path = location.pathname, moved = shown !== null && shown !== path;
  shown = path;
  const swap = () => {
    view.innerHTML = html;
    view.removeAttribute('data-prerendered');
    typoDom(view);
    view.classList.remove('leave');
    scrollTo({ top: 0 });
    if (moved) view.focus({ preventScroll: true });
    zoomKeys(view);
    reveal(view); tilt(view); magnetic(view); ascii(view); duo(view); facts(view); cmpHint(view); mindLive(view); wlive(view); stopClips(); stopClips = video(view); initSign(view);
    $$('[data-mentions]', view).forEach((box) => blog.mentions(box.dataset.mentions).then((h) => {
      if (!h) return;
      box.closest('section').hidden = false; box.innerHTML = h; box.querySelectorAll('.post-row').forEach((r) => r.classList.add('bf')); reveal(box);
    }));
    stop = (mount() || (() => {}));
    if (typeof stop !== 'function') stop = () => {};
  };
  if (view.childElementCount && !reduce && !view.hasAttribute('data-prerendered')) { view.classList.add('leave'); setTimeout(swap, ms('--t-fast')); } else swap();
}

/* ---------- общее ---------- */
createMobileNav();
// тема: по системе, пока человек не выбрал сам
const setTheme = (t) => { document.documentElement.dataset.theme = t; $$('.theme-btn').forEach((b) => { b.classList.toggle('done', t === 'dark'); b.dataset.tip = tr(t === 'dark' ? 'ui.themeLight' : 'ui.themeDark'); }); };
setTheme(document.documentElement.dataset.theme);
$$('.theme-btn').forEach((b) => b.addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', t); setTheme(t); }));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!localStorage.getItem('theme')) setTheme(e.matches ? 'dark' : 'light'); });
// часы: при наведении (на телефоне — по нажатию) вместо них плашка «у меня сейчас … — написать»
document.querySelector('.p-now')?.addEventListener('click', (e) => {
  const open = e.currentTarget.parentElement.classList.toggle('open');
  e.currentTarget.setAttribute('aria-expanded', open);
});
document.addEventListener('click', (e) => { const t = $('.p-time'); if (t && !t.contains(e.target)) t.classList.remove('open'); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-lang]')) switchLang(twin); });
// на английской версии внутренние ссылки ведут на /en/…: и в оболочке, и во всём, что дорисуется потом
localizeDom(document);
new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => n.nodeType === 1 && (n.matches('a[href^="/"]') ? localizeDom(n.parentNode) : localizeDom(n))))).observe(document.body, { childList: true, subtree: true });
initCmp(); initSound(); document.addEventListener('click', (e) => { if (e.target.closest('[data-up]')) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }); initCopy(); initTips(); initStrip(); initGlobe(); initDocTip(); initPress(); initClock(); initPeek(); initZoom(); initPaper(); initGallery(); initWeather(); initSky(); initSkyPick(); initDetails(); initStars();
typoDom($('.side')); reveal($('.side')); reveal($('.panel'));
// версия и дата обновления внизу правой колонки
$$('[data-site-version]').forEach((el) => (el.textContent = site.version));
$$('[data-site-updated]').forEach((el) => (el.textContent = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long' }).format(new Date(site.updated))));
onRoute(render);
// редактор: ?edit спрашивает ключ GitHub, с ключом браузер помнит; посетителям не грузится
if (/[?&]edit\b/.test(location.search) || localStorage.getItem('gh-key')) import('./edit/index.js').then((m) => m.init());
