// library.mjs — проверка библиотеки: гость видит книги и пишет письмо, владелец добавляет и правит книгу. GitHub и поиск на маке подменены.
import { chromium } from 'playwright';
import { readFileSync, readdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:8765', SHOT = process.env.SHOT, bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const N = readdirSync('library/books').length, top = Math.max(...readdirSync('library/books').map((f) => parseInt(f, 10))), b = await chromium.launch();
const cover = readFileSync('library/k/0.webp');
async function start(owner, vp = { width: 1440, height: 900 }) {
  const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' }), st = { sent: [], fail: false, live: {} };
  await ctx.route(/mc\.yandex/, (r) => r.abort());
  await ctx.route('http://localhost:4317/**', (r) => (r.request().url().includes('/cover') ? r.fulfill({ body: cover, contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' } })
    : r.fulfill({ json: { ok: true, t: [['Проверочная книга', 'Лабиринт']], a: [['Имя Фамилия', 'Лабиринт']], y: [['2020', 'издана']], p: [['200', 'Лабиринт']], e: [['АСТ', 'Лабиринт']], g: [], l: [['О книге.', 'Лабиринт']], cv: [['https://x/1.jpg', 'Лабиринт']] }, headers: { 'access-control-allow-origin': '*' } })));
  await ctx.route('https://api.github.com/**', (r) => {
    const p = new URL(r.request().url()).pathname.replace('/repos/meschc/me', ''), q = r.request().postDataJSON?.() || null, send = (json, status = 200) => r.fulfill({ status, json, headers: { 'access-control-allow-origin': '*' } });
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (st.fail) return send({}, 500);
    if (p === '/git/ref/heads/main') return send({ object: { sha: 'base' } });
    if (p === '/contents/library/books') return send(readdirSync('library/books').map((name) => ({ name })));
    if (p === '/git/commits/base') return send({ tree: { sha: 'root' } });
    if (p === '/git/blobs') return send({ sha: 'blob' });
    if (p === '/git/trees') { st.sent.push(q); return send({ sha: 'tree' }); }
    if (p === '/git/commits') { st.title = q.message; return send({ sha: 'c1' }); }
    if (p === '/git/refs') { st.ref = q.ref; return send({}); }
    if (p.endsWith('/check-runs')) return send({ check_runs: [] });
    return send({}, 404);
  });
  const page = await ctx.newPage(); page.on('pageerror', (e) => bad.push('JS ' + e.message));
  if (owner) await ctx.addInitScript(() => { localStorage.setItem('gh-key', 'test'); });
  await page.goto(base + '/library/'); await page.waitForTimeout(500); return { page, st };
}
const shot = (page, n) => SHOT && page.screenshot({ path: `${SHOT}/${n}.png` });

for (const [w, h] of [[1440, 900], [390, 844]]) { // гость
  const { page } = await start(false, { width: w, height: h });
  ok((await page.textContent('#cnt')).startsWith(N + ' '), 'счётчик книг'); ok(await page.locator('#out [data-i]').count() === N, 'не все книги в каталоге');
  ok(!(await page.locator('script[src^="add.js"]').count()), 'гостю грузится добавление'); ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'лишняя ширина ' + w);
  await shot(page, 'g' + w); await page.click('#addb'); await page.fill('.of input >> nth=0', 'Книга & Ко'); await page.fill('.of input >> nth=1', 'Автор');
  const m = decodeURIComponent(await page.getAttribute('.sv a', 'href')); ok(/^mailto:\S+@/.test(m) && m.includes('Книга & Ко') && m.includes('Автор: Автор'), 'письмо: ' + m);
  await page.waitForTimeout(500); await shot(page, 'offer' + w); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  ok(!(await page.locator('#pan.on').count()), 'панель не закрылась'); await page.close();
}
{ // штамп: четыре печати, удар в экран, дальше только трясётся
  const { page } = await start(false); await page.waitForSelector('.hit');
  for (let i = 1; i < 5; i++) { await page.click('.hit'); await page.waitForTimeout(60); } ok(await page.locator('#hero .mark').count() === 5, 'печати');
  await page.click('.hit'); await page.waitForSelector('.slam'); await page.waitForSelector('.slam', { state: 'detached' }); await page.waitForTimeout(100);
  await page.click('.hit'); ok(await page.locator('#hero .mark').count() === 1 && await page.getAttribute('.hit', 'data-shake') === '1', 'штамп печатает после удара'); await page.close();
}
{ // ?edit без ключа: страница гостевая, спрашивает ключ; с ключом — владелец
  const { page } = await start(false); await page.goto(base + '/library/?edit'); await page.waitForSelector('#sav.on input');
  ok((await page.textContent('#addb')).includes('Предложить'), 'без ключа видно добавление'); await shot(page, 'key');
  await page.evaluate(() => localStorage.setItem('gh-key', 'test')); await page.goto(base + '/library/'); await page.waitForTimeout(500);
  ok((await page.textContent('#addb')).includes('Добавить'), 'с ключом нет добавления'); await page.close();
}
{ // владелец: номер → карточка → полка → GitHub
  const { page, st } = await start(true); ok((await page.textContent('#addb')).includes('Добавить'), 'кнопка владельца');
  await page.click('#addb'); await page.fill('.sn input', '9785170800858'); await page.waitForSelector('.fm', { timeout: 8000 }); await page.waitForTimeout(600); await shot(page, 'form');
  await page.click('.sv .btn'); await page.waitForFunction(() => /Сохранено/.test(document.querySelector('#sav')?.textContent)); await shot(page, 'saved');
  const t = st.sent[0].tree, file = t.find((f) => /books/.test(f.path)), x = JSON.parse(file?.content || '{}');
  ok(file?.path === `library/books/${top + 1}.json` && x.t === 'Проверочная книга' && x.isbn === '9785170800858' && x.h === 480 && !x.src, 'файл книги ' + file?.content);
  ok(t.some((f) => f.path === `library/k/${top + 1}.webp` && f.sha === 'blob'), 'обложка не ушла'); ok(/^refs\/heads\/case\/book-/.test(st.ref), 'ветка ' + st.ref);
  await page.reload(); await page.waitForTimeout(500); ok((await page.textContent('#cnt')).startsWith(N + 1 + ' '), 'после перезагрузки книга пропала');
  // правка: прочитано, оценка, рецензия; GitHub не ответил — повторяем
  st.fail = true; await page.click(`#out [data-i="${top}"]`); await page.waitForTimeout(300); await page.click('.ctl [aria-label="Изменить"]'); await page.waitForTimeout(400);
  await page.click('.fm .seg button[data-v="Прочитано"]'); await page.click('#rt button[data-v="4"]'); await page.fill('#rv textarea', 'Хорошая'); await shot(page, 'edit'); await page.click('.sv .btn');
  await page.waitForFunction(() => /Не сохранилось/.test(document.querySelector('#sav')?.textContent)); await shot(page, 'fail'); st.fail = false; await page.click('#sav button');
  await page.waitForFunction(() => /Сохранено/.test(document.querySelector('#sav')?.textContent));
  const e = JSON.parse(st.sent.at(-1).tree.find((f) => f.path === `library/books/${top}.json`)?.content || '{}'), was = JSON.parse(readFileSync(`library/books/${top}.json`));
  ok(e.s !== 'Не прочитано' && e.r === 4 && e.v === 'Хорошая' && e.rd && e.ad === was.ad && e.t === was.t && e.w === was.w, 'правка ' + JSON.stringify(e)); ok(!st.sent.at(-1).tree.some((f) => f.path === `library/k/${top}.webp`), 'лишняя обложка');
  // книга доехала до сайта — из браузера уходит
  await page.route(/\/library\/books\/\d+\.json/, (r) => { const i = +r.request().url().match(/(\d+)\.json/)[1]; const f = st.sent.at(-1).tree.find((q) => q.path === `library/books/${i}.json`); return r.fulfill({ body: f.content, contentType: 'application/json' }); });
  await page.evaluate(() => watch()); await page.waitForTimeout(300); ok(await page.evaluate(() => localStorage.getItem('books-new')) === '[]', 'память не очистилась');
}
await b.close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('ok: библиотека');
