// i18n.js — языки сайта. Короткие тексты (интерфейс, названия, свойства) лежат по ключам в i18n/<язык>.json,
// длинные (главная, «Кто я», кейсы) — в content/<язык>/<имя>.md. Чего нет в переводе, берётся из русского.
// Язык: ?lang=en|ru в адресе, затем /en/…, затем выбор кнопкой RU/EN (localStorage), иначе русский.
// На страницах сайта выбор из localStorage сразу переводит на /en/… (скрипт в <head> index.html).
import { md } from './md.js';

export let lang = 'ru';
let dict = {}, base = {};
const texts = {};
// нужный текст не загрузился (обрыв сети, запрет боту): main.js оставит готовую страницу, а не сотрёт её
export let missing = false;
const get = (o, key) => key.split('.').reduce((v, k) => (v == null ? v : v[k]), o);
const load = (url, as) => fetch(url).then((r) => (r.ok ? r[as]() : null)).catch(() => null);

// какой язык просит адрес
export const fromUrl = (path = location.pathname, search = location.search) => {
  const q = new URLSearchParams(search).get('lang');
  if (q === 'en' || q === 'ru') return q;
  if (/^\/en(\/|$)/.test(path)) return 'en';
  try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ru'; } catch { return 'ru'; }
};

// кнопка RU/EN: запоминаем выбор и открываем страницу на другом языке.
// to(язык) — адрес той же страницы на нём (сайт: /uklad/ ↔ /en/uklad/); без него — тот же адрес без ?lang
export function switchLang(to) {
  const next = lang === 'en' ? 'ru' : 'en';
  try { localStorage.setItem('lang', next); } catch { /* приватный режим */ }
  const u = new URL(to ? to(next) : location.href, location.href); u.searchParams.delete('lang');
  location.assign(u);
}

// подписи оболочки index.html для собранной страницы на другом языке (то же, что applyStatic, но в строке HTML)
const attr = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function staticHtml(html) {
  if (lang === 'ru') return html;
  const set = (tag, name, key) => (new RegExp(`\\s${name}="[^"]*"`).test(tag) ? tag.replace(new RegExp(`(\\s${name}=")[^"]*"`), `$1${attr(t(key))}"`) : tag);
  return html
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`)
    .replace(/<[a-z][^>]*\sdata-t-(?:tip|label|ph)="[^>]*>/g, (tag) => {
      const k = (n) => tag.match(new RegExp(`data-t-${n}="([^"]+)"`))?.[1];
      if (k('tip')) tag = set(tag, 'data-tip', k('tip'));
      if (k('label')) tag = set(tag, 'aria-label', k('label'));
      if (k('ph')) tag = set(tag, 'placeholder', k('ph'));
      return tag;
    })
    .replace(/(<[a-z][^>]*\sdata-t="([^"]+)"[^>]*>)[^<]*/g, (s, open, key) => open + attr(t(key)));
}

// включает язык: грузит словари и короткие md, которые нужны сразу (главная, «Кто я»)
export async function useLang(l = fromUrl()) {
  lang = l;
  base = (await load('/i18n/ru.json', 'json')) || {};
  if (!Object.keys(base).length) missing = true;
  dict = l === 'ru' ? base : { ...((await load(`/i18n/${l}.json`, 'json')) || {}) };
  await Promise.all(['home', 'about'].map(async (n) => { texts[n] = await page(n, true); }));
  if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = l;
}

// t('ui.blog') → строка; {имя} в тексте заменяется значением из vars. inRu — взять русский вариант
// (нужно, когда длинный текст ещё не переведён и показывается по-русски)
export function t(key, vars, inRu) {
  let v = inRu ? undefined : get(dict, key);
  if (v == null) v = get(base, key);
  if (v == null) return key;
  return typeof v === 'string' && vars ? v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : v;
}

// слово по числу: plural(5, 'ui.reactions') → «реакций»; формы в словаре по правилам Intl.PluralRules
export const plural = (n, key) => { const f = t(key); return f[new Intl.PluralRules(lang).select(n)] ?? f.other ?? f.many; };

// локаль для дат и чисел
export const locale = () => (lang === 'en' ? 'en-GB' : 'ru-RU');

// длинный текст: content/<язык>/<имя>.md, если перевода нет — русский.
// withLang: вернуть { src, ru } — ru = true, если показываем русский вместо перевода
export async function page(name, withLang) {
  const own = lang !== 'ru' && (await load(`/content/${lang}/${name}.md`, 'text'));
  const src = own || (await load(`/content/ru/${name}.md`, 'text'));
  if (!src) missing = true;
  return withLang ? { src, ru: !own } : src;
}
// готовый HTML короткого текста; opts(ru) — настройки Markdown, ru = текст показан по-русски
export const text = (name, opts) => (texts[name]?.src ? md(texts[name].src, opts(texts[name].ru)) : '');

// статичная оболочка index.html написана по-русски; на другом языке подменяем помеченные места
// data-t — текст, data-t-tip — подсказка, data-t-label — aria-label, data-t-ph — placeholder
export function applyStatic(root = document) {
  if (lang === 'ru') return;
  root.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
  root.querySelectorAll('[data-t-tip]').forEach((el) => { el.dataset.tip = t(el.dataset.tTip); });
  root.querySelectorAll('[data-t-label]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.tLabel)); });
  root.querySelectorAll('[data-t-ph]').forEach((el) => { el.placeholder = t(el.dataset.tPh); });
}
