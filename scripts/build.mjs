// build.mjs — собирает отдельную HTML-страницу на каждый адрес сайта, чтобы поисковики видели текст.
// Берёт index.html как оболочку, вставляет в <main id="view"> готовый экран, ставит title, description,
// canonical, баннер og:image и разметку schema.org. Пишет /<адрес>/index.html, 404.html, sitemap.xml.
// Запуск: node scripts/build.mjs (в CI и после импорта постов это делается само).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://kirmesch.ru';
const MARK = '<!-- собрано scripts/build.mjs, руками не править -->';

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
await i18n.useLang('ru');
const { works, me, site } = await import('../js/data.js');
const home = await import('../js/views/home.js');
const work = await import('../js/views/work.js');
const kase = await import('../js/views/case.js');
const pages = await import('../js/views/pages.js');
const blog = await import('../js/views/blog.js');
const cvDoc = await import('../js/views/cv.js');
const worksPage = await import('../js/views/works.js');

const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const plain = (h) => String(h).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// описание до 160 знаков, обрезаем по слову
const cut = (t, n = 160) => (t.length <= n ? t : t.slice(0, t.lastIndexOf(' ', n - 1)).replace(/[,.:;—–-]+$/, '') + '…');
const NAME = 'Кирилл Мещеряков';
const link = (route) => SITE + (route ? `/${route}/` : '/');
// баннер страницы: og/<адрес>.jpg (scripts/og.mjs), если он есть, иначе общий
const banner = (route) => {
  const f = `og/${(route || 'home').replace(/\//g, '-')}.jpg`;
  return `${SITE}/${existsSync(join(ROOT, f)) ? f : 'og.png'}`;
};

const person = { '@type': 'Person', name: NAME, alternateName: 'Kirill Meshcheryakov', url: SITE + '/', jobTitle: me.role, email: `mailto:${me.email}`,
  sameAs: ['https://themeschc.t.me', 'https://x.com/kirillmeschc', 'https://github.com/meschc', 'https://layers.to/kirill', 'https://vc.ru/id1349754', 'https://www.behance.net/kirillmeschc'] };

const posts = await blog.visible();
const pagesList = [
  { route: '', title: home.title(), desc: `${NAME}, продуктовый дизайнер и разработчик. ${me.about}`, html: home.html(),
    ld: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: person }, updated: site.updated },
  ...works.map((w) => ({ route: w.id, title: `${w.title} · ${NAME}`, desc: `${w.lead}. ${plain(w.desc)}`,
    html: w.case ? null : work.html(w.id), kase: !!w.case, updated: w.updated,
    ld: { '@context': 'https://schema.org', '@type': 'CreativeWork', name: w.title, description: w.lead, author: person, url: link(w.id), ...(w.img ? { image: `${SITE}/${w.img}` } : {}) } })),
  { route: 'works', title: `Работы · ${NAME}`, desc: `Все работы Кирилла Мещерякова: продукты, эксперименты, сайты для клиентов. ${works.map((w) => w.title).join(', ')}.`, html: worksPage.html() },
  { route: 'about', title: `Кто я · ${NAME}`, desc: plain(pages.about()).replace(/^Кто я\s*/, ''), html: pages.about() },
  { route: 'contacts', title: `Контакты · ${NAME}`, desc: 'Как связаться с Кириллом Мещеряковым: Telegram, почта, Телеканал, X, GitHub. Отвечаю в течение дня.', html: pages.contacts() },
  { route: 'cv', title: `Резюме · ${NAME}`, desc: 'Резюме продуктового дизайнера Кирилла Мещерякова: опыт, проекты, навыки и контакты. Можно скачать PDF.', html: pages.cv() },
  { route: 'blog', title: `Блог · ${NAME}`, desc: 'Тексты из Телеканала Кирилла Мещерякова: дизайн, разборы интерфейсов, свои проекты.', html: await blog.html('blog'), updated: posts[0]?.date },
  ...await Promise.all(posts.map(async (p) => ({ route: `blog/${p.id}`, title: `${p.title || 'Пост'} · ${NAME}`, desc: blog.summary(p) || p.title || 'Пост из Телеканала',
    html: await blog.html(`blog/${p.id}`), updated: p.date, type: 'article',
    ld: { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title || 'Пост', datePublished: p.date, author: person, url: link(`blog/${p.id}`),
      ...(p.media[0] ? { image: `${SITE}/${p.media[0].src}` } : {}) } }))),
];
for (const p of pagesList) if (p.kase) p.html = await kase.html(p.route);

