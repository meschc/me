// og.mjs — баннеры для превью ссылок (og:image 1200×630) в айдентике сайта:
// чёрный фон с синим свечением снизу, точечная сетка, буква М, звезда. Пишет og/<адрес>.jpg.
// Запуск: node scripts/og.mjs [адрес ...]  — без аргументов пересобирает недостающие и те, у которых поменялись
// надпись, заголовок, подзаголовок или кадр (отпечатки в og/index.json); --all — все.
// Английские баннеры (og/en-<адрес>.jpg, ключ en/<адрес>) — для страниц /en/, тексты из i18n/en.json. Посты только русские.
// В GitHub это делает .github/workflows/og.yml после каждого обновления main.
// Нужен Playwright (в CI ставится, локально: npm i --no-save playwright && npx playwright install chromium).
import { readFileSync, existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { statSync } from 'node:fs';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = { search: '' };
globalThis.document = { documentElement: { lang: 'ru' } };
globalThis.fetch = async (u) => { const f = join(ROOT, String(u)); return { ok: existsSync(f), json: async () => JSON.parse(readFileSync(f, 'utf8')) }; };
const i18n = await import('../js/i18n.js');
await i18n.useLang('ru');
const { works } = await import('../js/data.js');
const blog = await import('../js/views/blog.js');

const esc = (t) => String(t).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const logo = readFileSync(join(ROOT, 'index.html'), 'utf8').match(/<svg class="logo-svg"[\s\S]*?<\/svg>/)[0];
const year = (w) => (w.rows || []).find((r) => r[0] === 'Год' || r[0] === 'Year')?.[1];

// что рисуем: адрес → надпись над заголовком, заголовок, подзаголовок, кадр справа
const posts = await blog.visible();
const all = [
  { route: '', kicker: 'Портфолио', title: 'Кирилл Мещеряков', sub: 'Продуктовый дизайнер и разработчик. Проектирую интерфейсы и сам воплощаю их в коде', star: true },
  ...works.map((w) => ({ route: w.id, kicker: ['Работа', year(w)].filter(Boolean).join(' · '), title: w.title, sub: w.lead, img: w.img, logo: w.logo })),
  { route: 'about', kicker: 'Обо мне', title: 'Кто я', sub: 'Самоучка, дизайнер и разработчик. Сайты, интерфейсы, дизайн-системы', star: true },
  { route: 'contacts', kicker: 'Контакты', title: 'Написать Кириллу', sub: 'Telegram, почта, Телеканал. Отвечаю в течение дня', star: true },
  { route: 'cv', kicker: 'Резюме', title: 'Кирилл Мещеряков', sub: 'Продуктовый дизайнер: опыт, проекты, навыки и контакты', star: true },
  { route: 'blog', kicker: 'Блог', title: 'Тексты из Телеканала', sub: 'Дизайн, разборы интерфейсов, свои проекты', star: true },
  { route: 'works', kicker: 'Работы', title: 'Все работы', sub: 'Продукты, эксперименты и сайты для клиентов', star: true },
  ...posts.map((p) => ({ route: `blog/${p.id}`, kicker: `Блог · ${day.format(new Date(p.date)).replace(' г.', '')}`, title: (p.title || 'Пост').replace(/​/g, ''), sub: (() => { const t = (p.title || '').replace(/\u200b/g, '').replace(/…$/, ''); const s = blog.summary(p); return /…$/.test(p.title || '') ? '' : t && s.startsWith(t) ? s.slice(t.length).trim() : s; })().slice(0, 200), img: p.media[0]?.src, post: true })),
];

// английские: те же страницы, кроме постов; надписи — из словаря, а не новые тексты
await i18n.useLang('en');
const { t } = i18n;
const plainT = (k, v) => t(k, v).replace(/<[^>]+>/g, '');
const en = [
  { route: '', kicker: t('me.role'), title: t('me.name'), sub: t('me.about').match(/^.*?[.!?](?=\s|$)/)?.[0] || t('me.about'), star: true },
  ...works.map((w) => ({ route: w.id, kicker: [t('nav.works'), year(w)].filter(Boolean).join(' · '), title: w.title, sub: w.lead, img: w.img, logo: w.logo })),
  { route: 'works', kicker: t('nav.works'), title: t('nav.allWorks'), sub: t('ui.worksSub'), star: true },
  { route: 'about', kicker: t('nav.me'), title: t('nav.about'), sub: plainT('ui.aboutSub', { role: t('me.role') }), star: true },
  { route: 'contacts', kicker: t('nav.contacts'), title: t('me.name'), sub: t('ui.contactsSub'), star: true },
  { route: 'cv', kicker: t('nav.cv'), title: t('me.name'), sub: t('ui.cvSub'), star: true },
  { route: 'blog', kicker: t('nav.blog'), title: t('me.name'), sub: plainT('ui.blogSub'), star: true },
];
all.push(...en.map((b) => ({ ...b, lang: 'en' })));
await i18n.useLang('ru');

const STAR = '<svg viewBox="0 0 24 24"><path d="M12 0 14.6 9.4 24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6Z" fill="#2291FF"/></svg>';
const html = (b) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;src:url(${pathToFileURL(join(ROOT, 'fonts/MedeoSans.woff2'))}) format("woff2");font-weight:100 900}
@font-face{font-family:M;src:url(${pathToFileURL(join(ROOT, 'fonts/MedeoMono-Regular.woff2'))}) format("woff2")}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#000;color:#fff;font-family:S;position:relative;-webkit-font-smoothing:antialiased}
.glow{position:absolute;inset:0;background:radial-gradient(90% 55% at 50% 118%,#2291ff 0%,#1468d6 28%,#0a2f6e 55%,transparent 80%)}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.14) 1px,transparent 1.2px);background-size:24px 24px;-webkit-mask-image:linear-gradient(#000 0%,transparent 85%)}
.logo{position:absolute;left:72px;top:64px;height:40px;color:#fff}.logo svg{height:40px;width:auto}
.star{position:absolute;right:72px;top:64px;width:28px;height:28px}
.txt{position:absolute;left:72px;bottom:72px;width:${b.img ? 560 : 780}px}
.k{font-family:M;font-size:22px;color:#8cc2ff;margin-bottom:20px;letter-spacing:.02em}
h1{font-weight:500;font-size:${b.title.length > 60 ? 44 : b.title.length > 32 ? 52 : 64}px;line-height:1.08;letter-spacing:-.02em;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
p{margin-top:20px;font-size:26px;line-height:1.35;text-wrap:balance;color:#a9b4c4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.url{position:absolute;right:72px;bottom:72px;font-family:M;font-size:20px;color:#6f7d92}
.shot{position:absolute;left:690px;top:120px;width:620px;height:420px;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.14);box-shadow:0 30px 80px rgba(34,145,255,.35),0 0 0 6px rgba(255,255,255,.04)}
.shot img{width:100%;height:100%;object-fit:cover;object-position:left top;display:block}
.post .shot{left:760px;top:96px;width:368px;height:368px;border-radius:20px}
.post .shot img{object-position:center}
.has-img .url{bottom:40px}
.tile{width:56px;height:56px;border-radius:14px;background:#fff;display:grid;place-items:center;margin-bottom:24px;overflow:hidden}.tile img{width:100%;height:100%}
</style></head><body class="${b.post ? 'post' : ''} ${b.img ? 'has-img' : ''}">
<div class="glow"></div><div class="dots"></div>
<div class="logo">${logo}</div>${b.star || !b.img ? `<div class="star">${STAR}</div>` : ''}
${b.img ? `<div class="shot"><img src="${pathToFileURL(join(ROOT, b.img))}"></div>` : ''}
<div class="txt">${b.logo ? `<div class="tile"><img src="${pathToFileURL(join(ROOT, b.logo))}"></div>` : ''}<div class="k">${esc(b.kicker)}</div><h1>${esc(b.title)}</h1>${b.sub ? `<p>${esc(b.sub)}</p>` : ''}</div>
<div class="url">kirmesch.ru${b.lang === 'en' ? '/en' : ''}${b.route ? '/' + esc(b.route) : ''}</div>
</body></html>`;

const args = process.argv.slice(2);
const file = (b) => `${b.lang === 'en' ? 'en-' : ''}${(b.route || 'home').replace(/\//g, '-')}.jpg`;
const out = (b) => join(ROOT, 'og', file(b));
const dir = args.find((a) => a.startsWith('--out='))?.slice(6);
const want = args.filter((a) => !a.startsWith('--'));
// отпечаток баннера: всё, что на нём нарисовано, плюс размер файла кадра (поменяли картинку — баннер пересоберётся)
const INDEX = join(ROOT, 'og', 'index.json');
const known = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : {};
const size = (f) => { try { return statSync(join(ROOT, f)).size; } catch { return 0; } };
const print = (b) => createHash('sha1').update(JSON.stringify([b.kicker, b.title, b.sub, b.img, b.img && size(b.img), b.logo, b.logo && size(b.logo), b.star, b.post])).digest('hex').slice(0, 12);
const key = (b) => (b.lang === 'en' ? 'en/' : '') + (b.route || 'home');
// баннер есть, а отпечатка ещё нет — считаем его свежим, чтобы не пересобирать сотню старых баннеров разом
const stale = (b) => !existsSync(out(b)) || (known[key(b)] && known[key(b)] !== print(b));
const list = want.length ? all.filter((b) => want.includes(key(b))) : args.includes('--all') ? all : all.filter(stale);
mkdirSync(join(ROOT, 'og'), { recursive: true });
const TMP = join(tmpdir(), 'og-banner.html');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const b of list) {
  // файл, а не setContent: иначе браузер не даст подгрузить шрифты и кадры с диска
  writeFileSync(TMP, html(b));
  await page.goto(pathToFileURL(TMP).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ type: 'jpeg', quality: 86, path: dir ? join(dir, file(b)) : out(b) });
}
await browser.close();
rmSync(TMP, { force: true });
if (!dir) writeFileSync(INDEX, JSON.stringify(Object.fromEntries(all.map((b) => [key(b), print(b)])), null, 1) + '\n');
console.log(`баннеров: ${list.length}`);
