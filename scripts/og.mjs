// og.mjs — баннеры для превью ссылок (og:image 1200×630) по макету Кирилла (18.12): слева белое поле с логотипом,
// значком работы, «Портфолио», именем и подписью; справа синяя панель с ASCII-фоном, заголовком страницы,
// вкладками и кадром в окне браузера; снизу справа адрес. Пишет og/<адрес>.jpg.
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

// что рисуем. Слева на всех баннерах одно и то же (ID): логотип, значок работы, «Портфолио», имя, подпись.
// Справа синяя панель страницы (макет Кирилла, 18.12): заголовок, вкладки, кадр в окне браузера, снизу адрес.
// Заголовок работы — «Название — лид»; вкладки — works.<id>.tabs в словаре (есть только у тех, кому их дали).
const lowFirst = (s) => (/^.\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const tabsOf = (id) => { const v = i18n.t(`works.${id}.tabs`); return Array.isArray(v) ? v : null; };
const hostOf = (u) => { try { const x = new URL(u); return (x.host + x.pathname).replace(/\/$/, ''); } catch { return ''; } };
const posts = await blog.visible();
const ID = { ru: { kicker: 'Портфолио', name: 'Кирилл Мещеряков', sub: 'Продуктовый дизайнер и разработчик. Проектирую интерфейсы и сам воплощаю их в коде' } };
const all = [
  { route: '', title: 'Кирилл Мещеряков', sub: 'Продуктовый дизайнер и разработчик. Проектирую интерфейсы и сам воплощаю их в коде' },
  ...works.map((w) => ({ route: w.id, title: `${w.title} — ${lowFirst(w.lead)}`, img: w.img, logo: w.logo, tabs: tabsOf(w.id), win: hostOf(w.href) })),
  { route: 'about', title: 'Кто я', sub: 'Самоучка, дизайнер и разработчик. Сайты, интерфейсы, дизайн-системы' },
  { route: 'contacts', title: 'Написать Кириллу', sub: 'Telegram, почта, Телеканал. Отвечаю в течение дня' },
  { route: 'cv', title: 'Резюме', sub: 'Продуктовый дизайнер: опыт, проекты, навыки и контакты' },
  { route: 'blog', title: 'Тексты из Телеканала', sub: 'Дизайн, разборы интерфейсов, свои проекты' },
  { route: 'works', title: 'Все работы', sub: 'Продукты, эксперименты и сайты для клиентов' },
  ...posts.map((p) => ({ route: `blog/${p.id}`, title: (p.title || 'Пост').replace(/​/g, ''), sub: `Блог · ${day.format(new Date(p.date)).replace(' г.', '')}`, img: p.media[0]?.src, post: true })),
];

// английские: те же страницы, кроме постов; надписи — из словаря, а не новые тексты
await i18n.useLang('en');
const { t } = i18n;
const plainT = (k, v) => t(k, v).replace(/<[^>]+>/g, '');
ID.en = { kicker: 'Portfolio', name: t('me.name'), sub: t('me.about').match(/^.*?[.!?](?=\s|$)/)?.[0] || t('me.about') };
const en = [
  { route: '', title: t('me.name'), sub: t('me.role') },
  ...works.map((w) => ({ route: w.id, title: `${w.title} — ${lowFirst(w.lead)}`, img: w.img, logo: w.logo, win: hostOf(w.href) })),
  { route: 'works', title: t('nav.allWorks'), sub: t('ui.worksSub') },
  { route: 'about', title: t('nav.about'), sub: plainT('ui.aboutSub', { role: t('me.role') }) },
  { route: 'contacts', title: t('nav.contacts'), sub: t('ui.contactsSub') },
  { route: 'cv', title: t('nav.cv'), sub: t('ui.cvSub') },
  { route: 'blog', title: t('nav.blog'), sub: plainT('ui.blogSub') },
];
all.push(...en.map((b) => ({ ...b, lang: 'en' })));
await i18n.useLang('ru');

// ASCII-фон панели: тот же шум, что у неба на сайте (js/fx/sky.js), застывший кадр; у каждой страницы свой
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const sm = (v) => v * v * (3 - 2 * v);
const noise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi), a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
const RAMP = ' .:-=+*#%@';
const ascii = (seed) => Array.from({ length: 44 }, (_, j) => Array.from({ length: 80 }, (_, i) => {
  const n = noise(i * 0.09 + seed, j * 0.22) * 0.65 + noise(i * 0.21 + seed, j * 0.5) * 0.35;
  const d = Math.max(0, (n - 0.42) / 0.58);
  return RAMP[Math.min(RAMP.length - 1, Math.floor(d * RAMP.length))];
}).join('')).join('\n');
const seedOf = (r) => [...(r || 'home')].reduce((a, c) => a + c.charCodeAt(0), 0) % 97;

