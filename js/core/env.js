// env.js — флаги среды и короткие селекторы
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const fine = matchMedia('(pointer: fine)').matches;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const fontsReady = () => (document.fonts ? document.fonts.ready : Promise.resolve());
// токены движения из css/tokens.css — чтобы таймеры JS шли в ногу с CSS: tok('--blur-m') → '8px', ms('--t-fast') → 200
export const tok = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const ms = (name) => parseFloat(tok(name)) * (tok(name).endsWith('ms') ? 1 : 1000);
