// ds.mjs — страница дизайн-системы /ds.html. Зовёт build.mjs, сам файл ds.html руками не правим.
// Токены со значениями светлой и тёмной темы читаются из css/tokens.css и css/dark.css, значки — из js/icons.js,
// образцы — разметка настоящих компонентов сайта. Новый токен появляется на странице сам: незнакомый встаёт в «Прочее».
// Новый общий компонент — добавить образец в SAMPLES или причину в SKIP: следит .github/ci/ds.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { icon } from '../js/icons.js';
import { t } from '../js/i18n.js';
import { seg } from '../js/ui/seg.js';
import { cmp } from '../js/ui/cmp.js';
import { clip } from '../js/ui/clip.js';
import { go, rows, copyMail, writeTg, cmpLabels } from '../js/views/parts.js';
import { imgTags } from './imgsize.mjs';

// общие стили — их классы обязаны быть на странице; стили экранов — нет
export const SHARED = ['controls', 'pop'];
export const SCREENS = ['tokens', 'base', 'icons', 'dark', 'shell', 'tree', 'panel', 'page', 'home', 'works', 'case', 'posters', 'widgets', 'blog', 'mnav', 'sky', 'stars', 'edit'];

// чего на странице нет и почему: классы из SHARED, файлы js/ui/*.js и функции js/views/parts.js
export const SKIP = {
  // состояния, их ставит скрипт
  done: 'состояние', press: 'состояние', still: 'состояние', tick: 'состояние', open: 'состояние', 'tip-on': 'состояние',
  // части экранов: в общих стилях у них только наведение
  back: 'отступ у перехода над заголовком',
  phone: 'кейс', facts: 'главная', wcard: 'виджеты', ccard: 'контакты', 'wl-row': 'список работ', 'wl-go': 'список работ',
  'post-body': 'текст поста, ссылка в нём — .ln', 'gal-count': 'галерея', weather: 'панель погоды', 'p-time': 'панель с часами', 'p-call': 'панель с часами',
  // во весь экран или рисует скрипт
  zoom: 'увеличение во весь экран', 'zoom-b': 'увеличение', 'zoom-cap': 'увеличение', sharp: 'увеличение', prev: 'увеличение', next: 'увеличение',
  globe: 'рисует js/fx/globe.js', 'globe-cap': 'рисует js/fx/globe.js', doctip: 'картинка резюме, js/fx/doctip.js',
  // js/ui
  'mnav.js': 'мобильное меню', 'panel.js': 'правая панель', 'toc.js': 'оглавление кейса', 'tree.js': 'левое меню', 'pic.js': 'атрибуты картинки',
  // parts.js
  experience: 'число лет', ico: 'значок работы в тексте', mdOpts: 'настройки Markdown', media: 'кадр карточки работы', cta: 'кнопка .btn.sm с подсказкой', footer: 'подвал',
};

const ib = (name, label, cls = '') => `<button class="icon-btn${cls}" aria-label="${label}">${icon(name)}</button>`;
const TAGS = [['blue', 'Интерфейсы'], ['green', 'Сайты'], ['orange', 'Иллюстрация'], ['purple', 'Анимация'], ['teal', 'Код'], ['yellow', 'Брендинг']];

