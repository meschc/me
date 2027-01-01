// guard.mjs — то, что нашла проверка сайта 24.12.2026 и что не должно вернуться:
// текст кейса виден поисковику, счётчик и небо не грузятся до показа страницы, окна и картинки доступны с клавиатуры.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const base = process.env.BASE || 'http://localhost:8765';
const bad = [];
const must = (ok, what) => { if (!ok) bad.push(what); };
must(!/^Disallow: \/(i18n|content)\//m.test(readFileSync('robots.txt', 'utf8')), 'robots.txt закрывает тексты сайта');

const browser = await chromium.launch();
// страница ожила: скрипты заменили готовую разметку. На медленном сервере секунды не хватало, и клавиши уходили в пустоту
const live = (page) => page.waitForSelector('#view:not([data-prerendered])', { timeout: 15000, state: 'attached' });
const open = async (path, block) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const seen = [];
  page.on('request', (r) => seen.push(r.url()));
  await page.route(/mc\.yandex\.ru|open-meteo/, (r) => r.abort());
  if (block) await page.route(block, (r) => r.abort());
  await page.goto(base + path, { waitUntil: 'load' });
  return { page, seen };
};
const len = (page) => page.evaluate(() => document.querySelector('#view').innerText.length);

await Promise.all([
  // тексты недоступны — готовая страница остаётся на месте и видна
  ...['/uklad/', '/en/uklad/', '/', '/blog/448/'].flatMap((p) => [/\/(i18n|content)\//, /\/content\//, /posts\.json/].map(async (block) => {
    const { page } = await open(p, block);
    const min = p.includes('uklad') ? 5000 : 800;
    // ждём, пока заголовок появится из блюра: на медленной машине это дольше обычного
    const seen = await page.waitForFunction((m) => { const v = document.querySelector('#view'), el = v.querySelector('h1'); return v.innerText.length > m && !!el && +getComputedStyle(el.closest('.bf') || el).opacity > 0; }, min, { timeout: 15000 }).then(() => true, () => false);
    must(seen, `${p} без ${block}: текста ${await len(page)}, нужно больше ${min}, и заголовок должен быть виден`);
    await page.close();
  })),
  (async () => {
    const { page, seen } = await open('/');
    must(!seen.some((u) => /metrika\/tag|googletagmanager|js\/sky\//.test(u)), 'счётчик или небо грузятся до показа страницы');
    await page.waitForTimeout(6000);
    must(seen.some((u) => /metrika\/tag/.test(u)), 'счётчик не загрузился');
    must(await page.locator('.p-sky .sky-c.on').count() === 1, 'небо не появилось');
    // модуль без версии в адресе: старая страница из кэша смешается с новыми модулями (так подпись залилась чёрным 31.12.2026)
    const bare = seen.filter((u) => u.startsWith(base) && /\/js\/.*\.js$/.test(u) && !u.includes('/js/vendor/'));
    must(!bare.length, `модули без ?v=: ${bare.join(', ')}`);
  })(),
  // подпись остаётся линией и без своих стилей
  (async () => {
    const { page } = await open('/', /css\/site\.css/); await live(page);
    const s = await page.locator('.sign').evaluate((el) => ({ fill: getComputedStyle(el.firstElementChild).fill, w: el.getBoundingClientRect().width }));
    must(s.fill === 'none' && s.w < 200, `подпись без стилей: заливка ${s.fill}, ширина ${s.w}`);
  })(),
  // пост без заголовка не повторяет первую строку, ссылка на работу связывает пост и работу в обе стороны
  (async () => {
    const { page } = await open('/blog/460/');
    await page.waitForSelector('#view:not([data-prerendered]) .post-works a[href="/follow-live/"]', { timeout: 15000 }).catch(() => bad.push('пост 460: нет блока с работой Follow Live'));
    const text = (await page.locator('.post').innerText()).replace(/\s+/g, ' ');
    must(text.split('И совсем новый кейс').length === 2, 'пост 460: первая строка повторяется');
    must(await page.locator('.post-body a[href="/follow-live/"]:not([target])').count() === 1, 'пост 460: ссылка на свой сайт открывается в новой вкладке');
    const work = await open('/follow-live/');
    await work.page.waitForSelector('#view:not([data-prerendered]) .case-blog a[href="/blog/460/"]', { timeout: 15000, state: 'attached' }).catch(() => bad.push('Follow Live: нет поста в «В блоге»'));
  })(),
  (async () => {
    const { page } = await open('/widgets/'); await live(page);
    await page.waitForTimeout(1000);
    await page.focus('.wcard'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    const inside = () => page.evaluate(() => !!document.activeElement.closest('[role=dialog][aria-modal]'));
    must(await inside(), 'галерея: фокус не в окне');
    for (let i = 0; i < 12; i++) await page.keyboard.press('Tab');
    must(await inside(), 'галерея: Tab выходит из окна');
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    must(await page.evaluate(() => document.activeElement.matches('.wcard')), 'галерея: фокус не вернулся');
  })(),
  (async () => {
    const { page } = await open('/uklad/'); await live(page);
    await page.waitForTimeout(1000);
    await page.keyboard.press('Tab');
    must(await page.evaluate(() => document.activeElement.matches('[data-skip]')), 'первой по Tab идёт не «К содержанию»');
    await page.keyboard.press('Enter');
    must(await page.evaluate(() => document.activeElement.id === 'view'), '«К содержанию» не ведёт к тексту');
    await page.focus('.case-body [data-zoom]'); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
    must(await page.locator('.zoom[role=dialog]').count() === 1, 'картинка не увеличивается с клавиатуры');
    must(await page.evaluate(() => (document.querySelector('.zoom img')?.getBoundingClientRect().width || 0) > 100), 'в увеличении нет самой картинки');
    await page.keyboard.press('Escape'); await page.waitForTimeout(900);
    await page.waitForFunction(() => !document.querySelector('.zoom'), null, { timeout: 5000 }).catch(() => {});
    must(await page.locator('.zoom').count() === 0, 'картинка не закрылась по Esc');
    must(await page.evaluate(() => document.activeElement.matches('[data-zoom]')), 'фокус не вернулся к картинке');
    await page.click('.tree a[href="/about/"], .tree-row:has-text("Кто я")'); await page.waitForTimeout(900);
    must(await page.evaluate(() => document.activeElement.id === 'view'), 'фокус не перешёл на новую страницу');
  })(),
  // нажатие на кнопку-комнату открывает саму «Домашнюю страницу», а не 404 сайта
  ...['/', '/en/'].map(async (from) => {
    const { page } = await open(from); await live(page);
    await page.click('.side .room'); await page.waitForTimeout(1500);
    must(await page.locator('#hit').count() === 1, `${from}: кнопка-комната открывает не «Домашнюю страницу»`);
  }),
]);
// комната после блога: раскрывается на весь экран со своим адресом, «назад» возвращает на то же место главной.
// Отдельно от остальных: на GitHub нет видеокарты, комната рисуется процессором, и рядом с другими страницами не успевает
for (const c of browser.contexts()) await c.close();
await (async () => {
  const { page } = await open('/'); await live(page);
  await page.evaluate(() => document.querySelector('.dom').scrollIntoView({ block: 'center' }));
  await page.waitForSelector('.dom.ready', { timeout: 40000, state: 'attached' }).catch(() => bad.push('комната на главной не загрузилась'));
  if (!await page.locator('.dom.ready').count()) return;
  await page.waitForTimeout(500);
  const y = await page.evaluate(() => scrollY);
  const till = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 30000 }).then(() => true, () => false);
  must(await till(() => getComputedStyle(document.querySelector('.side .room')).visibility === 'hidden'), 'кнопка-комната не спряталась рядом с большой комнатой');
  // раскрывается со своего места, а не из угла экрана
  await page.evaluate(() => {
    const box = document.querySelector('.dom-b'); window.domAt = Math.round(box.getBoundingClientRect().left);
    box.addEventListener('transitionrun', (e) => { if (e.target === box && e.propertyName === 'left') window.domFrom ??= Math.round(parseFloat(box.getAnimations().find((a) => a.transitionProperty === 'left')?.effect.getKeyframes()[0].left)); });
  });
  await page.click('.dom-go');
  must(await till(() => location.pathname === '/homepage/' && document.querySelector('.dom iframe').getBoundingClientRect().width >= innerWidth - 1), 'комната не раскрылась на весь экран');
  must(await page.evaluate(() => window.domFrom === window.domAt), `комната раскрывается не со своего места: ${await page.evaluate(() => `${window.domFrom} вместо ${window.domAt}`)}`);
  await page.evaluate(() => history.back());
  must(await till((v) => location.pathname === '/' && !document.querySelector('.dom.open') && Math.abs(scrollY - v) < 5, y), `«назад» из комнаты не вернул на главную: ${await page.evaluate((v) => `${location.pathname}, ${document.querySelector('.dom')?.className}, прокрутка ${scrollY} вместо ${v}, высота ${document.body.scrollHeight}, шагов ${history.length}`, y)}`);
})();
await browser.close();
if (bad.length) { console.error(bad.map((b) => `::error::${b}`).join('\n')); process.exit(1); }
console.log('проверка поиска, скорости и клавиатуры пройдена');
