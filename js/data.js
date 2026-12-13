// data.js — устройство сайта: работы, дерево, ссылки, картинки. Тексты здесь не живут:
// короткие — в i18n/<язык>.json (ключи works.<id>.title, .lead, .desc, .rows…), длинные — в content/<язык>/*.md.
// Поля title, lead, desc, rows и т. п. ниже — геттеры: читают текущий язык.
import { t } from './i18n.js';

export const me = {
  get name() { return t('me.name'); },
  get role() { return t('me.role'); },
  get about() { return t('me.about'); },
  telegram: 'https://kirillmeschc.t.me',
  email: 'kirillmeschc@gmail.com',
  // как звучит имя; если появятся записи голоса — положить в audio/ и указать здесь
  say: { ru: 'Кирилл Мещеряков', en: 'Kirill Meshcheryakov', get hint() { return t('me.hint'); }, audio: { ru: null, en: null } },
};

// версия сайта: растёт с каждым влитым PR; updated — дата последней выкладки
export const site = { version: '1.16', updated: '2026-12-13' };

export const socials = [
  { title: 'Telegram', href: 'https://kirillmeschc.t.me' },
  { get title() { return t('socials.Телеканал'); }, href: 'https://themeschc.t.me' },
  { title: 'GitHub', href: 'https://github.com/meschc' },
  { title: 'X', href: 'https://x.com/kirillmeschc' },
  { title: 'Layers', href: 'https://layers.to/kirill' },
];

// kind — фильтр на главной; case — есть страница кейса; href — внешняя ссылка
export const works = [
  {
    id: 'uklad', icon: 'warehouse', logo: 'img/logo-uklad.svg', logoTile: true, kind: 'product', case: true,
    updated: '2026-12-13',
    img: 'img/uk-plan.webp', shots: ['img/uk-plan.webp', 'img/uk-tasks.webp', 'img/uk-goods.webp', 'img/uk-seller.webp'],
    href: 'https://u-klad.ru/app/',
  },
  {
    id: 'mind', icon: 'waypoints', logo: 'img/logo-mind.svg', kind: 'lab',
    img: 'img/mind.webp', shots: ['img/mind.webp', 'img/mind-2.webp'], href: 'https://create.kirmesch.ru/mind/',
  },
  {
    id: 'cover', icon: 'book-open', kind: 'lab',
    embed: 'https://create.kirmesch.ru/cover.html',
    img: 'img/cover.webp', pos: 'center top', href: 'https://create.kirmesch.ru/cover.html',
  },
  {
    id: 'marvel', icon: 'map', kind: 'lab',
    img: 'img/marvel.webp', shots: ['img/marvel.webp', 'img/marvel-2.webp'], href: 'https://marvel.kirmesch.ru/',
  },
  {
    id: 'books', icon: 'library', kind: 'lab',
    img: 'img/library.webp', shots: ['img/library.webp', 'img/library-2.webp'], href: 'https://kirmesch.ru/library',
  },
  {
    id: 'posters', icon: 'images', kind: 'lab',
    img: 'img/posters.webp',
    // [файл, дата: 'ММ-ДД', 'last-sun-11' (последнее воскресенье ноября) или null]; название — works.posters.posters.<файл>
    posters: [['valentine', '02-14'], ['women', '03-08'], ['april', '04-01'], ['cosmos', '04-12'], ['mother', 'last-sun-11'], ['birthday', null]]
      .map(([k, date]) => ({ k, date, get t() { return t(`works.posters.posters.${k}`); } })),
  },
  {
    id: 'widgets', icon: 'layout-grid', kind: 'lab',
    img: 'img/widgets.webp', shots: ['img/widgets.webp', 'img/widgets-2.webp'],
    gallery: [
      ['01', ['several', 'full']],
      ['03', ['several', 'alt', 'zoom2', 'full', 'full2']],
      ['04', ['several', 'full']],
      ['05', ['several', 'full']],
      ['07', ['several', 'full']],
      ['08', ['several', 'full']],
      ['09', ['several', 'full']],
      ['10', ['several', 'full']],
      ['11', ['several', 'full']],
      ['12', []],
      ['13', []],
      ['14', []],
      ['15', []],
      ['16', []],
      ['17', ['several', 'full']],
    // [номер, кадры галереи]; подпись и текст поста — works.widgets.gallery.<номер>.t / .post
    ].map(([n, frames]) => ({ id: n, src: `img/w/w${n}.webp`, screen: `img/w/s/s${n}.webp`, n: +n, frames: frames.map((f) => `img/w/${n}/${f}.webp`),
      get t() { return t(`works.widgets.gallery.${n}.t`); }, get post() { return t(`works.widgets.gallery.${n}.post`); } })),
    href: 'https://x.com/kirillmeschc',
  },
];

// тексты работы: works.<id>.title, lead, desc, rows, hrefLabel, status в словаре
const has = (key) => t(key) !== key;
works.forEach((w) => ['title', 'lead', 'desc', 'rows', 'hrefLabel', 'status'].forEach((k) =>
  Object.defineProperty(w, k, { enumerable: true, get: () => (has(`works.${w.id}.${k}`) ? t(`works.${w.id}.${k}`) : (k === 'rows' ? [] : '')) })));

const titled = (o) => Object.defineProperty(o, 'title', { enumerable: true, get: () => t(`${o.key}`) });
export const kinds = ['all', 'product', 'lab'].map((id) => titled({ id, key: `kinds.${id}` }));

// дерево слева: папки и файлы; route — куда ведёт, href — наружу
export const tree = [
  titled({ id: 'home', key: 'nav.home', icon: 'house', route: '' }),
  titled({ id: 'works', key: 'nav.works', folder: true, open: true, children: works.map((w) => titled({ id: w.id, key: `works.${w.id}.title`, icon: w.icon, route: w.id })) }),
  titled({ id: 'blog', key: 'nav.blog', icon: 'newspaper', route: 'blog' }),
  titled({ id: 'me', key: 'nav.me', folder: true, open: true, children: [
    titled({ id: 'about', key: 'nav.about', icon: 'user', route: 'about' }),
    titled({ id: 'contacts', key: 'nav.contacts', icon: 'at-sign', route: 'contacts' }),
    titled({ id: 'cv', key: 'nav.cv', icon: 'file-text', route: 'cv' }),
  ] }),
];

export const workById = (id) => works.find((w) => w.id === id);
