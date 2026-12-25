// ds.mjs — на странице /ds.html есть каждый токен и каждый общий компонент. Что показать или пропустить — scripts/ds.mjs.
// Свежесть самой страницы проверяет шаг «Страницы для поисковиков собраны».
import { readFileSync, readdirSync } from 'node:fs';

// модулям сайта нужен минимум браузера
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = { search: '', pathname: '/', hash: '' };
globalThis.document = { documentElement: { lang: 'ru' } };
const { SHARED, SCREENS, SKIP, readTokens } = await import('../../scripts/ds.mjs');

const ROOT = new URL('../..', import.meta.url).pathname;
const read = (f) => readFileSync(ROOT + f, 'utf8');
const src = read('scripts/ds.mjs'), page = read('ds.html');
const bad = [], used = new Set();
const skip = (k) => k in SKIP && used.add(k);

// 1. токены
for (const { name } of readTokens(ROOT)) if (!page.includes(`data-token="${name}"`)) bad.push(`токена ${name} нет на странице: запусти node scripts/build.mjs`);

// 2. каждый файл стилей отнесён к общим или к экранам
const files = readdirSync(`${ROOT}css`).filter((f) => f.endsWith('.css') && f !== 'site.css').map((f) => f.slice(0, -4));
for (const f of files) if (!SHARED.includes(f) && !SCREENS.includes(f)) bad.push(`css/${f}.css: добавь в SHARED (общие компоненты) или в SCREENS (стили экрана)`);

// 3. классы общих стилей
const body = page.slice(page.indexOf('<body>'), page.indexOf('<script type="module">'));
const shown = new Set([...body.matchAll(/ class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)));
const known = new Set();
for (const f of SHARED) {
  const css = read(`css/${f}.css`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\((?:"[^"]*"|[^)]*)\)/g, '');
  for (const [, sel] of css.matchAll(/([^{}]+)\{/g)) if (!sel.trim().startsWith('@')) for (const [, c] of sel.matchAll(/\.([a-zA-Z][\w-]*)/g)) {
    if (known.has(c)) continue;
    known.add(c);
    if (!shown.has(c) && !skip(c)) bad.push(`.${c} (css/${f}.css) нет на странице`);
  }
}

// 4. компоненты js/ui и функции разметки parts.js: образец собран из них самих
for (const f of readdirSync(`${ROOT}js/ui`)) if (!src.includes(`'../js/ui/${f}'`) && !skip(f)) bad.push(`js/ui/${f} нет на странице`);
const parts = src.match(/import \{([^}]*)\} from '\.\.\/js\/views\/parts\.js'/)[1].split(',').map((x) => x.trim());
for (const [, n] of read('js/views/parts.js').matchAll(/^export (?:const|function) (\w+)/gm)) if (!parts.includes(n) && !skip(n)) bad.push(`${n}() из js/views/parts.js нет на странице`);

// 5. в SKIP нет лишнего: компонент удалили или уже показали
for (const k of Object.keys(SKIP)) if (!used.has(k)) bad.push(`SKIP: «${k}» больше не нужен`);

if (bad.length) { console.error(`${bad.join('\n')}\nОбразец — в SAMPLES, причина пропуска — в SKIP, всё в scripts/ds.mjs`); process.exit(1); }
console.log(`ok: дизайн-система полная, классов ${known.size}`);
