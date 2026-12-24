// library.mjs — страница библиотеки library/index.html: кладёт в неё книги из library/books/*.json, описание, микроразметку и версии файлов.
// Зовёт build.mjs. Руками правим library/index.html вне меток, app.js, add.js, style.css и сами книги.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const pl = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c}`;
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

export function buildLibrary({ ROOT, SITE, email }) {
  const at = (f) => join(ROOT, 'library', f), read = (f) => readFileSync(at(f), 'utf8'), url = `${SITE}/library/`;
  const books = readdirSync(at('books')).filter((f) => /^\d+\.json$/.test(f)).map((f) => ({ ...JSON.parse(read(`books/${f}`)), i: parseInt(f, 10) })).sort((a, b) => a.i - b.i);
  const ver = createHash('sha1').update(['ui.js', 'ruka.js', 'row.js', 'app.js', 'add.js', 'style.css'].map(read).join('')).digest('hex').slice(0, 8);
  const count = `${pl(books.length, 'книга', 'книги', 'книг')}, прочитано ${books.filter((x) => x.s !== 'Не прочитано').length}`;
  const title = 'Личная библиотека Кирилла Мещерякова', desc = `${count}: фантастика, дизайн, романы, психология и наука. Обложки, оценки, рецензии и статистика чтения.`;
  const me = { '@type': 'Person', '@id': `${SITE}/#me`, name: 'Кирилл Мещеряков', url: SITE };
  const book = (x) => {
    const au = x.a.split(',').map((s) => s.trim()).filter((s) => s && s !== 'Сборник'), fm = { Аудио: 'AudiobookFormat', Электронная: 'EBook' }[x.f];
    return { '@type': 'Book', name: x.t, image: `${url}k/${x.i}.webp`, ...(au.length && { author: au.map((name) => ({ '@type': 'Person', name })) }), ...(x.g?.length && { genre: x.g }),
      ...(/^\d{4}$/.test(x.y) && { datePublished: x.y }), ...(x.ln && { inLanguage: x.ln === 'Английский' ? 'en' : 'ru' }), ...(x.tr && { translator: x.tr.split(',').map((name) => ({ '@type': 'Person', name: name.trim() })) }), ...(x.f !== 'Аудио' && /^\d+$/.test(x.p) && { numberOfPages: +x.p }), ...(fm && { bookFormat: `https://schema.org/${fm}` }),
      ...(x.isbn && { isbn: x.isbn }), ...(x.e && { publisher: { '@type': 'Organization', name: x.e } }), ...(x.l && { description: x.l }), ...(x.v && { review: { '@type': 'Review', author: { '@id': `${SITE}/#me` }, reviewBody: x.v } }) };
  };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CollectionPage', '@id': url, url, name: title, description: desc, inLanguage: 'ru', author: me, isPartOf: { '@id': `${SITE}/#site` }, primaryImageOfPage: `${url}og.jpg`,
      mainEntity: { '@type': 'ItemList', numberOfItems: books.length, itemListElement: books.map((x, n) => ({ '@type': 'ListItem', position: n + 1, item: book(x) })) } },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'kirmesch.ru', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: title, item: url }] }] };
  // счётчик тот же, что на всём сайте
  const metrika = readFileSync(join(ROOT, 'index.html'), 'utf8').match(/<script>\s*\/\* счётчик[\s\S]*?<\/script>/)[0];
  const head = `<title>${title}</title>
<meta name="description" content="${desc}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="canonical" href="${url}"><meta name="theme-color" content="#f7f7f5">
<meta property="og:type" content="website"><meta property="og:locale" content="ru_RU"><meta property="og:site_name" content="kirmesch.ru"><meta property="og:url" content="${url}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:image" content="${url}og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${title}"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" as="font" type="font/woff2" href="f/eb-garamond-cyrillic.woff2" crossorigin><link rel="preload" as="font" type="font/woff2" href="f/golos-text-cyrillic-wght-normal.woff2" crossorigin>
<link rel="stylesheet" href="style.css?v=${ver}">
<script type="application/ld+json">${json(ld)}</script>
${metrika}`;
  const put = (s, k, v) => { const re = new RegExp(`<!-- ${k} -->[\\s\\S]*?<!-- /${k} -->`); if (!re.test(s)) throw new Error(`в library/index.html нет метки ${k}`); return s.replace(re, () => `<!-- ${k} -->${v}<!-- /${k} -->`); };
  let s = read('index.html').replace(/data-mail="[^"]*"/, `data-mail="${email}"`);
  s = put(s, 'head', head); s = put(s, 'cnt', count);
  s = put(s, 'books', `<script type="application/json" id="bk">${json(books)}</script>\n${['ui', 'ruka', 'row', 'app'].map((f) => `<script src="${f}.js?v=${ver}"></script>`).join('')}`);
  writeFileSync(at('index.html'), s);
  return books.length;
}
