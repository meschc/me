// Помощник на маке: ищет книгу по просьбе страницы библиотеки. Слушает только сам мак, отвечает только kirmesch.ru.
//   /find?isbn=…  варианты полей и обложек      /cover?u=…  сама картинка (магазины не отдают её чужим страницам)
import http from 'node:http';
import { find } from './find.mjs';

const PORT = +process.env.PORT || 4317;
const PAGES = new Set(['https://kirmesch.ru', 'http://localhost:8765']);
const COVERS = new Map([['content.img-gorod.ru', '/pim/'], ['static10.labirint.ru', '/books/'], ['fantlab.ru', '/images/editions/'], ['covers.openlibrary.org', '/b/']]);
const okCover = (s) => { try { const u = new URL(s); return u.protocol === 'https:' && !u.port && COVERS.has(u.host) && u.pathname.startsWith(COVERS.get(u.host)); } catch { return false; } };

http.createServer(async (req, res) => {
  const from = req.headers.origin, host = req.headers.host;
  const end = (code, body = '', type = 'application/json; charset=utf-8') => { res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
  if (host !== `localhost:${PORT}` && host !== `127.0.0.1:${PORT}`) return end(403);
  if (!PAGES.has(from)) return end(403);
  res.setHeader('access-control-allow-origin', from);
  res.setHeader('vary', 'origin');
  res.setHeader('access-control-allow-private-network', 'true');
  if (req.method === 'OPTIONS') return end(204);
  if (req.method !== 'GET') return end(405);
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/find') return end(200, JSON.stringify(await find(url.searchParams.get('isbn'))));
    if (url.pathname === '/cover') {
      const u = url.searchParams.get('u');
      if (!okCover(u)) return end(400);
      const r = await fetch(u, { signal: AbortSignal.timeout(15000) }), type = r.headers.get('content-type') || '';
      if (!r.ok || !type.startsWith('image/')) return end(502);
      return end(200, Buffer.from(await r.arrayBuffer()), type);
    }
    end(404);
  } catch (e) { end(502, JSON.stringify({ ok: false, error: String(e.message) })); }
}).listen(PORT, '127.0.0.1', () => console.log(`поиск книг: http://localhost:${PORT}`));