const font = (f) => pathToFileURL(join(ROOT, 'fonts', f));
const html = (b) => { const id = ID[b.lang || 'ru']; return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;src:url(${font('MedeoSans.woff2')}) format("woff2");font-weight:100 900}
@font-face{font-family:M;src:url(${font('MedeoMono-Regular.woff2')}) format("woff2")}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#fff;color:#000;font-family:S;position:relative;-webkit-font-smoothing:antialiased}
.logo{position:absolute;left:36px;top:34px;height:44px;color:#000}.logo svg{height:44px;width:auto}
.me{position:absolute;left:40px;bottom:44px;width:560px}
.tile{width:64px;height:64px;border-radius:16px;background:#fff;box-shadow:0 0 0 1px #eee,0 2px 6px rgba(0,0,0,.05);display:grid;place-items:center;overflow:hidden;margin-bottom:26px}.tile img{width:100%;height:100%}
.k{font-size:18px;color:#3a3a3a;margin-bottom:12px}
.me h1{font-weight:500;font-size:52px;line-height:1.1;letter-spacing:-.02em}
.me p{margin-top:22px;font-size:22px;line-height:1.45;color:#000;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.panel{position:absolute;left:660px;top:0;right:0;height:492px;background:#0b5be2;border-bottom-left-radius:24px;overflow:hidden;color:#fff}
.panel pre{position:absolute;inset:-6px 0 0 -4px;font-family:M;font-size:11px;line-height:12px;color:rgba(255,255,255,.16);white-space:pre}
.panel h2{position:relative;margin:56px 30px 0;font-weight:400;font-size:${b.title.length > 60 ? 36 : 44}px;line-height:1.08;letter-spacing:-.02em;display:-webkit-box;-webkit-line-clamp:${b.img ? 3 : 4};-webkit-box-orient:vertical;overflow:hidden}
.panel .sub{position:relative;margin:20px 30px 0;font-size:22px;line-height:1.4;color:rgba(255,255,255,.78);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tabs{position:relative;display:flex;gap:6px;margin:26px 30px 0;white-space:nowrap}
.tabs span{padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.16);font-size:13px;line-height:16px}
.tabs span:first-child{background:#fff;color:#0b5be2}
.win{position:absolute;left:30px;right:-40px;bottom:0;top:${b.tabs ? 268 : 236}px;background:#fff;border-radius:12px 0 0 0;overflow:hidden;box-shadow:0 -10px 40px rgba(0,0,0,.12)}
.bar{height:28px;display:flex;align-items:center;gap:6px;padding:0 12px;border-bottom:1px solid #eee;font-family:M;font-size:11px;color:#7a7a7a}
.bar i{width:8px;height:8px;border-radius:50%;background:#d9d9d9}.bar span{margin-left:auto;margin-right:52px}
.win img{display:block;width:100%;height:calc(100% - 28px);object-fit:cover;object-position:left top}
.post h2{-webkit-line-clamp:2}.post .sub{margin-top:14px;font-size:18px}
.post .win{top:220px;border-radius:12px 0 0 0}
.post .win img{height:100%;object-position:center top}
.url{position:absolute;right:52px;bottom:44px;font-family:M;font-size:18px;color:#606060}
</style></head><body class="${b.post ? 'post' : ''}">
<div class="logo">${logo}</div>
<div class="me">${b.logo ? `<div class="tile"><img src="${pathToFileURL(join(ROOT, b.logo))}"></div>` : ''}<div class="k">${esc(id.kicker)}</div><h1>${esc(id.name)}</h1><p>${esc(id.sub)}</p></div>
<div class="panel"><pre>${ascii(seedOf(b.route))}</pre>
  <h2>${esc(b.title)}</h2>${!b.img || b.post ? (b.sub ? `<p class="sub">${esc(b.sub)}</p>` : '') : ''}
  ${b.tabs ? `<div class="tabs">${b.tabs.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
  ${b.img ? `<div class="win">${b.post ? '' : `<div class="bar"><i></i><i></i><i></i>${b.win ? `<span>${esc(b.win)}</span>` : ''}</div>`}<img src="${pathToFileURL(join(ROOT, b.img))}"></div>` : ''}
</div>
<div class="url">kirmesch.ru${b.lang === 'en' ? '/en' : ''}${b.route ? '/' + esc(b.route) : ''}</div>
</body></html>`; };

const args = process.argv.slice(2);
const file = (b) => `${b.lang === 'en' ? 'en-' : ''}${(b.route || 'home').replace(/\//g, '-')}.jpg`;
const out = (b) => join(ROOT, 'og', file(b));
const dir = args.find((a) => a.startsWith('--out='))?.slice(6);
const want = args.filter((a) => !a.startsWith('--'));
// отпечаток баннера: всё, что на нём нарисовано, плюс размер файла кадра (поменяли картинку — баннер пересоберётся)
const INDEX = join(ROOT, 'og', 'index.json');
const known = existsSync(INDEX) ? JSON.parse(readFileSync(INDEX, 'utf8')) : {};
const size = (f) => { try { return statSync(join(ROOT, f)).size; } catch { return 0; } };
// v2 — макет 18.12: белая левая часть и синяя панель справа; поменяли шаблон — поменяй версию, баннеры пересоберутся
const print = (b) => createHash('sha1').update(JSON.stringify(['v2', ID[b.lang || 'ru'], b.title, b.sub, b.img, b.img && size(b.img), b.logo, b.logo && size(b.logo), b.tabs, b.win, b.post])).digest('hex').slice(0, 12);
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
