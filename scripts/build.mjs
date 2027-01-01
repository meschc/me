// build.mjs — собирает отдельную HTML-страницу на каждый адрес сайта, чтобы поисковики видели текст.
// Берёт index.html как оболочку, вставляет в <main id="view"> готовый экран, ставит title, description,
// canonical, баннер og:image и разметку schema.org. Пишет /<адрес>/index.html, 404.html, sitemap.xml.
// Запуск: node scripts/build.mjs (в CI и после импорта постов это делается само).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { imgSize, imgTags } from './imgsize.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://kirmesch.ru';
const MARK = '<!-- собрано scripts/build.mjs, руками не править -->';

// все стили сайта одним файлом css/site.css: порядок важен. Правим отдельные файлы, site.css руками не трогаем
const CSS = 'tokens base controls icons pop shell tree panel page home works case posters widgets blog mnav sky stars dark'.split(' ');
writeFileSync(join(ROOT, 'css/site.css'), `/* собрано scripts/build.mjs из css/*.css, руками не править */\n${CSS.map((n) => readFileSync(join(ROOT, `css/${n}.css`), 'utf8').trim()).join('\n')}\n`);

// кадры, у которых есть копия под телефон (scripts/img-phone.py): путь → размер оригинала
const walk = (dir) => (existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : [`${dir}/${e.name}`])) : []);
writeFileSync(join(ROOT, 'js/imgset.js'), `// собрано scripts/build.mjs из img/m/, руками не править\nexport const PHONE = ${JSON.stringify(Object.fromEntries(walk('img/m').sort().map((f) => f.replace('img/m/', 'img/')).map((f) => [f, imgSize(join(ROOT, f))]))).replaceAll('],', '],\n ')};\n`);

