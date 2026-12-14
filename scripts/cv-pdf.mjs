// cv-pdf.mjs — собирает PDF резюме из resume.html на каждом языке: assets/cv.pdf (русский), assets/cv-en.pdf.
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
const { cv } = await import('../js/data.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.md': 'text/markdown', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2' };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  try { const body = await readFile(join(ROOT, path)); res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;

const STAMP = join(ROOT, 'assets/cv-pdf.json');
const stamps = existsSync(STAMP) ? JSON.parse(await readFile(STAMP, 'utf8')) : {};
const force = process.argv.includes('--force');
const style = (await readFile(join(ROOT, 'resume.html'), 'utf8')).match(/<style>[\s\S]*?<\/style>/)?.[0] || '';

const browser = await chromium.launch();
for (const [lang, file] of Object.entries(cv.pdf)) {
  const page = await browser.newPage({ viewport: { width: 1040, height: 1400 } });
  await page.goto(`${base}/resume.html?lang=${lang}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const stamp = createHash('sha1').update(style + await page.locator('#cv').innerHTML()).digest('hex').slice(0, 12);
  if (!force && stamps[lang] === stamp && existsSync(join(ROOT, file))) { console.log(`${file}: без изменений`); await page.close(); continue; }
  stamps[lang] = stamp;
  await page.pdf({ path: join(ROOT, file), format: 'A4', printBackground: true, margin: { top: '10mm', bottom: '8mm', left: '0', right: '0' } });
  await page.close();
  console.log(`${file}: ${lang}`);
}
await browser.close();
server.close();
await writeFile(STAMP, JSON.stringify(stamps, null, 2) + '\n');
