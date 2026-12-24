// library.mjs — проверка библиотеки: гость видит книги и пишет письмо, владелец добавляет и правит книгу. GitHub и поиск на маке подменены.
import { chromium } from 'playwright';
import { readFileSync, readdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:8765', SHOT = process.env.SHOT, bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const N = readdirSync('library/books').length, top = Math.max(...readdirSync('library/books').map((f) => parseInt(f, 10))), b = await chromium.launch();
const pap = Math.max(...readdirSync('library/books').filter((f) => { const x = JSON.parse(readFileSync('library/books/' + f)); return x.f === 'Бумажная' && x.s === 'Не прочитано'; }).map((f) => parseInt(f, 10))); // бумажная: у аудио нет страниц
const cover = readFileSync('library/k/0.webp');
async function start(owner, vp = { width: 1440, height: 900 }, reducedMotion = 'reduce') {
  const ctx = await b.newContext({ viewport: vp, reducedMotion }), st = { sent: [], fail: false, live: {} };
  await ctx.route(/mc\.yandex/, (r) => r.abort());
  await ctx.route('http://localhost:4317/**', (r) => (r.request().url().includes('/cover') ? r.fulfill({ body: cover, contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' } })
    : r.fulfill({ json: { ok: true, t: [['Проверочная книга', 'Лабиринт']], a: [['Имя Фамилия', 'Лабиринт']], y: [['2020', 'издана']], p: [['200', 'Лабиринт']], e: [['АСТ', 'Лабиринт']], g: [], l: [['О книге.', 'Лабиринт']], cv: [['https://x/1.jpg', 'Лабиринт']] }, headers: { 'access-control-allow-origin': '*' } })));
  await ctx.route('https://api.github.com/**', (r) => {
    const p = new URL(r.request().url()).pathname.replace('/repos/meschc/me', ''), q = r.request().postDataJSON?.() || null, send = (json, status = 200) => r.fulfill({ status, json, headers: { 'access-control-allow-origin': '*' } });
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    if (st.fail) return send({}, 500);
    if (p === '/git/ref/heads/main') return send({ object: { sha: 'base' } });
    if (p === '/contents/library/books') return send(readdirSync('library/books').map((name) => ({ name })));
    const raw = p.match(/^\/contents\/library\/books\/(\d+)\.json$/); if (raw) return r.fulfill({ body: readFileSync(`library/books/${raw[1]}.json`), headers: { 'access-control-allow-origin': '*' } });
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
{ // поиск по ISBN, порядок в обе стороны, свой список, подробности книги, электронная книга тоже раскрывается
  const { page } = await start(false), x = JSON.parse(readFileSync('library/books/8.json')), ids = () => page.$$eval('#out [data-i]', (v) => v.map((e) => +e.dataset.i));
  for (const q of [x.isbn, x.isbn.replace(/^(\d{3})(\d)(\d\d)/, '$1-$2-$3-'), '5' + x.isbn.slice(4, 12) + '0']) { await page.fill('#q', q); ok(String(await ids()) === '8', 'поиск по ISBN ' + q); } await page.fill('#q', '');
  await page.click('#ord'); await page.waitForSelector('.mn'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); const up = await ids(); await page.click('#dir'); const dn = await ids();
  ok(up.length === N && up[0] === 0 && String(dn) === String([...up].reverse()), 'порядок в обе стороны'); await page.click('#gen'); await page.click('.mn [role=option] >> nth=1'); ok((await ids()).length < N, 'список жанров');
  await page.click('#gen'); await page.click('.mn [role=option] >> nth=0'); await page.click('#out [data-i="36"]'); ok(/yandex/.test(await page.getAttribute('.sv a', 'href')) && (await page.textContent('.ro')).includes('2005'), 'карточка книги');
  await page.click('.q1 button'); ok(await page.isVisible('.sk1'), 'шкала оценок'); await page.click('.top .bk'); ok(await page.locator('.top .bk.op').count() === 1, 'электронная книга не раскрылась'); ok(await page.locator('.top .ix .mark.on .nn.on').count() === 1, 'в электронной книге нет печати'); await page.close();
}
{ // штамп: печати не ложатся на книги и заголовок
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) { const { page } = await start(false, vp); await page.waitForSelector('.hit'); for (let i = 1; i < 5; i++) { await page.click('.hit'); await page.waitForTimeout(60); } await shot(page, 'stamp' + vp.width);
    ok(await page.evaluate(() => { const m = [...document.querySelectorAll('#hero .mark')].slice(1).map((e) => e.getBoundingClientRect()), o = [...document.querySelectorAll('#sp button,#addb,#tab')].map((e) => e.getBoundingClientRect()); return m.every((a) => o.every((b) => a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom)); }), 'печать на книге ' + vp.width); await page.close(); }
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
  st.fail = true; await page.click(`#out [data-i="${pap}"]`); await page.waitForTimeout(300); await page.click('.ctl [aria-label="Изменить"]'); await page.waitForTimeout(400);
  await page.click('.fm .seg button[data-v="Прочитано"]'); await page.click('#rt button[data-v="4"]'); await page.fill('#rv textarea', 'Хорошая'); await shot(page, 'edit'); await page.click('.sv .btn');
  await page.waitForFunction(() => /Не сохранилось/.test(document.querySelector('#sav')?.textContent)); await shot(page, 'fail'); st.fail = false; await page.click('#sav button');
  await page.waitForFunction(() => /Сохранено/.test(document.querySelector('#sav')?.textContent));
  const e = JSON.parse(st.sent.at(-1).tree.find((f) => f.path === `library/books/${pap}.json`)?.content || '{}'), was = JSON.parse(readFileSync(`library/books/${pap}.json`));
  ok(e.s !== 'Не прочитано' && e.r === 4 && e.v === 'Хорошая' && e.rd && e.ad === was.ad && e.t === was.t && e.w === was.w, 'правка ' + JSON.stringify(e)); ok(!st.sent.at(-1).tree.some((f) => f.path === `library/k/${pap}.webp`), 'лишняя обложка');
  // поля: только цифры, предел длины, ошибка у поля
  await page.click('.ctl [aria-label="Изменить"]'); await page.waitForTimeout(300); const fld = (n) => page.locator('.fm label', { hasText: n }).locator('input,textarea').first();
  await fld('Страниц').fill(''); await fld('Страниц').pressSequentially('12аб345'); ok(await fld('Страниц').inputValue() === '1234', 'страницы: ' + await fld('Страниц').inputValue());
  await fld('Название').fill('я'.repeat(500)).catch(() => {}); ok((await fld('Название').inputValue()).length <= 500, 'длина'); await fld('Название').fill(''); await fld('Год издания').fill('3000'); const sentN = st.sent.length; await page.click('.sv .btn');
  ok(await page.locator('.er').count() >= 1 && st.sent.length === sentN, 'проверка полей'); await shot(page, 'bad'); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  // книга доехала до сайта — из браузера уходит
  await page.route(/\/library\/books\/\d+\.json/, (r) => { const i = +r.request().url().match(/(\d+)\.json/)[1]; const f = st.sent.at(-1).tree.find((q) => q.path === `library/books/${i}.json`); return r.fulfill({ body: f.content, contentType: 'application/json' }); });
  await page.evaluate(() => watch()); await page.waitForTimeout(300); ok(await page.evaluate(() => localStorage.getItem('books-new')) === '[]', 'память не очистилась');
  // удаление: вернуть можно сразу, потом файлы уходят с сайта
  const del = async () => { await page.click(`#out [data-i="${pap}"]`); await page.waitForTimeout(300); await page.click('.ctl [aria-label="Изменить"]'); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('.de').click()); await page.waitForTimeout(200); };
  const all = await page.locator('#out [data-i]').count(), n0 = st.sent.length; await del(); await shot(page, 'del'); ok(await page.locator('#out [data-i]').count() === all - 1, 'книга не ушла с полки'); await page.click('#sav button'); ok(await page.locator('#out [data-i]').count() === all, 'книга не вернулась');
  await del(); await page.waitForFunction(() => /Удалено, с сайта/.test(document.querySelector('#sav')?.textContent), null, { timeout: 12000 }); const gone = st.sent.at(-1).tree;
  ok(st.sent.length === n0 + 1 && gone.length === 2 && gone.every((f) => f.sha === null) && gone[0].path === `library/books/${pap}.json`, 'удаление ' + JSON.stringify(gone)); await page.reload(); await page.waitForTimeout(400);
  ok(!(await page.locator(`#out [data-i="${pap}"]`).count()), 'удалённая книга вернулась после перезагрузки');
}
{ // номер на печати дописан, панель прилипла с размытием, у каждой раскрытой книги есть рендер половин
  const { page } = await start(false, undefined, 'no-preference'); await page.waitForTimeout(1500);
  ok(!(await page.locator('.bar.stk').count()), 'размытие видно до прокрутки'); await page.mouse.wheel(0, 1200); await page.waitForTimeout(600); ok(await page.locator('.bar.stk .hz').count(), 'у панели нет размытия');
  await page.locator('#out [data-i="36"]').first().click(); await page.waitForSelector('.top .nn.dry', { timeout: 9000 }).catch(() => ok(false, 'номер на печати не дописан'));
  const lost = await page.evaluate(async () => { const u = RW.flatMap((n) => [`i/l${n}.webp`, `i/r${n}.webp`]), r = await Promise.all(u.map((x) => fetch(x, { method: 'HEAD' }))); return u.filter((_, i) => !r[i].ok); });
  ok(!lost.length, 'нет картинок разворота: ' + lost); await page.close();
}
{ // движение: соседи расступаются, книга уходит в карточку и возвращается на место
  const { page } = await start(false, undefined, 'no-preference'); const row = page.locator('#sp button'), n = await row.count(); await page.waitForTimeout(1500);
  const lay = () => page.evaluate(() => [...document.querySelectorAll('#sp button')].map((e) => [e.dataset.i, Math.round(e.getBoundingClientRect().left)]));
  const was = await lay(); await row.nth(4).click();
  await page.waitForFunction(([l, r]) => { const q = document.querySelectorAll('#sp button'), x = (i) => q[i].getBoundingClientRect().left; return x(3) < l - 10 && x(5) > r + 10; }, [was[3][1], was[5][1]], { timeout: 3000 }).catch(() => bad.push('соседи не расступились'));
  await page.waitForTimeout(1300); ok(await page.locator('#pan.on').count(), 'карточка из ряда не открылась'); await page.keyboard.press('Escape'); await page.mouse.move(5, 5); await page.waitForTimeout(2500);
  const now = await lay(); ok(now.length === n && now.every((q, i) => q[0] === was[i][0] && Math.abs(q[1] - was[i][1]) < 3), 'ряд не собрался обратно');
  ok(await row.nth(4).evaluate((e) => getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity === 1), 'книга не вернулась'); await page.close();
}
await b.close(); if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log('ok: библиотека');
