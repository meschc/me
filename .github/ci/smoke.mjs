// smoke.mjs — открывает все страницы сайта в Chromium и падает, если есть ошибки JS или битые ссылки на файлы.
// 404 на content/en/*.md не ошибка: перевода нет (например, Уклад), и показывается русский текст
import { chromium } from 'playwright';

const base = process.env.BASE || 'http://localhost:8765';
const routes = ['/', '/uklad/', '/mind/', '/cover/', '/marvel/', '/widgets/', '/posters/', '/books/', '/works/', '/about/', '/contacts/', '/blog/', '/blog/448/', '/blog/?by=top', '/blog/?by=articles', '/cv/', '/#/uklad', '/?hi=Тест&co=Ozon', '/ds.html', '/kirill-meshcheryakov/',
  // английская версия: интерфейс, кейс, резюме
  '/?lang=en', '/mind/?lang=en', '/about/?lang=en', '/cv/?lang=en', '/kirill-meshcheryakov/?lang=en',
  // английские адреса /en/…: собранные страницы и пост (он по-русски, canonical на русский)
  '/en/', '/en/uklad/', '/en/works/', '/en/contacts/', '/en/blog/', '/en/blog/448/', '/en/cv/'];
const problems = [];
const browser = await chromium.launch();

for (const theme of ['light', 'dark']) {
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp, colorScheme: theme });
    // аналитика и погода не нужны для проверки и мешают дождаться загрузки
    await ctx.route(/mc\.yandex\.ru|googletagmanager|google-analytics|open-meteo/, (route) => route.abort());
    for (const r of routes) {
      const page = await ctx.newPage();
      const tag = `${theme} ${vp.width}px ${r}`;
      page.on('pageerror', (e) => problems.push(`${tag}: JS ${e.message}`));
      page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_FAILED/i.test(m.text())) problems.push(`${tag}: console ${m.text()}`); });
      page.on('response', (res) => { if (res.url().startsWith(base) && res.status() >= 400 && !/\/content\/en\//.test(res.url())) problems.push(`${tag}: ${res.status()} ${res.url()}`); });
      await page.goto(base + r, { waitUntil: 'load' }).catch((e) => problems.push(`${tag}: ${e.message}`));
      await page.waitForTimeout(800);
      await page.close();
    }
    await ctx.close();
  }
}
await browser.close();

// llms.txt: файлы на месте, начинаются с имени, ссылки на сайт ведут на собранные страницы
for (const f of ['/llms.txt', '/llms-full.txt', '/en/llms.txt', '/en/llms-full.txt']) {
  const res = await fetch(base + f).catch(() => null);
  const body = res?.ok ? await res.text() : '';
  if (!/^# \S/.test(body)) { problems.push(`${f}: нет файла или заголовка`); continue; }
  for (const [, u] of body.matchAll(/\]\(https:\/\/kirmesch\.ru(\/[^)\s]*)\)/g)) {
    const r = await fetch(base + u).catch(() => null);
    if (!r?.ok) problems.push(`${f}: битая ссылка ${u}`);
    await r?.arrayBuffer().catch(() => {});
  }
}

const uniq = [...new Set(problems)];
if (uniq.length) { console.error(uniq.join('\n')); process.exit(1); }
console.log(`ok: ${routes.length} страниц × 2 темы × 2 экрана`);
