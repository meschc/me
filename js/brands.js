// brands.js — маленькие цветные логотипы сервисов рядом с упоминаниями в тексте (Google S2, GitHub, Telegram, Claude…).
// Ссылка наружу получает логотип по адресу (byHref), значение в свойствах кейса — по слову (inText).
import { icon } from './icons.js';

const svg = (body, cls = '') => `<svg class="brand${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;

// лучи «искры» Claude: угол, длина; рисуются линиями от центра
const rays = [[0, 10], [32, 8], [61, 10], [95, 7.5], [124, 10], [151, 8], [182, 9.5], [214, 7.5], [242, 10], [270, 8.5], [302, 9.5], [331, 7.5]];
const spark = rays.map(([a, l]) => { const r = (a * Math.PI) / 180; return `<path d="M12 12L${(12 + Math.cos(r) * l).toFixed(2)} ${(12 + Math.sin(r) * l).toFixed(2)}"/>`; }).join('');

export const B = {
  google: svg('<path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.290-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.09A6.6 6.6 0 0 1 5.49 12c0-.73.13-1.43.35-2.090V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>'),
  github: icon('b-github', 'brand fill gh'),
  telegram: icon('telegram', 'brand fill tgm'),
  claude: svg(`<g stroke="#D97757" stroke-width="2.7" stroke-linecap="round">${spark}</g>`),
  openai: svg('<path fill="currentColor" d="M22.28 9.82a5.98 5.98 0 0 0-.52-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 4.98 4.18a5.98 5.98 0 0 0-4 2.9 6.05 6.05 0 0 0 .75 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.52 2.9A5.98 5.98 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.21 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.07zM13.26 22.43a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5zM3.6 18.3a4.47 4.470 0 0 1-.54-3.01l.14.09 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06l-4.84 2.79a4.5 4.5 0 0 1-6.14-1.65zM2.34 7.9a4.48 4.48 0 0 1 2.37-1.97v5.68a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.87zm16.6 3.86-5.84-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.68a.79.79 0 0 0-.4-.66zm2.010-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66zM8.31 12.86 6.29 11.7a.08.08 0 0 1-.04-.06V6.08a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.8.8 0 0 0-.39.68zm1.1-2.37L12 8.98l2.6 1.5v3L12 15l-2.6-1.5z"/>'),
  figma: svg('<path fill="#0ACF83" d="M8 24a4 4 0 0 0 4-4v-4H8a4 4 0 0 0 0 8z"/><path fill="#A259FF" d="M4 12a4 4 0 0 1 4-4h4v8H8a4 4 0 0 1-4-4z"/><path fill="#F24E1E" d="M4 4a4 4 0 0 1 4-4h4v8H8a4 4 0 0 1-4-4z"/><path fill="#FF7262" d="M12 0h4a4 4 0 0 1 0 8h-4z"/><path fill="#1ABCFE" d="M20 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z"/>'),
};

// адрес → логотип
export const byHref = (href) => {
  const h = (href.match(/^https?:\/\/([^/]+)/)?.[1] || '').replace(/^www\./, '');
  if (/github\.com$/.test(h)) return B.github;
  if (/(^|\.)t\.me$|telegram\.(me|org)$/.test(h)) return B.telegram;
  if (/s2geometry\.io$|google\./.test(h)) return B.google;
  if (/figma\.com$/.test(h)) return B.figma;
  if (/claude\.(ai|com)$|anthropic\.com$/.test(h)) return B.claude;
  return '';
};

// значение в свойствах: «Claude Opus 5» → логотип перед словом
export const inText = (s) => String(s)
  .replace(/(^|[\s,(])(Claude\b)/g, `$1<span class="with-brand">${B.claude}$2</span>`)
  .replace(/(^|[\s,(])((?:Chat)?GPT[\w.-]*)/g, `$1<span class="with-brand">${B.openai}$2</span>`)
  .replace(/(^|[\s·(])(Figma)\b/g, `$1<span class="with-brand">${B.figma}$2</span>`);
