// og.mjs — баннеры для превью ссылок (og:image 1200×675) по макету Кирилла (18.12): слева белое поле с логотипом,
// значком работы, «Портфолио», именем и подписью; справа синяя панель с заголовком страницы,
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
// перенос по смыслу (kir-dna, тексты; Кирилл 18.12): если текст не влезает в строку, рвём на границе фразы —
// после точки или двоеточия, перед «и», «а», «но», «—» (запятая — в последнюю очередь) — и берём самую позднюю границу, при которой первая строка влезает.
// Так «…Проектирую интерфейсы / и сам воплощаю их в коде», а не хвост из пары слов. Границы нет — работает balance.
const phrases = () => {
  for (const el of document.querySelectorAll('.me h1, .me p')) {
    const text = el.textContent, w = el.clientWidth;
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    el.append(probe);
    const width = (s) => { probe.textContent = s; return probe.getBoundingClientRect().width; };
    const fits = width(text) <= w;
    probe.remove();
    if (fits) continue;
    // сначала сильные границы (конец фразы, двоеточие, «и», тире), запятая — только если сильных нет
    const at = (re) => [...text.matchAll(re)].map((m) => m.index + m[0].length).reverse();
    el.append(probe);
    const ok = (c) => width(text.slice(0, c).trim()) <= w && width(text.slice(c).trim()) <= w;
    const cut = at(/[.!?:;](?=\s)|\s(?=(?:и|а|но|или|—)\s)/gu).find(ok) || at(/,(?=\s)/gu).find(ok);
    probe.remove();
    if (cut) { el.textContent = text.slice(0, cut).trim(); el.append(document.createElement('br'), text.slice(cut).trim()); }
  }
};
// типографика (kir-dna, тексты): короткие слова (и, в, на, с…) не висят в конце строки — склеиваются со следующим
const glue = (t) => String(t).replace(/(^|[\s(«])([а-яёa-z]{1,2})\s/giu, '$1$2\u00a0').replace(/(^|[\s(«])([а-яёa-z]{1,2})\s/giu, '$1$2\u00a0');
const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
const logo = readFileSync(join(ROOT, 'index.html'), 'utf8').match(/<svg class="logo-svg"[\s\S]*?<\/svg>/)[0];
const year = (w) => (w.rows || []).find((r) => r[0] === 'Год' || r[0] === 'Year')?.[1];

// что рисуем — макеты Кирилла 18.12 (Figma «Twitter post 1–4», 1200×675):
//  • слева текст страницы: значок работы (если есть), надпись, заголовок, подзаголовок в две строки;
//  • справа синяя панель (ровный синий, ASCII в макете был кадром главной Уклада, не фоном) — только когда у страницы есть кадр: заголовок, вкладки (works.<id>.tabs), окно с кадром;
//  • без кадра (главная, «Обо мне», контакты…) — только текст на белом; снизу справа адрес.
const lowFirst = (s) => (/^.\p{Ll}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
const tabsOf = (id) => { const v = i18n.t(`works.${id}.tabs`); return Array.isArray(v) ? v : null; };
const hostOf = (u) => { try { const x = new URL(u); return (x.host + x.pathname).replace(/\/$/, ''); } catch { return ''; } };
const posts = await blog.visible();
const postSub = (p) => { const t = (p.title || '').replace(/\u200b/g, '').replace(/…$/, ''); const s = blog.summary(p); return /…$/.test(p.title || '') ? '' : t && s.startsWith(t) ? s.slice(t.length).trim() : s; };
// подзаголовок слева — первая фраза описания, чтобы две строки не обрывались на полуслове
const first = (t) => (t || '').match(/^.*?[.!?](?=\s|$)/)?.[0] || t;
const work = (w, kicker, tabs) => ({ route: w.id, kicker, title: w.title, sub: first((w.desc || '').replace(/<[^>]+>/g, '')) || w.lead, logo: w.logo, img: w.img, head: `${w.title} — ${lowFirst(w.lead)}`, tabs, win: hostOf(w.href) });
const all = [
  { route: '', title: 'Кирилл Мещеряков', sub: 'Продуктовый дизайнер и разработчик. Проектирую интерфейсы и сам воплощаю их в коде' },
  ...works.map((w) => work(w, ['Работа', year(w)].filter(Boolean).join(' · '), tabsOf(w.id))),
  { route: 'about', kicker: 'Обо мне', title: 'Кто я', sub: 'Самоучка, дизайнер и разработчик. Сайты, интерфейсы, дизайн-системы' },
  { route: 'contacts', kicker: 'Контакты', title: 'Написать Кириллу', sub: 'Telegram, почта, Телеканал. Отвечаю в течение дня' },
  { route: 'cv', kicker: 'Резюме', title: 'Кирилл Мещеряков', sub: 'Продуктовый дизайнер: опыт, проекты, навыки и контакты' },
  { route: 'blog', kicker: 'Блог', title: 'Тексты из Телеканала', sub: 'Дизайн, разборы интерфейсов, свои проекты' },
  { route: 'works', kicker: 'Работы', title: 'Все работы', sub: 'Продукты, эксперименты и сайты для клиентов' },
  ...posts.map((p) => ({ route: `blog/${p.id}`, kicker: `Блог · ${day.format(new Date(p.date)).replace(' г.', '')}`, title: (p.title || 'Пост').replace(/\u200b/g, ''), sub: postSub(p).replace(/^[\s—–-]+/, '').slice(0, 200), img: p.media[0]?.src, post: true })),
];

// английские: те же страницы, кроме постов; надписи — из словаря, а не новые тексты
await i18n.useLang('en');
const { t } = i18n;
const plainT = (k, v) => t(k, v).replace(/<[^>]+>/g, '');
const en = [
  { route: '', title: t('me.name'), sub: t('me.about').match(/^.*?[.!?](?=\s|$)/)?.[0] || t('me.about') },
  ...works.map((w) => work(w, [t('nav.works'), year(w)].filter(Boolean).join(' · '), null)),
  { route: 'works', kicker: t('nav.works'), title: t('nav.allWorks'), sub: t('ui.worksSub') },
  { route: 'about', kicker: t('nav.me'), title: t('nav.about'), sub: plainT('ui.aboutSub', { role: t('me.role') }) },
  { route: 'contacts', kicker: t('nav.contacts'), title: t('me.name'), sub: t('ui.contactsSub') },
  { route: 'cv', kicker: t('nav.cv'), title: t('me.name'), sub: t('ui.cvSub') },
  { route: 'blog', kicker: t('nav.blog'), title: t('me.name'), sub: plainT('ui.blogSub') },
];
all.push(...en.map((b) => ({ ...b, lang: 'en' })));
await i18n.useLang('ru');

const font = (f) => pathToFileURL(join(ROOT, 'fonts', f));
const W = 1200, H = 675;
const html = (b) => `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:S;src:url(${font('MedeoSans.woff2')}) format("woff2");font-weight:100 900}
@font-face{font-family:M;src:url(${font('MedeoMono-Regular.woff2')}) format("woff2")}
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;background:#fff;color:#000;font-family:S;position:relative;-webkit-font-smoothing:antialiased}
/* отступы сняты с макета: поля 36–40 px, низ 53 px; под подзаголовок всегда место на 2 строки — текст стоит на одном месте, сколько бы строк ни было (Кирилл 18.12) */
.logo{position:absolute;left:36px;top:36px;height:41px}.logo svg{height:41px;width:auto}
.me{position:absolute;left:40px;bottom:51px;width:${b.img ? 560 : 820}px}
.tile{width:64px;height:64px;margin:0 0 19px -2px}.tile img{width:100%;height:100%;display:block}
.k{font-size:18px;line-height:22px;color:#000;margin-bottom:9px}
h1{font-weight:500;font-size:56px;text-wrap:balance;line-height:60px;letter-spacing:-.01em;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.me p{margin-top:24px;min-height:62px;text-wrap:balance;font-size:22px;line-height:31px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.panel{position:absolute;left:660px;top:0;right:0;height:527px;background:#0b5be2;border-bottom-left-radius:28px;overflow:hidden;color:#fff}
.panel h2{position:relative;text-wrap:balance;margin:56px 30px 0 31px;font-weight:400;font-size:${(b.head || '').length > 48 ? 36 : 46}px;line-height:${(b.head || '').length > 48 ? 38 : 47}px;letter-spacing:-.02em;display:-webkit-box;-webkit-line-clamp:${(b.head || '').length > 48 ? 4 : 3};-webkit-box-orient:vertical;overflow:hidden}
.tabs{position:absolute;left:31px;top:242px;display:flex;gap:5px;white-space:nowrap}
.tabs span{padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.18);font-size:13px;line-height:16px}
.tabs span:first-child{background:#fff;color:#0b5be2}
.win{position:absolute;left:31px;right:-40px;bottom:0;top:${b.tabs ? 286 : 236}px;background:#fff;border-radius:10px 0 0 0;overflow:hidden}
.bar{height:26px;display:flex;align-items:center;gap:5px;padding:0 10px;border-bottom:1px solid #eee;font-family:M;font-size:11px;color:#7a7a7a}
.bar i{width:7px;height:7px;border-radius:50%;background:#d9d9d9}.bar span{margin-left:auto;margin-right:48px}
.win img{display:block;width:100%;height:calc(100% - 26px);object-fit:cover;object-position:left top}
.post .win{top:62px;border-radius:12px 0 0 0}.post .win img{height:100%;object-position:center top}
.url{position:absolute;right:53px;top:564px;font-family:M;font-size:18px;line-height:22px;color:#000}
</style></head><body class="${b.post ? 'post' : ''}">
<div class="logo">${logo}</div>
<div class="me">${b.logo ? `<div class="tile"><img src="${pathToFileURL(join(ROOT, b.logo))}"></div>` : ''}${b.kicker ? `<div class="k">${esc(b.kicker)}</div>` : ''}<h1>${esc(glue(b.title))}</h1>${b.sub ? `<p>${esc(glue(b.sub))}</p>` : ''}</div>
${b.img ? `<div class="panel">
  ${b.post ? '' : `<h2>${esc(b.head)}</h2>`}
  ${b.tabs ? `<div class="tabs">${b.tabs.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
  <div class="win">${b.post ? '' : `<div class="bar"><i></i><i></i><i></i>${b.win ? `<span>${esc(b.win)}</span>` : ''}</div>`}<img src="${pathToFileURL(join(ROOT, b.img))}"></div>
</div>
<div class="url">kirmesch.ru${b.lang === 'en' ? '/en' : ''}${b.route ? '/' + esc(b.route) : ''}</div>` : `<div class="url" style="top:auto;bottom:53px">kirmesch.ru${b.lang === 'en' ? '/en' : ''}${b.route ? '/' + esc(b.route) : ''}</div>`}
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
// v2 — макет 18.12: белая левая часть и синяя панель справа; поменяли шаблон — поменяй версию, баннеры пересоберутся
const print = (b) => createHash('sha1').update(JSON.stringify(['v7', b.kicker, b.head, b.title, b.sub, b.img, b.img && size(b.img), b.logo, b.logo && size(b.logo), b.tabs, b.win, b.post])).digest('hex').slice(0, 12);
const key = (b) => (b.lang === 'en' ? 'en/' : '') + (b.route || 'home');
// баннер есть, а отпечатка ещё нет — считаем его свежим, чтобы не пересобирать сотню старых баннеров разом
const stale = (b) => !existsSync(out(b)) || (known[key(b)] && known[key(b)] !== print(b));
const list = want.length ? all.filter((b) => want.includes(key(b))) : args.includes('--all') ? all : all.filter(stale);
mkdirSync(join(ROOT, 'og'), { recursive: true });
const TMP = join(tmpdir(), 'og-banner.html');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (const b of list) {
  // файл, а не setContent: иначе браузер не даст подгрузить шрифты и кадры с диска
  writeFileSync(TMP, html(b));
  await page.goto(pathToFileURL(TMP).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(phrases);
  await page.screenshot({ type: 'jpeg', quality: 86, path: dir ? join(dir, file(b)) : out(b) });
}
await browser.close();
rmSync(TMP, { force: true });
if (!dir) writeFileSync(INDEX, JSON.stringify(Object.fromEntries(all.map((b) => [key(b), print(b)])), null, 1) + '\n');
console.log(`баннеров: ${list.length}`);
