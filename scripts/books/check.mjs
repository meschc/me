// Проверка поиска: node scripts/books/check.mjs [isbn …]. Без номеров берёт набор, где каждый источник нужен хотя бы раз.
// Падает, если нашлось меньше трёх четвертей: значит, магазин сменил вёрстку или закрылся.
import { find } from './find.mjs';
const own = process.argv.slice(2);
const list = own.length ? own : ['9785961435825', '9785961475135', '9785170800858', '9785170801152', '9785907435421', '9780692586532', '9785699420964', '9785604787717'];
let ok = 0;
for (const n of list) {
  const t = Date.now(), b = await find(n);
  ok += b.ok;
  console.log(b.ok ? '+' : '-', n, Date.now() - t + ' мс', b.ok ? `${b.t[0][0]} / ${b.a[0]?.[0] ?? ''} / ${b.links.map(l => l[1]).join(', ')}` : b.error ?? '', b.failed?.length ? `не ответили: ${b.failed.join(', ')}` : '');
  await new Promise(r => setTimeout(r, 400));
}
console.log(`нашлось ${ok} из ${list.length}`);
process.exit(ok < list.length * .75 ? 1 : 0);