// [заголовок, пояснение, разметка]
const SAMPLES = () => [
  ['Кнопки', '<code>.btn</code>, <code>.ghost</code>, <code>.sm</code>', `<div class="btns"><a class="btn" href="#">Написать</a><a class="btn ghost" href="#">Почта</a>${writeTg()}${copyMail()}</div>`],
  ['Кнопка-значок', '<code>.icon-btn</code>, <code>.on</code>, <code>.raised</code>, <code>.lg</code>', `<div class="btns">${ib('search', 'Поиск')}${ib('view-list', 'Активная', ' on')}${ib('arrow-right', 'На подложке', ' raised')}${ib('arrow-right', 'На подложке, крупная', ' raised lg')}</div>`],
  ['Сегмент', '<code>js/ui/seg.js</code>', seg([{ id: 'all', title: 'Все', n: 12 }, { id: 'ui', title: 'Интерфейсы', n: 5 }, { id: 'web', title: 'Сайты', n: 4 }], { label: 'Сегмент' })],
  ['Ссылка в тексте', '<code>.ln</code>, слово с превью <code>.tip</code>, <code>.geo</code>', '<p><a class="ln" href="#">Ссылка</a>, <a class="ln" href="https://kirmesch.ru/" target="_blank" rel="noopener">наружу</a>, <span class="tip" data-tip="Подсказка">слово с подсказкой</span>, <span class="geo">страна</span></p>'],
  ['Переход', '<code>go()</code> в <code>js/views/parts.js</code>', `<p class="ds-row">${go('#', 'Все работы', { dir: 'left' })}${go('#', 'Все посты')}</p>`],
  ['Заголовок раздела', '<code>.sh</code>', `<div class="sh"><h2>${go('#', 'Работы')}</h2></div>`],
  ['Список ссылок', '<code>.links</code>', `<div class="links"><a href="#">Telegram <span class="r">themeschc ${icon('arrow-up-right')}</span></a><button data-copy="kirmesch.ru">Адрес <span class="r swap"><span class="a">kirmesch.ru ${icon('copy')}</span><span class="b">${t('ui.copied')} ${icon('check')}</span></span></button></div>`],
  ['Свойства', '<code>rows()</code> в <code>js/views/parts.js</code>', `<div class="ds-rows">${rows([['Год', '2026'], ['Платформа', 'Веб']])}</div>`],
  ['Поле и ползунок', '<code>.field</code>, <code>.range</code>', '<div class="ds-form"><input class="field" placeholder="Поле" aria-label="Поле"><input class="range" type="range" aria-label="Ползунок"></div>'],
  ['Теги', '<code>.tag</code>, цвет — <code>data-t</code>', `<div class="tags">${TAGS.map(([k, n]) => `<span class="tag" data-t="${k}">${n}</span>`).join('')}</div>`],
  ['Статус и часы', '<code>.status</code>, <code>.clock</code>', `<p class="ds-row"><span class="status"><i></i>Открыт к работе</span><span class="clock">${[...'12:45'].map((c) => `<span>${c}</span>`).join('')}</span></p>`],
  ['Поповер', '<code>.pop</code>, <code>.pill</code>, <code>.ink</code>, <code>.peek</code>, <code>.toast</code>', `<div class="ds-pops"><span class="pop on ds-pop">Поповер</span><span class="pop pill on ds-pop">Подсказка</span><span class="pop pill ink on toast">${icon('check')}<span>Скопировано</span></span><div class="pop peek on"><img src="img/uk-goods.webp" alt="Уклад" loading="lazy"><div>Превью работы</div></div></div>`],
  ['Кадр', '<code>.shot</code>', '<div class="shot ds-shot"><img src="img/uk-goods.webp" alt="Уклад" loading="lazy"></div>'],
  ['Было и стало', '<code>js/ui/cmp.js</code>', cmp({ before: 'img/uklad/goods-was.webp', after: 'img/uklad/goods-now.webp', alt: 'Уклад', labels: cmpLabels() })],
  ['Ролик', '<code>js/ui/clip.js</code>', `<div class="shot clip">${clip('img/follow-live/full.mp4', 'img/follow-live/full.webp', 'Ролик', true)}</div>`],
];

