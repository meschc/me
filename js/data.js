// data.js — устройство сайта: работы, дерево, ссылки, картинки. Тексты здесь не живут:
// короткие — в i18n/<язык>.json (ключи works.<id>.title, .lead, .desc, .rows…), длинные — в content/<язык>/*.md.
// Поля title, lead, desc, rows и т. п. ниже — геттеры: читают текущий язык.
import { t, lang } from './i18n.js';
import { cases } from './cases.js';
import { order } from './order.js';

export const me = {
  get name() { return t('me.name'); },
  get role() { return t('me.role'); },
  get about() { return t('me.about'); },
  telegram: 'https://kirillmeschc.t.me',
  telegramDm: 'https://kirmeschc.t.me', // личный: кнопка «Написать» на экране награды за все звёзды (Кирилл 19.12)
  email: 'kirillmeschc@gmail.com',
  // профили для разметки schema.org (scripts/build.mjs): по ним поиск понимает, что это один человек
  profiles: ['https://themeschc.t.me', 'https://x.com/kirmesch', 'https://github.com/meschc', 'https://layers.to/kirill', 'https://vc.ru/id1349754', 'https://www.behance.net/kirmesch', 'https://www.linkedin.com/in/kirmesch', 'https://dribbble.com/kirmesch', 'https://dprofile.ru/kirmesch'],
  // телефон показываем только в резюме, на сайте его нет намеренно
  phone: '+79957890412',
  // как звучит имя; если появятся записи голоса — положить в audio/ и указать здесь
  say: { ru: 'Кирилл Мещеряков', en: 'Kirill Meshcheriakov', get hint() { return t('me.hint'); }, audio: { ru: null, en: null } },
};

// уменьшенная копия кадра для превью (веер в списке работ, всплывашка у ссылки): img/x.webp → img/t/x.webp
export const thumb = (src) => src.replace(/^img\/(?!t\/|w\/|posters\/)/, 'img/t/');

// версия сайта: растёт с каждым влитым PR; updated — дата последней выкладки
export const site = { version: '1.96', updated: '2026-12-25' };

// резюме (kirill-meshcheriakov/, assets/Kirill-Meshcheriakov-CV*.pdf): тексты — i18n/<язык>.json → cv, имя, роль, контакты и ссылки — отсюда же, что и у сайта.
// updated — дата под резюме: меняй, когда правишь тексты cv; PDF пересобирает scripts/cv-pdf.mjs
export const cv = {
  updated: '2026-12-22',
  pdf: { ru: 'assets/Kirill-Meshcheriakov-CV-RU.pdf', en: 'assets/Kirill-Meshcheriakov-CV.pdf' },
  // мини-лист A4 у ссылки «Резюме» на главной, собирается вместе с PDF
  preview: { ru: 'img/cv-a4.webp', en: 'img/cv-a4-en.webp' },
  refs: [['kuryanov', 'https://kuryanov.t.me'], ['bastrikov', 'https://VladBastrikov.t.me']],
};

export const socials = [
  // logo — значок из icons.js, brand — цвет карточки при наведении, on — цвет текста на нём;
  // dark — чёрный бренд: в тёмной теме карточка при наведении становится белой
  { title: 'Telegram', href: 'https://kirillmeschc.t.me', logo: 'telegram', brand: '#2AABEE', on: '#fff' },
  { get title() { return t('socials.Телеканал'); }, href: 'https://themeschc.t.me', logo: 'telegram', brand: '#2AABEE', on: '#fff' },
  { title: 'GitHub', href: 'https://github.com/meschc', logo: 'b-github', dark: true, brand: '#181717', on: '#fff' },
  { title: 'X', href: 'https://x.com/kirmesch', logo: 'b-x', dark: true, brand: '#000', on: '#fff' },
  { title: 'Layers', href: 'https://layers.to/kirill', logo: 'b-layers', dark: true, brand: '#0d0d0d', on: '#fff' },
];

// свежий кейс: 15 дней от даты fresh. При сборке страниц «сегодня» — дата версии, чтобы готовые страницы не устаревали сами
const FRESH_DAYS = 15;
export const isFresh = (w) => {
  if (!w.fresh) return false;
  const now = typeof window === 'undefined' ? new Date(site.updated) : new Date();
  return now - new Date(w.fresh) < FRESH_DAYS * 864e5;
};

