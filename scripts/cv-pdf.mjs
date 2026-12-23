// cv-pdf.mjs — собирает PDF резюме из kirill-meshcheriakov/ на каждом языке: assets/Kirill-Meshcheriakov-CV-RU.pdf (русский), assets/Kirill-Meshcheriakov-CV.pdf (английский),
// и мини-лист A4 для подсказки у ссылки «Резюме» на главной: img/cv-a4.webp, img/cv-a4-en.webp.
// PDF — это та же страница, напечатанная в A4, поэтому файл и страница не расходятся.
// Запуск: node scripts/cv-pdf.mjs [--force] (нужен playwright; в CI это делает сценарий og после вливания).
// Отпечаток напечатанной страницы лежит в assets/cv-pdf.json: если резюме не поменялось, PDF не пересобирается
// (иначе файл менялся бы каждый раз из-за даты создания внутри PDF).
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// data.js тянет код браузера: ставим те же заглушки, что в build.mjs и og.mjs
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = { search: '' };
globalThis.document = { documentElement: { lang: 'ru' } };
const { cv } = await import('../js/data.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.md': 'text/markdown', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html');
  try { const body = await readFile(join(ROOT, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const STAMP = join(ROOT, 'assets/cv-pdf.json');
const stamps = existsSync(STAMP) ? JSON.parse(await readFile(STAMP, 'utf8')) : {};
const force = process.argv.includes('--force');
const style = (await readFile(join(ROOT, 'kirill-meshcheriakov/index.html'), 'utf8')).match(/<style>[\s\S]*?<\/style>/)?.[0] || '';

const browser = await chromium.launch();
for (const [lang, file] of Object.entries(cv.pdf)) {
  const page = await browser.newPage({ viewport: { width: 1040, height: 1400 } });
  await page.goto(`${base}/kirill-meshcheriakov/?lang=${lang}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const stamp = createHash('sha1').update(style + await page.locator('#cv').innerHTML()).digest('hex').slice(0, 12);
  if (!force && stamps[lang] === stamp && existsSync(join(ROOT, file)) && existsSync(join(ROOT, cv.preview[lang]))) { console.log(`${file}: без изменений`); await page.close(); continue; }
  stamps[lang] = stamp;
  await page.pdf({ path: join(ROOT, file), format: 'A4', printBackground: true, margin: { top: '10mm', bottom: '8mm', left: '0', right: '0' } });
  // мини-лист: та же печатная вёрстка, снимок 520 px по ширине, в webp через canvas самого Chromium
  await page.emulateMedia({ media: 'print' });
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.evaluate(() => { document.body.style.paddingTop = '38px'; });
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 794, height: 1123 } });
  const webp = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = 520; c.height = 736;
    const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, 520, 736);
    return c.toDataURL('image/webp', 0.86).split(',')[1];
  }, png.toString('base64'));
  await writeFile(join(ROOT, cv.preview[lang]), Buffer.from(webp, 'base64'));
  await page.close();
  console.log(`${file}, ${cv.preview[lang]}: ${lang}`);
}
await browser.close();
server.close();
await writeFile(STAMP, JSON.stringify(stamps, null, 2) + '\n');