// «--имя: значение» из блока; комментарии и @font-face не мешают
const vars = (css, head) => {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, ''), i = s.indexOf(head);
  if (i < 0) throw new Error(`ds.mjs: нет блока ${head}`);
  return Object.fromEntries([...s.slice(i + head.length, s.indexOf('}', i)).matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)].map((m) => [m[1], m[2].trim()]));
};
export function readTokens(ROOT) {
  const css = (f) => readFileSync(join(ROOT, `css/${f}.css`), 'utf8');
  const light = vars(css('tokens'), ':root{'), over = vars(css('dark'), '[data-theme="dark"]{'), dark = { ...light, ...over };
  const full = (set, v) => { let n = 0; while (/var\(/.test(v) && n++ < 9) v = v.replace(/var\((--[\w-]+)\)/g, (m, k) => set[k] ?? m); return v; };
  return Object.keys(dark).map((name) => ({ name, light: light[name] ? full(light, light[name]) : '', dark: full(dark, dark[name]), ref: name in over ? null : light[name].match(/^var\((--[\w-]+)\)$/)?.[1] }));
}

// адрес раздела латиницей: «Цвета по роли» → tsveta-po-roli
const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slug = (s) => [...s.toLowerCase()].map((c) => LAT[c] ?? c).join('').replace(/[^a-z\d]+/g, '-');
// меню слева — строки дерева сайта (css/tree.css), собирается из заголовков страницы: h2 — раздел, h3 — пункт внутри
const menu = (html) => {
  let kids = false;
  const out = [...html.matchAll(/<h([23]) id="([^"]+)">([^<]+)/g)].map(([, n, id, title]) => {
    const a = `<a class="tree-row" href="#${id}" style="--depth:${n - 2}"><span class="tree-label">${title}</span></a>`;
    const pre = n === '3' && !kids ? '<div class="ds-kids"><div class="tree-kids">' : n === '2' && kids ? '</div></div>' : '';
    kids = n === '3';
    return pre + a;
  }).join('\n');
  return kids ? `${out}</div></div>` : out;
};

