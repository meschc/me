// links.js — связь постов с работами: пост, где стоит ссылка на работу, считается постом про неё.
// Ссылкой считается страница работы (kirmesch.ru/<id>/, /en/<id>/), её живая версия (href в data.js) и адреса из поля links.
import { shown, socials } from './data.js';

const key = (u) => u.replace(/&amp;/g, '&').replace(/^https?:\/\/(www\.)?/i, '').replace(/[?#].*$/, '').replace(/\.html$/, '').replace(/\/+$/, '').toLowerCase();
const social = new Set(socials.map((s) => key(s.href))); // у виджетов href — профиль в X: ссылка на профиль ещё не про работу
const keys = (w) => [`kirmesch.ru/${w.id}`, `kirmesch.ru/en/${w.id}`, ...[w.href, ...(w.links || [])].filter(Boolean).map(key).filter((k) => !social.has(k))];

// работы, на которые пост ссылается в тексте
export const linked = (p) => {
  const urls = [...p.html.matchAll(/href="([^"]+)"/g)].map((m) => key(m[1]));
  return shown().filter((w) => keys(w).some((k) => urls.some((u) => u === k || u.startsWith(`${k}/`))));
};
// работы, про которые пост: по ссылкам и по полю blog в data.js
export const worksOf = (p) => { const on = linked(p); return shown().filter((w) => on.includes(w) || w.blog?.includes(p.id)); };

// ссылка на страницу этого же сайта открывается здесь же, а не в новой вкладке
const SITE = /href="https?:\/\/(?:www\.)?kirmesch\.ru(?:\/([^"/?#]*)\/?)?" target="_blank" rel="noopener"/g;
export const inside = (html) => html.replace(SITE, (s, id = '') => (!id || shown().some((w) => w.id === id) ? `href="/${id ? `${id}/` : ''}"` : s));