// на главной блок «свежие посты» заполняется в браузере; в собранной версии ставим их сразу
const latest = await blog.latest();
pagesList[0].html = pagesList[0].html.replace(/(<[^>]*data-latest[^>]*>)\s*(<\/)/, `$1${latest}$2`);

// оболочка: index.html без собранного экрана и без прежних меток
const shell = readFileSync(join(ROOT, 'index.html'), 'utf8')
  .replace(MARK + '\n', '')
  .replace(/<main id="view"[^>]*>[\s\S]*?<\/main>/, '<main id="view" class="view" tabindex="-1"></main>')
  .replace(/\n?<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
  .replace(/\n?<meta name="robots"[^>]*>/g, '');

const meta = (html, { route, title, desc, type = 'website', ld, noindex }) => {
  const d = esc(cut(desc)), t = esc(title), u = link(route), img = banner(route);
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
  const extra = (noindex ? '\n<meta name="robots" content="noindex">' : '') + (ld ? `\n<script type="application/ld+json">${JSON.stringify(ld)}</script>` : '');
  return html.replace('</title>', `</title>${extra}`);
};

const page = (p) => meta(shell, p).replace('<!DOCTYPE html>', `<!DOCTYPE html>\n${MARK}`)
  .replace('<main id="view" class="view" tabindex="-1"></main>', `<main id="view" class="view" tabindex="-1" data-prerendered>${p.html}</main>`);

const write = (file, text) => { mkdirSync(dirname(join(ROOT, file)), { recursive: true }); writeFileSync(join(ROOT, file), text); };
for (const p of pagesList) write(p.route ? `${p.route}/index.html` : 'index.html', page(p));
write('404.html', meta(shell, { route: '', title: `Страница не найдена · ${NAME}`, desc: 'Такой страницы нет. Перейдите на главную.', noindex: true }).replace('<!DOCTYPE html>', `<!DOCTYPE html>\n${MARK}`));

// посты, которые скрыли, убираем вместе с их страницами
const live = new Set(posts.map((p) => String(p.id)));
for (const d of readdirSync(join(ROOT, 'blog'), { withFileTypes: true })) {
  const f = join(ROOT, 'blog', d.name, 'index.html');
  if (d.isDirectory() && /^\d+$/.test(d.name) && !live.has(d.name) && existsSync(f) && readFileSync(f, 'utf8').includes(MARK)) rmSync(join(ROOT, 'blog', d.name), { recursive: true });
}
if (existsSync(join(ROOT, 'og'))) for (const f of readdirSync(join(ROOT, 'og'))) {
  const id = f.match(/^blog-(\d+)\.jpg$/)?.[1];
  if (id && !live.has(id)) rmSync(join(ROOT, 'og', f));
}

// резюме: русская версия прямо в resume.html, чтобы файл читался без JS и совпадал с сайтом
{
  const f = join(ROOT, 'resume.html');
  const src = readFileSync(f, 'utf8');
  const out = src.replace(/<!-- cv -->[\s\S]*?<!-- \/cv -->/, `<!-- cv -->${cvDoc.html()}\n<!-- /cv -->`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(cvDoc.title())}</title>`);
  if (!out.includes('<!-- cv -->')) throw new Error('в resume.html нет меток <!-- cv --><!-- /cv -->');
  writeFileSync(f, out);
}

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pagesList.map((p) => [link(p.route), day(p.updated)]), [`${SITE}/library`, null]]
  .map(([u, d]) => `  <url><loc>${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
console.log(`собрано страниц: ${pagesList.length} + 404, sitemap.xml`);
