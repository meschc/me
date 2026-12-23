// edit-doc.mjs — редактор кейсов не портит текст: все кейсы проходят «Markdown → редактор → Markdown», и сайт рисует из них ту же страницу
import { readFileSync, readdirSync } from 'node:fs';
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
const { md } = await import('../../js/md.js');
const { parse, serialize } = await import('../../js/edit/doc.js');
let bad = 0, n = 0;
for (const l of ['ru', 'en']) for (const f of readdirSync(`content/${l}`)) {
  const src = readFileSync(`content/${l}/${f}`, 'utf8'), out = serialize(parse(src)), o = { chapters: true, cmp: { before: '', after: '', both: '' } };
  // главы без своего якоря получают его, это не ошибка
  if (md(src, o).replace(/\s+/g, ' ') !== md(out, o).replace(/\s+/g, ' ')) { bad++; const a = md(src, o).split('\n'), b = md(out, o).split('\n'); const i = a.findIndex((x, k) => x !== b[k]); console.error(`${l}/${f}\n  было:  ${a[i]?.slice(0, 200)}\n  стало: ${b[i]?.slice(0, 200)}`); }
  n++;
}
console.log(`редактор: ${n - bad} из ${n} текстов без изменений`);
process.exit(bad ? 1 : 0);
