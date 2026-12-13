// router.js — настоящие адреса: /uklad/, /blog/443/, /blog/?by=top → экран.
// Старые ссылки вида #/uklad переписываются на новые без перезагрузки.
// Каждая смена адреса отправляет просмотр в Метрику: сама она видит только первый вход.
const METRIKA = 99417316;
const clean = (p) => decodeURI(p).replace(/^\/+|\/+$/g, '').replace(/(^|\/)index\.html$|^404\.html$/, '');

// маршрут без слешей по краям; у блога сохраняем параметры сортировки и страницы
export const current = () => {
  const p = clean(location.pathname);
  return p.split('/')[0] === 'blog' && location.search ? p + location.search : p;
};

// 'blog?by=top' → '/blog/?by=top', '' → '/'
export const url = (route) => {
  const [p, q] = String(route).replace(/^\/+/, '').split('?');
  const path = p.replace(/\/+$/, '');
  return '/' + (path ? path + '/' : '') + (q ? '?' + q : '');
};

let handler = () => {};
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
  addEventListener('popstate', fire);
  addEventListener('hashchange', () => { if (location.hash.startsWith('#/')) go(location.hash.slice(2), true); });
  handler(current());
}
