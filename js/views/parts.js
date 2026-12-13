// parts.js — общие куски разметки для разных экранов
import { icon } from '../icons.js';
import { me } from '../data.js';

// опыт считается от 2022 года, чтобы цифра на сайте не устаревала
const YEARS = ['', 'Год', 'Два года', 'Три года', 'Четыре года', 'Пять лет', 'Шесть лет', 'Семь лет', 'Восемь лет', 'Девять лет', 'Десять лет'];
export const experience = () => YEARS[Math.min(10, new Date().getFullYear() - 2022)] || `${new Date().getFullYear() - 2022} лет`;

// маленький значок работы перед ссылкой в тексте
export const ico = (src) => src.startsWith('<') ? src : `<img class="ico" src="${src}" alt="" aria-hidden="true">`;

export const rows = (list) =>
  `<dl class="rows${list.length === 1 ? ' one' : ''}">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

export const media = (w, big) => w.img
  ? `<div class="media${big ? ' big' : ''}"${w.case ? ' data-zoom' : ''}><img src="${w.img}" alt="${w.title}: ${w.lead}" loading="lazy"${w.pos ? ` style="object-position:${w.pos}"` : ''}><span class="glare"></span></div>`
  : `<div class="media dark"><canvas data-ascii></canvas><span class="soon">${w.title} · скоро</span></div>`;

export const copyMail = (cls = 'btn ghost sm') =>
  `<button class="${cls}" data-copy="${me.email}"><span class="swap"><span class="a">${icon('at-sign')} Скопировать почту</span><span class="b">${icon('check')} Скопировано</span></span></button>`;

export const writeTg = (cls = 'btn sm') =>
  `<a class="${cls}" href="${me.telegram}" target="_blank" rel="noopener">${icon('telegram', 'ic fill')} Написать в Telegram</a>`;
