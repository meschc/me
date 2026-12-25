// router.js — настоящие адреса: /uklad/, /blog/443/, /blog/?by=top → экран.
// Старые ссылки вида #/uklad переписываются на новые без перезагрузки.
// Каждая смена адреса отправляет просмотр в Метрику: сама она видит только первый вход.
// Английская версия живёт под /en/: маршруты те же, к адресу спереди добавляется /en.
import { lang } from './i18n.js';
import { works } from './data.js';

const METRIKA = 99417316;
const prefix = () => (lang === 'en' ? '/en' : '');
const clean = (p) => decodeURI(p).replace(/^\/+|\/+$/g, '').replace(/(^|\/)index\.html$|^404\.html$/, '').replace(/^en(\/|$)/, '');

// маршрут без слешей по краям; у блога сохраняем параметры сортировки и страницы
export const current = () => {
  const p = clean(location.pathname);
  return p.split('/')[0] === 'blog' && location.search ? p + location.search : p;
};

// 'blog?by=top' → '/blog/?by=top', '' → '/'
export const url = (route) => {
  const [p, q] = String(route).replace(/^\/+/, '').split('?');
  const path = p.replace(/\/+$/, '');
  return prefix() + '/' + (path ? path + '/' : '') + (q ? '?' + q : '');
};

// адреса страниц сайта (не файлов и не отдельных страниц вроде /archive/): их переводим на /en/
const ROUTES = new Set(['', 'works', 'about', 'contacts', 'cv', 'blog', ...works.map((w) => w.id)]);
const own = (href) => {
  const m = /^\/(?!\/)([^?#]*)(.*)$/.exec(href);
  if (!m || /^en(\/|$)/.test(m[1])) return null;
  return ROUTES.has(m[1].split('/')[0]) ? m : null;
};
// ссылка /uklad/ на английской странице → /en/uklad/
export const localHref = (href) => { const m = prefix() && own(href); return m ? prefix() + '/' + m[1] + m[2] : href; };
// то же для готового HTML (сборка страниц) и для ссылок, которые появились на странице
export const localize = (html) => (prefix() ? html.replace(/(<a\s[^>]*?href=")(\/[^"]*)"/g, (s, a, h) => `${a}${localHref(h)}"`) : html);
export const localizeDom = (root) => { if (prefix()) root.querySelectorAll?.('a[href^="/"]').forEach((a) => { const h = localHref(a.getAttribute('href')); if (h !== a.getAttribute('href')) a.setAttribute('href', h); }); };
// та же страница на другом языке
export const twin = (l) => (l === 'en' ? '/en' : '') + url(current()).replace(/^\/en(?=\/)/, '');

let handler = () => {};
// окно поверх экрана со своим адресом (комната на главной): «назад» сначала закрывает его; fn вернула true — экран не перерисовываем
let over = null;
export const overlay = (fn) => { over = fn; };
let last = location.href;
const fire = () => {
  handler(current());
  dispatchEvent(new Event('route'));
};
// просмотр в Метрику — после того как экран поставил свой заголовок
export const track = () => {
  if (location.href === last) return;
  window.ym?.(METRIKA, 'hit', location.href, { title: document.title, referer: last });
  last = location.href;
};

export const go = (route, replace = false) => {
  const to = url(route);
  if (to !== location.pathname + location.search) history[replace ? 'replaceState' : 'pushState']({}, '', to);
  fire();
};

// внутренние ссылки открываем без перезагрузки; файлы, якоря, новые вкладки и чужие сайты не трогаем
const internal = (a, e) => {
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  if (a.target && a.target !== '_self') return null;
  if (a.hasAttribute('download') || a.origin !== location.origin) return null;
  if (/\.[a-z0-9]+$/i.test(a.pathname)) return null;
  if (a.pathname === location.pathname && a.search === location.search && a.hash) return null;
  // отдельные страницы (/homepage/, /library/, резюме) и чужие адреса открывает браузер: у сайта для них нет экрана
  if (!ROUTES.has(clean(a.pathname).split('/')[0])) return null;
  return clean(a.pathname) + (a.search || '');
};

export function onRoute(fn) {
  handler = fn;
  // старые адреса с решёткой: #/uklad → /uklad/
  if (location.hash.startsWith('#/')) history.replaceState({}, '', url(location.hash.slice(2)));
  document.addEventListener('click', (e) => {
    const r = internal(e.target.closest?.('a[href]'), e);
    if (r === null) return;
    e.preventDefault();
    go(r);
  });
  addEventListener('popstate', () => {
    const f = over; over = null;
    if (f?.()) return; // «назад» закрыло окно поверх экрана, сам экран на месте
    if (!ROUTES.has(clean(location.pathname).split('/')[0])) return location.reload(); // «вперёд» на отдельную страницу
    fire();
  });
  addEventListener('hashchange', () => { if (location.hash.startsWith('#/')) go(location.hash.slice(2), true); });
  handler(current());
}