const isColor = (v) => /^(#[\da-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))$/i.test(v);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const both = (x) => (!x.light ? `тёмная ${x.dark}` : x.light === x.dark ? x.light : `${x.light} · ${x.dark}`);
const cell = (x, look, val = both(x)) => `<div data-token="${x.name}">${look}<b>${x.name}</b><span>${esc(val)}</span></div>`;
const box = (style) => `<i style="${style}"></i>`;

// группа токенов: кто в неё входит и как выглядит. Первая подошедшая забирает токен
const GROUPS = [
  ['Палитра', (x) => isColor(x.dark) && /^--(gray|blue-(\d|a)|success)/.test(x.name), (x) => cell(x, box(`background:var(${x.name})`)), 'ds-sw'],
  ['Цвета по роли', (x) => isColor(x.dark), (x) => cell(x, box(`background:var(${x.name})`), x.ref || both(x)), 'ds-sw'],
  ['Цвета тегов', (x) => x.name.startsWith('--tag-'), (x) => cell(x, box(`background:hsl(var(${x.name}))`)), 'ds-sw'],
  ['Шрифты', (x) => /^--(sans|mono)$/.test(x.name), (x) => cell(x, `<p style="font-family:var(${x.name})">Кирилл Мещеряков 0123456789</p>`), 'ds-list'],
  ['Кегли', (x) => x.name.startsWith('--fs-'), (x) => { const lh = x.name.replace('--fs', '--lh'); return cell(x, `<p style="font:500 var(${x.name})/var(${lh}) var(--sans)">Продуктовый дизайнер</p>`); }, 'ds-list'],
  ['Высота строк', (x) => x.name.startsWith('--lh-'), (x) => cell(x, ''), 'ds-list'],
  ['Отступы', (x) => /^--s-\d+$/.test(x.name), (x) => cell(x, box(`width:var(${x.name});height:var(${x.name})`)), 'ds-sp'],
  ['Радиусы', (x) => x.name.startsWith('--r-'), (x) => cell(x, box(`border-radius:var(${x.name})`)), 'ds-rad'],
  ['Тени', (x) => /^--(sh-\d+|neon)$/.test(x.name), (x) => cell(x, box(`box-shadow:var(${x.name},none)`)), 'ds-sh'],
  ['Движение', (x) => /^--(t-|stagger|ease|spring|nudge|lift)/.test(x.name), (x) => cell(x, ''), 'ds-list'],
  ['Блюр', (x) => x.name.startsWith('--blur-'), (x) => cell(x, `<p style="filter:blur(var(${x.name}))">Продуктовый дизайнер</p>`), 'ds-list'],
  ['Сетка страницы', (x) => /^--(side-w|panel-w|col)$/.test(x.name), (x) => cell(x, ''), 'ds-list'],
  ['Прочее', () => true, (x) => cell(x, ''), 'ds-list'],
];

export function buildDs({ ROOT, MARK, version }) {
  const tokens = readTokens(ROOT), v = (n) => { const x = tokens.find((y) => y.name === n); if (!x) throw new Error(`ds.mjs: в правилах токен ${n}, а в css/tokens.css его нет`); return x.light; };
  const num = (n) => v(n).replace(/^\./, '0.').replace('.', ',').replace(/(\d)(ms|px|s)$/, (_, d, u) => `${d} ${{ ms: 'мс', px: 'px', s: 'с' }[u]}`);
  const tok = (n) => `<code>${n}</code> ${num(n)}`;
  const icons = [...new Set([...readFileSync(join(ROOT, 'js/icons.js'), 'utf8').matchAll(/^ {2}'?([\w-]+)'?: '</gm)].map((m) => m[1]))];

  const logo = readFileSync(join(ROOT, 'index.html'), 'utf8').match(/<a class="logo"[\s\S]*?<\/a>/)[0];

  const left = [...tokens];
  const groups = GROUPS.map(([title, is, draw, cls]) => {
    const own = left.filter(is); own.forEach((x) => left.splice(left.indexOf(x), 1));
    return own.length ? `<h2 id="${slug(title)}">${title}</h2>\n<div class="${cls}">${own.map(draw).join('\n')}</div>` : '';
  }).filter(Boolean);

  const main = `<main class="ds">
<h1>Дизайн-система kirmesch.ru</h1>
<p class="ds-lead">Цвета, отступы, шрифты и движение — <code>css/tokens.css</code> и <code>css/dark.css</code>. Если значения в темах разные, сначала светлая, потом тёмная.</p>

${groups.join('\n\n')}

<h2 id="${slug('Компоненты')}">Компоненты</h2>
${SAMPLES().map(([title, note, html]) => `<h3 id="${slug(title)}">${title}<span>${note}</span></h3>\n${html}`).join('\n')}

<h2 id="${slug('Значки')}">Значки</h2>
<div class="ds-icons">${icons.map((n) => `<div>${icon(n, /^(b-|telegram$|star$)/.test(n) ? 'ic fill' : 'ic')}${n}</div>`).join('\n')}</div>

<h2 id="${slug('Правила движения')}">Правила движения</h2>
<ul class="ds-rules">
  <li>${tok('--t-fast')} — цвет, фон, подсказка, исчезновение; ${tok('--t-mid')} — сдвиг, пружина, поповер; ${tok('--t-slow')} — появление блоков и фото. Очередь детей — шаг ${tok('--stagger')}.</li>
  <li><code>--ease</code> — для того, что плывёт; <code>--spring</code> — для отклика на руку. Бесконечные циклы (волна ссылки, солнце, облака) идут со своим периодом.</li>
  <li>${tok('--blur-s')} — смена значка, край кадра; ${tok('--blur-m')} — появление блоков и поповеров; ${tok('--blur-l')} — матовое стекло.</li>
  <li>В JS — <code>ms('--t-fast')</code> и <code>tok('--blur-m')</code> из <code>js/core/env.js</code>.</li>
  <li>Статусы не мигают и не пульсируют.</li>
</ul>

<h2 id="${slug('Правила наведения')}">Правила наведения</h2>
<ul class="ds-rules">
  <li>Ссылка в тексте — линия бежит волной. Слово с превью без перехода — синеет пунктир.</li>
  <li>Переход — стрелка сдвигается по своему направлению на ${tok('--nudge')}. → внутри сайта, ← назад, ↗ наружу или в новой вкладке, ↑ наверх.</li>
  <li>Карточка приподнимается (${tok('--lift')}), тень растёт до <code>--sh-3</code>.</li>
  <li>Строка списка заливается фоном <code>--wash</code>.</li>
</ul>

<h2 id="${slug('Общие правила')}">Общие правила</h2>
<ul class="ds-rules">
  <li>Высоты контролов 32 / 36 / 40, на телефоне 44–52. Кнопка 36, малая кнопка и кнопка-значок 32.</li>
  <li>Кнопка-значок поверх картинки или в оверлее — <code>.icon-btn.raised</code>, в увеличении и галерее — <code>.lg</code>.</li>
  <li>Кнопки только круглые, при нажатии сжимаются.</li>
  <li>Толщина линий значка совпадает с толщиной текста рядом. Значки — Lucide, мелкие стрелки толще.</li>
  <li>Иерархия внутри одного кегля — весом и цветом. Акцент один — <code>--blue</code> ${v('--blue')}, остальное серые.</li>
  <li>Кадр в кейсе — по ширине колонки текста (${tok('--col')}). На широком экране десктоп рядом с телефоном выходит за неё.</li>
  <li>Тёмная тема — по системе и по переключателю.</li>
  <li>Висячие предлоги и союзы склеиваются со следующим словом, тире не начинает строку (<code>js/core/typo.js</code>).</li>
  <li>Цвета тегов — только <code>--tag-*</code>.</li>
</ul>
</main>`;

  const page = `<!DOCTYPE html>
${MARK}
<html lang="ru" data-static>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Дизайн-система kirmesch.ru</title>
<meta name="robots" content="noindex">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="css/site.css?v=${version}">
<script>(function(){var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()</script>
<style>
  @media (min-width:761px){body{grid-template-columns:var(--side-w) minmax(0,1fr)}}
  .side-top{gap:4px}.side-top .logo{margin-right:auto}
  @media (min-width:761px){.ds-menu{display:none}}
  .tree-pill{transition:transform var(--t-mid) var(--ease),width var(--t-mid) var(--ease),opacity var(--t-fast)}
  /* пункты раздела раскрыты, пока он на экране */
  .ds-kids{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows var(--t-mid) var(--ease),visibility 0s var(--t-mid)}
  .ds-kids.open{grid-template-rows:1fr;visibility:visible;transition-delay:0s}
  @media (max-width:760px){.nav-open .side{background:var(--bg)}.nav-open .ds-kids{grid-template-rows:1fr;visibility:visible}}
  .ds{width:100%;max-width:760px;margin:0 auto;padding:64px 24px 120px}
  .ds [id]{scroll-margin-top:32px}
  @media (max-width:760px){.ds{padding:32px 20px 96px}.ds [id]{scroll-margin-top:80px}}
  .ds>h2,.ds h3{font-size:var(--fs-caption);line-height:var(--lh-caption);font-weight:500;color:var(--ink-3);margin:48px 0 14px}
  .ds h3{margin:32px 0 10px;color:var(--ink)}
  .ds h3 span{margin-left:8px;font-weight:400;color:var(--ink-3)}
  .ds-lead,.ds-rules{color:var(--ink-2)}
  .ds-rules{padding-left:18px}.ds-rules li{margin:6px 0}
  .ds code,.ds [data-token] b,.ds [data-token] span{font:400 var(--fs-caption)/var(--lh-caption) var(--mono)}
  .ds [data-token] b{display:block;color:var(--ink)}
  .ds [data-token] span{display:block;color:var(--ink-3);overflow-wrap:anywhere}
  .ds [data-token] i{display:block;margin-bottom:6px}
  .ds-sw,.ds-sh,.ds-rad{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px 12px}
  .ds-sw i{height:44px;border-radius:var(--r-4);box-shadow:0 0 0 1px var(--line)}
  .ds-sh{gap:28px}.ds-sh i{height:56px;border-radius:var(--r-6);background:var(--paper)}
  .ds .ds-sh i{margin-bottom:16px}
  .ds-rad i{width:56px;height:56px;background:var(--wash);box-shadow:inset 0 0 0 1px var(--gray-300)}
  .ds-sp{display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px}.ds-sp i{background:var(--blue)}
  .ds-list>div{padding:8px 0;border-top:1px solid var(--line)}
  .ds-row,.ds-pops{display:flex;flex-wrap:wrap;align-items:center;gap:16px}
  .ds-form{display:grid;gap:12px;max-width:320px}
  .ds .tags{margin-top:0}
  .ds .rows>div{display:grid}.ds .rows dt{position:static;text-align:left}
  .ds-pops{align-items:flex-start;gap:24px}
  .ds-pops .pop{position:static;transform:none}
  .ds-pop{padding:7px 10px}
  .ds-shot{max-width:360px;cursor:default}
  .ds .shot.clip{max-width:360px}
  .ds-icons{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:16px 12px;font:var(--fs-caption)/var(--lh-caption) var(--mono);color:var(--ink-3)}
  .ds-icons .ic{display:block;width:20px;height:20px;margin-bottom:6px;color:var(--ink)}
</style>
</head>
<body>
<aside class="side" aria-label="Разделы">
  <div class="side-top">${logo}<button class="icon-btn" id="theme" aria-label="Тема">${icon('moon')}</button><button class="icon-btn ds-menu" id="menu" aria-label="Меню" aria-expanded="false">${icon('menu')}</button></div>
  <nav class="tree"><div class="tree-list"><span class="tree-pill" aria-hidden="true"></span>
${menu(main)}
</div></nav>
</aside>
${main}
<script type="module">
  import { $, $$, reduce } from './js/core/env.js';
  import { segMount } from './js/ui/seg.js';
  import { initCmp } from './js/ui/cmp.js';
  import { useLang } from './js/i18n.js';
  import { video } from './js/fx/video.js';
  $$('.seg').forEach((el) => segMount(el));
  initCmp();
  useLang('ru').then(() => video(document));
  $$('.range').forEach((r) => r.addEventListener('input', () => r.style.setProperty('--fill', r.value / 100)));
  $('#theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark'; };
  document.addEventListener('click', (e) => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });

  // меню: синяя плашка стоит на разделе, который сейчас на экране
  const tree = $('.tree'), list = $('.tree-list'), pill = $('.tree-pill'), links = $$('.tree-row', list);
  const heads = links.map((a) => document.getElementById(a.hash.slice(1)));
  let cur = null, hold = 0, idle;
  const place = () => {
    const a = cur.getBoundingClientRect(), b = list.getBoundingClientRect();
    pill.style.cssText = \`width:\${a.width}px;height:\${a.height}px;transform:translate(\${a.left - b.left}px,\${a.top - b.top}px)\`;
  };
  const mark = (a) => {
    if (a === cur) return;
    cur?.classList.remove('on'); cur?.removeAttribute('aria-current');
    cur = a; a.classList.add('on'); a.setAttribute('aria-current', 'true');
    const own = a.closest('.ds-kids') || (a.nextElementSibling?.matches('.ds-kids') ? a.nextElementSibling : null);
    $$('.ds-kids').forEach((k) => k.classList.toggle('open', k === own));
    place();
    // меню длиннее экрана — подкручиваем его к пункту, саму страницу не трогаем
    const r = a.getBoundingClientRect(), t = tree.getBoundingClientRect();
    if (r.top < t.top + 40 || r.bottom > t.bottom - 40) tree.scrollTo({ top: tree.scrollTop + r.top - t.top - t.height / 2, behavior: reduce ? 'auto' : 'smooth' });
  };
  const spy = () => {
    if (hold) return;
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    let i = heads.length - 1;
    if (!end) while (i > 0 && heads[i].getBoundingClientRect().top > 120) i--;
    mark(links[i]);
  };
  // нажатый пункт держится, пока страница едет к разделу
  const release = () => { clearTimeout(idle); idle = setTimeout(() => { hold = 0; }, 160); };
  const nav = (open) => { document.body.classList.toggle('nav-open', open); $('#menu').setAttribute('aria-expanded', open); };
  links.forEach((a, i) => a.addEventListener('click', (e) => {
    e.preventDefault();
    nav(false); hold = 1; mark(a); release();
    history.replaceState(null, '', a.hash);
    heads[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }));
  $('#menu').onclick = () => { nav(!document.body.classList.contains('nav-open')); place(); };
  addEventListener('scroll', () => { if (hold) release(); else spy(); }, { passive: true });
  new ResizeObserver(() => cur && place()).observe(list);
  spy();
</script>
</body>
</html>
`;
  writeFileSync(join(ROOT, 'ds.html'), imgTags(page, ROOT));
}
