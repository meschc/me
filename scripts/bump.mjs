// bump.mjs — +0.01 к версии сайта и сегодняшняя дата (js/data.js); зовёт .github/workflows/case.yml
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../js/data.js', import.meta.url), s = readFileSync(f, 'utf8');
writeFileSync(f, s.replace(/version: '([\d.]+)', updated: '[\d-]+'/, (_, v) => `version: '${(Number(v) + 0.01).toFixed(2)}', updated: '${new Date().toISOString().slice(0, 10)}'`));