// kind — фильтр на главной; case — есть страница кейса; href — внешняя ссылка; links — другие её адреса.
// Посты про работу находятся сами по ссылке в тексте (js/links.js); blog — id постов, где ссылки нет
const list = [
  {
    id: 'uklad', icon: 'warehouse', logo: 'img/logo-uklad.svg', logoTile: true, kind: 'product', case: true,
    updated: '2026-12-13',
    img: 'img/uk-landing.webp', shots: ['img/uk-landing.webp', 'img/uk-plan.webp', 'img/uk-tasks.webp', 'img/uk-goods.webp', 'img/uk-seller.webp'],
    href: 'https://u-klad.ru/app/', links: ['https://u-klad.ru'],
  },
  {
    // fresh — день выхода: 15 дней кейс стоит первым, афишей «Свежак» (isFresh), потом сам становится обычной работой на своём месте в списке
    // video — ролик вместо кадров на карточке (играет сам, js/fx/video.js); img — его постер и обложка превью
    id: 'follow-live', icon: 'radio', logo: 'img/follow-live/logo.svg', logoTile: true, kind: 'lab', case: true, updated: '2026-12-23', fresh: '2026-12-23',
    img: 'img/follow-live/cover.webp', video: 'img/follow-live/card.mp4', shots: ['img/follow-live/cover.webp', 'img/follow-live/live.webp', 'img/follow-live/rush.webp'],
  },
  {
    id: 'impositions', icon: 'printer', logo: 'img/logo-impositions.svg', logoTile: true, kind: 'product', case: true, updated: '2026-12-14',
    img: 'img/impositions/cover.webp', shots: ['img/impositions/cover.webp', 'img/impositions/flow.webp'],
    href: 'https://impositions.bubbleapps.io/index/demo',
  },
  {
    id: 'mind', icon: 'waypoints', logo: 'img/logo-mind.svg', kind: 'lab', case: true, updated: '2026-12-14',
    img: 'img/mind.webp', shots: ['img/mind.webp', 'img/mind-2.webp', 'img/mind/whatif.webp'], href: 'https://create.kirmesch.ru/mind/',
    hrefEn: 'https://create.kirmesch.ru/mind/en/',
  },
  {
    id: 'marvel', icon: 'map', kind: 'lab', blog: [448], case: true, updated: '2026-12-14',
    img: 'img/marvel.webp', shots: ['img/marvel.webp', 'img/marvel-2.webp'], href: 'https://marvel.kirmesch.ru/',
  },
  {
    id: 'books', icon: 'library', kind: 'lab', blog: [438], case: true, updated: '2026-12-14',
    img: 'img/library.webp', shots: ['img/library.webp', 'img/library-2.webp', 'img/books/scanner.webp'], href: 'https://kirmesch.ru/library/',
  },
  {
    id: 'cover', icon: 'book-open', kind: 'lab', blog: [438], case: true, updated: '2026-12-14',
    embed: 'https://create.kirmesch.ru/cover.html',
    img: 'img/cover.webp', pos: 'center top', href: 'https://create.kirmesch.ru/cover.html',
  },
  {
    id: 'screenshoter', icon: 'crop', kind: 'lab', case: true, updated: '2026-12-14',
    img: 'img/screenshoter/cover.webp', shots: ['img/screenshoter/cover.webp', 'img/screenshoter/v2.webp'],
    href: 'https://www.figma.com/community/file/1314935540301689052',
  },
  {
    id: 'posters', icon: 'images', kind: 'lab', blog: [290, 310, 317, 319, 413],
    img: 'img/posters.webp',
    // подпись на самом постере — works.posters.quotes.<файл>
    // [файл, дата: 'ММ-ДД', 'last-sun-11' (последнее воскресенье ноября) или null]; название — works.posters.posters.<файл>
    posters: [['valentine', '02-14'], ['women', '03-08'], ['april', '04-01'], ['cosmos', '04-12'], ['mother', 'last-sun-11'], ['birthday', null]]
      .map(([k, date]) => ({ k, date, get t() { return t(`works.posters.posters.${k}`); }, get q() { const key = `works.posters.quotes.${k}`; return t(key) === key ? '' : t(key); } })),
  },
  {
    id: 'widgets', icon: 'layout-grid', kind: 'lab', blog: [325],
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
    href: 'https://x.com/kirmesch',
  },
  {
    // ребрендинг АртМастерс: слайды из презентации Кирилла (PDF), по клику крупно
    id: 'artmasters', icon: 'paintbrush', logo: 'img/logo-artmasters.webp', logoTile: true, kind: 'lab', short: true,
    img: 'img/artmasters/s1.webp', shots: [1, 2, 4].map((i) => `img/artmasters/s${i}.webp`), slides: Array.from({ length: 12 }, (_, i) => `img/artmasters/s${i + 1}.webp`),
  },
  {
    id: 'edhel', icon: 'paintbrush', logo: 'img/logo-edhel.svg', kind: 'client', case: true, updated: '2026-12-14',
    img: 'img/edhel/cover.webp', shots: ['img/edhel/cover.webp', 'img/edhel/home.webp'], href: 'https://edhelsfx.tilda.ws/',
  },
  // архив: старые работы, на главной и в дереве — отдельным блоком «Архив»
  {
    id: 'sportmarvik', icon: 'shirt', logo: 'img/logo-sportmarvik.webp', logoTile: true, kind: 'archive', archive: true,
    img: 'img/sportmarvik/cover.webp', shots: ['img/sportmarvik/cover.webp', 'img/sportmarvik/old.webp'],
    // до/после: [подпись из works.sportmarvik.compare.<k>, было, стало]
    compare: ['home', 'catalog', 'contacts'].map((k, i) => ({ get t() { return t(`works.sportmarvik.compare.${k}`); }, before: `img/sportmarvik/before-${i + 1}.webp`, after: `img/sportmarvik/after-${i + 1}.webp` })),
  },
  {
    id: 'pionerskaya', icon: 'smile', logo: 'img/logo-pionerskaya.svg', kind: 'archive', archive: true,
    img: 'img/pionerskaya/cover.webp', href: 'https://pionerdent.ru/',
  },
  {
    id: 'babayaga', icon: 'feather', kind: 'archive', archive: true,
    img: 'img/babayaga/cover.webp', shots: ['img/babayaga/cover.webp', 'img/babayaga/page.webp'],
    // полная версия лендинга: экраны подряд в окне браузера с прокруткой
    long: [1, 2, 3, 4].map((i) => `img/babayaga/full-${i}.webp`),
  },
];
// js/cases.js пишет редактор: правки старых работ ложатся поверх, новые встают сразу за Укладом, последняя первой
const [first, ...others] = list.map((w) => ({ ...w, ...cases[w.id] }));
const added = Object.entries(cases).filter(([id]) => !list.some((w) => w.id === id)).map(([id, w]) => ({ id, ...w })).reverse();
// js/order.js — порядок и скрытые из правки сайта; работы, которых в порядке нет, идут сразу за первой
const all = [first, ...added, ...others], at = new Map(order.list.map((id, i) => [id, i || -1]));
export const works = all.map((w, i) => ({ ...w, hidden: order.hidden.includes(w.id), n: at.size ? at.get(w.id) ?? i / 1000 : i })).sort((a, b) => a.n - b.n);
export const shown = () => works.filter((w) => !w.hidden);

