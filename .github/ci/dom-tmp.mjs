import { chromium } from 'playwright';
const b = await chromium.launch(); console.log('chromium', b.version());
const run = async (name, mock) => {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } }); const t0 = Date.now(), log = (...a) => console.log(name, ((Date.now() - t0) / 1000).toFixed(1), ...a);
  p.on('framenavigated', (f) => log('рамка', f.url().slice(0, 120))); p.on('pageerror', (e) => log('ОШИБКА', e.message));
  if (mock) await p.route(/music\.yandex\.ru/, (r) => r.fulfill({ contentType: 'text/html', body: 'x' }));
  await p.goto('http://localhost:8765/'); await p.waitForSelector('#view:not([data-prerendered])', { state: 'attached' });
  await p.evaluate(() => document.querySelector('.dom').scrollIntoView({ block: 'center' }));
  await p.waitForSelector('.dom.ready', { timeout: 40000, state: 'attached' }); await p.waitForTimeout(500);
  const st = () => p.evaluate(() => `${location.pathname} ${document.querySelector('.dom')?.className} прокрутка ${scrollY} высота ${document.body.scrollHeight} шагов ${history.length}`);
  log(await st()); await p.click('.dom-go');
  for (const w of [300, 1500, 3000]) { await p.waitForTimeout(w); log('открыта', await st()); }
  for (let i = 1; i < 4; i++) { await p.evaluate(() => history.back()); for (const w of [300, 1500, 3000]) { await p.waitForTimeout(w); log('назад', i, await st()); } if (!(await st()).startsWith('/homepage')) break; }
};
for (const m of [0, 1]) await run(m ? 'подмена' : 'настоящий', m).catch((e) => console.log(e.message));
await b.close();