// модули, без которых страница не рисуется: браузер берёт их сразу все, а не цепочкой один за другим
const modules = new Set();
const follow = (file) => { for (const [, to] of readFileSync(join(ROOT, file), 'utf8').matchAll(/^(?:import|export)\b[^;'"]*?from '(\.[^']+)'|^import '(\.[^']+)'/gm)) { const f = join(dirname(file), to); if (!modules.has(f)) { modules.add(f); follow(f); } } };
follow('js/main.js');
// остальные модули (небо, редактор) грузятся позже, но версию в адресе получают тоже
const scripts = walk('js').filter((f) => f.endsWith('.js') && f !== 'js/main.js' && !f.startsWith('js/vendor/')).sort();

// виды написаны для браузера: даём им минимум окружения
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = { search: '', pathname: '/', hash: '' };
globalThis.document = { documentElement: { lang: 'ru' } };
globalThis.fetch = async (u) => {
  const f = join(ROOT, String(u).replace(/^\//, ''));
  const ok = existsSync(f);
  return { ok, json: async () => JSON.parse(readFileSync(f, 'utf8')), text: async () => readFileSync(f, 'utf8') };
};

const i18n = await import('../js/i18n.js');
const { staticHtml } = i18n;
await i18n.useLang('ru');
const { works, shown, me, site, cv } = await import('../js/data.js');
const home = await import('../js/views/home.js');
const work = await import('../js/views/work.js');
const kase = await import('../js/views/case.js');
const pages = await import('../js/views/pages.js');
const blog = await import('../js/views/blog.js');
const { worksOf } = await import('../js/links.js');
const cvDoc = await import('../js/views/cv.js');
const worksPage = await import('../js/views/works.js');
const { localize } = await import('../js/router.js');

const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// описание до 160 знаков, обрезаем по слову
const cut = (t, n = 160) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,.:;—–-]+$/, '') + '…');
const LANGS = ['ru', 'en'];
// адрес страницы на языке: русский в корне, английский под /en/
const link = (route, l = 'ru') => SITE + (l === 'en' ? '/en' : '') + (route ? `/${route}/` : '/');
// баннер страницы: og/<адрес>.jpg или og/en-<адрес>.jpg (scripts/og.mjs); нет английского — русский, нет и его — общий
const banner = (route, l) => {
  const name = (route || 'home').replace(/\//g, '-');
  const f = [l === 'en' && `og/en-${name}.jpg`, `og/${name}.jpg`].find((x) => x && existsSync(join(ROOT, x)));
  return `${SITE}/${f || 'og.png'}`;
};

const CV = 'kirill-meshcheriakov'; // резюме отдельной страницей
const NAME_RU = 'Кирилл Мещеряков';
const posts = await blog.visible();

// страницы на одном языке. Тексты описаний — из словаря (i18n) там, где у английского нет своих
async function pagesFor(l) {
  await i18n.useLang(l);
  const ru = l === 'ru', NAME = me.name;
  const person = { '@type': 'Person', '@id': `${SITE}/#person`, image: `${SITE}/img/me.webp`, name: NAME_RU, alternateName: 'Kirill Meshcheriakov', url: link('', l), jobTitle: me.role, email: `mailto:${me.email}`,
    sameAs: me.profiles };
  const web = { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'kirmesch.ru', url: `${SITE}/`, inLanguage: LANGS, publisher: { '@id': `${SITE}/#person` } };
  // разметка страницы: сама вещь и путь к ней (главная → раздел → страница)
  const T = i18n.t;
  const graph = (thing, ...path) => ({ '@context': 'https://schema.org', '@graph': [thing, ...(path.length ? [{ '@type': 'BreadcrumbList',
    itemListElement: [[T('nav.home'), ''], ...path].map(([name, r], i) => ({ '@type': 'ListItem', position: i + 1, name, item: link(r, l) })) }] : [])] });
  const pageLd = (type, route, name, more = {}) => graph({ '@type': type, inLanguage: l, name, url: link(route, l), isPartOf: { '@id': `${SITE}/#site` }, ...more }, [name, route]);
  const list = [
    { route: '', title: home.title(), desc: ru ? `${NAME}, продуктовый дизайнер. ${me.about}` : `${NAME}, ${me.role.toLowerCase()}. ${me.about}`, html: home.html(),
      ld: { '@context': 'https://schema.org', '@graph': [{ '@type': 'ProfilePage', inLanguage: l, url: link('', l), mainEntity: person }, web] }, updated: site.updated },
    ...works.map((w) => ({ route: w.id, title: `${w.title} · ${NAME}`, desc: w.id === 'posters' ? i18n.t('works.posters.meta') : `${w.lead}. ${plain(w.desc)}`,
      html: w.case ? null : work.html(w.id), kase: !!w.case, updated: w.updated, off: w.hidden,
      ld: graph({ '@type': 'CreativeWork', inLanguage: l, name: w.title, description: w.lead, author: person, url: link(w.id, l), ...(w.img ? { image: `${SITE}/${w.img}` } : {}),
        ...(w.fresh ? { datePublished: w.fresh } : {}), ...(w.updated ? { dateModified: w.updated } : {}),
        ...(w.video && w.fresh ? { video: { '@type': 'VideoObject', name: w.title, description: w.lead, thumbnailUrl: `${SITE}/${w.img}`, contentUrl: `${SITE}/${w.video}`, uploadDate: `${w.fresh}T12:00:00+03:00` } } : {}) },
      [T('nav.works'), 'works'], [w.title, w.id]) })),
    { route: 'works', title: `${i18n.t('nav.works')} · ${NAME}`, desc: ru ? `Все работы Кирилла Мещерякова: продукты, эксперименты, сайты для клиентов. ${shown().map((w) => w.title).join(', ')}.` : `${i18n.t('ui.worksSub')}: ${shown().map((w) => w.title).join(', ')}.`, html: worksPage.html(),
      ld: pageLd('CollectionPage', 'works', T('nav.works'), { mainEntity: { '@type': 'ItemList', itemListElement: shown().map((w, i) => ({ '@type': 'ListItem', position: i + 1, name: w.title, url: link(w.id, l) })) } }) },
    { route: 'about', title: `${i18n.t('nav.about')} · ${NAME}`, desc: plain(pages.about()).replace(new RegExp(`^${i18n.t('ui.aboutTitle')}\\s*`), ''), html: pages.about(), ld: pageLd('AboutPage', 'about', T('nav.about'), { mainEntity: person }) },
    { route: 'contacts', title: `${i18n.t('nav.contacts')} · ${NAME}`, desc: ru ? 'Как связаться с Кириллом Мещеряковым: Telegram, почта, Телеканал, X, GitHub. Отвечаю в течение дня.' : `${NAME}: Telegram, email, X, GitHub. ${i18n.t('ui.contactsSub')}.`, html: pages.contacts(), ld: pageLd('ContactPage', 'contacts', T('nav.contacts'), { mainEntity: person }) },
    { route: 'cv', title: i18n.t('cv.title', { name: NAME }), desc: ru ? 'Резюме продуктового дизайнера Кирилла Мещерякова: опыт, проекты, навыки и контакты. Можно скачать PDF.' : `${NAME}, ${i18n.t('ui.cvSub').replace(/^./, (c) => c.toLowerCase())}`, html: pages.cv(), ld: pageLd('WebPage', 'cv', T('nav.cv'), { about: person }) },
    { route: 'blog', title: `${i18n.t('nav.blog')} · ${NAME}`, desc: ru ? 'Тексты из Телеканала Кирилла Мещерякова: дизайн, разборы интерфейсов, свои проекты.' : plain(i18n.t('ui.blogSub')), html: await blog.html('blog'), updated: posts[0]?.date,
      ld: pageLd('Blog', 'blog', T('nav.blog'), { author: person }) },
    // посты пишутся только по-русски: английская страница поста — та же русская, поэтому её canonical ведёт на русскую
    ...await Promise.all(posts.map(async (p) => ({ route: `blog/${p.id}`, title: `${p.title || 'Пост'} · ${NAME}`, desc: blog.summary(p) || p.title || 'Пост из Телеканала',
      html: await blog.html(`blog/${p.id}`), updated: p.date, type: 'article', single: true,
      ld: graph({ '@type': 'BlogPosting', inLanguage: 'ru', headline: p.title || 'Пост', datePublished: p.date, author: person, url: link(`blog/${p.id}`),
        ...(blog.picture(p) ? { image: `${SITE}/${blog.picture(p)}` } : {}), ...(worksOf(p).length ? { about: worksOf(p).map((w) => ({ '@type': 'CreativeWork', name: w.title, url: link(w.id) })) } : {}) }, [T('nav.blog'), 'blog'], [p.title || 'Пост', `blog/${p.id}`]) }))),
  ];
  for (const p of list) if (p.kase) p.html = await kase.html(p.route);
  // «В блоге» у работы — тоже сразу, чтобы связь видели поисковики
  for (const w of works) {
    const p = list.find((x) => x.route === w.id), h = await blog.mentions(w.id);
    if (h) p.html = p.html.replace(/(<section class="case-blog"[^>]*?) hidden(>[\s\S]*?data-mentions="[^"]*">)/, (s, a, b) => a + b + h);
  }
  // на главной блок «свежие посты» заполняется в браузере; в собранной версии ставим их сразу
  const latest = await blog.latest();
  list[0].html = list[0].html.replace(/(<[^>]*data-latest[^>]*>)\s*(<\/)/, `$1${latest}$2`);
  for (const p of list) { p.lang = l; p.html = imgTags(localize(p.html), ROOT); }
  return list;
}

// оболочка: index.html без собранного экрана и без прежних меток
const shell = readFileSync(join(ROOT, 'index.html'), 'utf8')
  .replace(MARK + '\n', '')
  .replace(/<main id="view"[^>]*>[\s\S]*?<\/main>/, '<main id="view" class="view" tabindex="-1"></main>')
  .replace(/\n?<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
  .replace(/\n?<meta name="robots"[^>]*>/g, '')
  .replace(/\n?<link rel="alternate" hreflang[^>]*>/g, '')
  // стили и скрипт с версией сайта в адресе: после выкладки браузер не смешает свежую страницу со старым CSS из кэша
  .replace(/((?:href|src)="(?:css|js)\/[\w./-]+\.(?:css|js))(?:\?v=[\w.]+)?"/g, `$1?v=${site.version}"`)
  .replace(/\n?<link rel="modulepreload"[^>]*>/g, '')
  .replace(/\n?<script type="importmap">[\s\S]*?<\/script>/g, '')
  // та же версия у всех модулей: без неё старая страница из кэша берёт свой старый CSS, но уже новые модули
  .replace('<script type="module" src="js/main.js', () => `<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(scripts.map((f) => [`/${f}`, `/${f}?v=${site.version}`])) })}</script>
${[...modules].map((f) => `<link rel="modulepreload" href="${f}?v=${site.version}">`).join('\n')}\n<script type="module" src="js/main.js`)
  .replace(/\n?<meta property="og:locale[^>]*>/g, '');

const OG_LOCALE = { ru: 'ru_RU', en: 'en_US' };
const meta = (html, { route, title, desc, type = 'website', ld, noindex, lang = 'ru', single }) => {
  // у поста одна настоящая страница — русская; у остальных обе языковые версии ссылаются друг на друга
  const d = esc(cut(desc)), t = esc(title), u = link(route, single ? 'ru' : lang), img = banner(route, single ? 'ru' : lang);
  const set = (re, val) => { if (!re.test(html)) throw new Error(`в index.html нет ${re}`); html = html.replace(re, val); };
  set(/<title>[\s\S]*?<\/title>/, `<title>${t}</title>`);
  set(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${d}">`);
  set(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${u}">`);
  set(/<meta property="og:type" content="[^"]*">/, `<meta property="og:type" content="${type}">`);
  set(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${u}">`);
  set(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${t}">`);
  set(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${d}">`);
  set(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${img}">`);
  set(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${img}">`);
  const alt = single || noindex ? '' : [...LANGS.map((l) => `\n<link rel="alternate" hreflang="${l}" href="${link(route, l)}">`), `\n<link rel="alternate" hreflang="x-default" href="${link(route)}">`].join('');
  const loc = `\n<meta property="og:locale" content="${OG_LOCALE[lang]}">` + (single ? '' : LANGS.filter((l) => l !== lang).map((l) => `\n<meta property="og:locale:alternate" content="${OG_LOCALE[l]}">`).join(''));
  html = html.replace(/(<link rel="canonical" href="[^"]*">)/, `$1${alt}`).replace(/(<meta property="og:site_name"[^>]*>)/, `$1${loc}`);
  const extra = (noindex ? '\n<meta name="robots" content="noindex">' : '') + (ld ? `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` : '');
  return html.replace('</title>', `</title>${extra}`);
};

const write = (file, text) => { mkdirSync(dirname(join(ROOT, file)), { recursive: true }); writeFileSync(join(ROOT, file), text); };
const pagesList = [];
// английские собираем первыми, русские последними: после сборки язык остаётся русским (резюме ниже — по-русски)
for (const l of [...LANGS].reverse()) {
  const list = await pagesFor(l);
  const frame = localize(staticHtml(shell));
  const page = (p) => meta(frame, p).replace('<!DOCTYPE html>', `<!DOCTYPE html>\n${MARK}`)
    .replace('<main id="view" class="view" tabindex="-1"></main>', `<main id="view" class="view" tabindex="-1" data-prerendered>${p.html}</main>`);
  const dir = l === 'ru' ? '' : `${l}/`;
  for (const p of list) write(dir + (p.route ? `${p.route}/index.html` : 'index.html'), page(p));
  pagesList.unshift(...list);
}
await i18n.useLang('ru');
write('404.html', meta(shell, { route: '', title: `Страница не найдена · ${NAME_RU}`, desc: 'Такой страницы нет. Перейдите на главную.', noindex: true }).replace('<!DOCTYPE html>', `<!DOCTYPE html>\n${MARK}`));

// посты, которые скрыли, убираем вместе с их страницами
const live = new Set(posts.map((p) => String(p.id)));
for (const b of ['blog', 'en/blog']) for (const d of readdirSync(join(ROOT, b), { withFileTypes: true })) {
  const f = join(ROOT, b, d.name, 'index.html');
  if (d.isDirectory() && /^\d+$/.test(d.name) && !live.has(d.name) && existsSync(f) && readFileSync(f, 'utf8').includes(MARK)) rmSync(join(ROOT, b, d.name), { recursive: true });
}
if (existsSync(join(ROOT, 'og'))) for (const f of readdirSync(join(ROOT, 'og'))) {
  const id = f.match(/^blog-(\d+)\.jpg$/)?.[1];
  if (id && !live.has(id)) rmSync(join(ROOT, 'og', f));
}

// резюме: русская версия прямо в kirill-meshcheriakov/index.html, чтобы файл читался без JS и совпадал с сайтом
{
  const f = join(ROOT, CV, 'index.html');
  // описание — то же, что у страницы /cv/; телефон в разметку не кладём
  const p = pagesList.find((x) => x.route === 'cv' && x.lang === 'ru');
  const ld = { '@context': 'https://schema.org', '@type': 'ProfilePage', inLanguage: 'ru', url: `${SITE}/${CV}/`, dateModified: cv.updated, mainEntity: p.ld['@graph'][0].about };
  const src = readFileSync(f, 'utf8');
  const out = src.replace(/<!-- cv -->[\s\S]*?<!-- \/cv -->/, `<!-- cv -->${cvDoc.html()}\n<!-- /cv -->`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(cvDoc.title())}</title>`)
    .replace(/<!-- meta -->[\s\S]*?<!-- \/meta -->/, () => `<!-- meta -->\n    <meta name="description" content="${esc(cut(p.desc))}">\n    <link rel="canonical" href="${SITE}/${CV}/">\n    <script type="application/ld+json">${JSON.stringify(ld)}</script>\n    <!-- /meta -->`);
  if (!out.includes('<!-- cv -->')) throw new Error('в kirill-meshcheriakov/index.html нет меток <!-- cv --><!-- /cv -->');
  writeFileSync(f, out);
}

// llms.txt и llms-full.txt для языковых моделей (RU в корне, EN в /en/) — из тех же данных
await (await import('./llms.mjs')).buildLlms({ ROOT, SITE, link, write });

// библиотека книг: library/books/*.json → library/index.html
(await import('./library.mjs')).buildLibrary({ ROOT, SITE, email: me.email });

// «Домашняя страница»: комнаты по своим адресам
(await import('./homepage.mjs')).buildHomepage({ ROOT, SITE });

// дизайн-система /ds.html: токены из css, образцы из компонентов сайта
(await import('./ds.mjs')).buildDs({ ROOT, MARK, version: site.version });

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...pagesList.filter((p) => !p.off && !(p.single && p.lang !== 'ru')).map((p) => [link(p.route, p.lang), day(p.updated), p.single ? '' : LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${link(p.route, l)}"/>`).join('')]), [`${SITE}/${CV}/`, day(cv.updated), ''], [`${SITE}/library/`, null, ''], [`${SITE}/homepage/`, null, '']]
  .map(([u, d, alt]) => `  <url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}${alt}</url>`).join('\n')}
</urlset>
`);
console.log(`собрано страниц: ${pagesList.length} + 404, sitemap.xml`);