// адрес живой версии на языке страницы: hrefEn — если у работы есть своя английская
export const liveHref = (w) => (lang === 'en' && w.hrefEn) || w.href;

// тексты работы: works.<id>.title, lead, desc, rows, hrefLabel, status в словаре
const has = (key) => t(key) !== key;
works.forEach((w) => ['title', 'lead', 'desc', 'rows', 'hrefLabel', 'status', 'poster'].forEach((k) =>
  Object.defineProperty(w, k, { enumerable: true, get: () => (has(`works.${w.id}.${k}`) ? t(`works.${w.id}.${k}`) : (k === 'rows' ? [] : '')) })));

const titled = (o) => Object.defineProperty(o, 'title', { enumerable: true, get: () => t(`${o.key}`) });
export const kinds = ['all', 'product', 'lab', 'client', 'archive'].map((id) => titled({ id, key: `kinds.${id}` }));

// дерево слева: папки и файлы; route — куда ведёт, href — наружу
export const tree = [
  titled({ id: 'home', key: 'nav.home', icon: 'house', route: '' }),
  titled({ id: 'works', key: 'nav.works', folder: true, open: true, scroll: true, route: 'works', children: [
    ...shown().filter((w) => !w.archive).map((w) => titled({ id: w.id, key: `works.${w.id}.${w.short ? 'short' : 'title'}`, icon: w.icon, route: w.id })),
    titled({ id: 'archive', key: 'nav.archive', folder: true, open: false, children: shown().filter((w) => w.archive).map((w) => titled({ id: w.id, key: `works.${w.id}.title`, icon: w.icon, route: w.id })) }),
  ] }),
  titled({ id: 'blog', key: 'nav.blog', icon: 'newspaper', route: 'blog' }),
  titled({ id: 'me', key: 'nav.me', folder: true, open: true, children: [
    titled({ id: 'about', key: 'nav.about', icon: 'user', route: 'about' }),
    titled({ id: 'contacts', key: 'nav.contacts', icon: 'at-sign', route: 'contacts' }),
    titled({ id: 'cv', key: 'nav.cv', icon: 'file-text', route: 'cv' }),
  ] }),
];

export const workById = (id) => works.find((w) => w.id === id);
