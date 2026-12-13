// router.js — адрес вида #/uklad → экран; всё остальное в хэше не трогаем
export const current = () => location.hash.replace(/^#\/?/, '').split('#')[0];
export function onRoute(fn) {
  addEventListener('hashchange', () => { if (location.hash === '' || location.hash.startsWith('#/')) fn(current()); });
  fn(current());
}
export const go = (route) => { location.hash = '/' + route; };
