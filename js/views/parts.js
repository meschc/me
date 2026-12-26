// parts.js — общие куски разметки для разных экранов
import { sign } from '../fx/sign.js';
import { icon } from '../icons.js';
import { me, workById, thumb, site, liveHref } from '../data.js';
import { t, locale } from '../i18n.js';
import { inline } from '../md.js';
import { inText } from '../brands.js';
import { forPhone } from '../ui/pic.js';

// опыт считается от 2022 года, чтобы цифра на сайте не устаревала
export const experience = (ru) => { const n = new Date().getFullYear() - 2022; return t('years', null, ru)[n] || t('yearsMany', { n }, ru); };

// маленький значок работы перед ссылкой в тексте
export const ico = (src) => src.startsWith('<') ? src : `<img class="ico" src="${src}" alt="" aria-hidden="true">`;

// подписи ползунка «было и стало» (js/ui/cmp.js)
export const cmpLabels = () => ({ before: t('ui.before'), after: t('ui.after'), both: t('ui.beforeAfter') });

// настройки Markdown для текстов сайта: ссылка на работу (/uklad/) получает значок и превью картинки,
// подпись превью — из кавычек в ссылке; {{experience}} — сколько лет опыта
export const mdOpts = (ru) => ({
  vars: { experience: experience(ru) },
  cmp: cmpLabels(),
  link: (href, note, txt) => {
    const w = workById(href.match(/^\/([\w-]+)\/$/)?.[1]);
    if (!w) return null;
    return `<a class="ln" href="${href}"${w.img ? ` data-peek="${thumb(w.img)}"` : ''} data-note="${note || `${w.title} · ${w.lead}`}">${ico(w.logoTile ? w.logo : icon(w.icon, 'ico ic'))}${txt}</a>`;
  },
});

// переход «← Все работы», «Все посты →»: тихая ссылка со стрелкой, без подчёркивания (подчёркнуты только ссылки в тексте).
// Один компонент на весь сайт; dir — куда смотрит стрелка, cls — место (back — над заголовком страницы)
export const go = (href, label, { dir = 'right', cls = '' } = {}) => dir === 'left'
  ? `<a class="go${cls ? ` ${cls}` : ''}" href="${href}">${icon('arrow-left')} ${label}</a>`
  : `<a class="go${cls ? ` ${cls}` : ''}" href="${href}">${label} ${icon('arrow-right')}</a>`;

export const rows = (list) =>
  `<dl class="rows${list.length === 1 ? ' one' : ''}">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${inText(inline(String(v)))}</dd></div>`).join('')}</dl>`;

export const media = (w, big) => w.img
  ? `<div class="media${big ? ' big' : ''}"${w.case ? ' data-zoom' : ''}><img src="${w.img}"${forPhone(w.img)} alt="${w.title}: ${w.lead}" loading="lazy"${w.pos ? ` style="object-position:${w.pos}"` : ''}><span class="glare"></span></div>`
  : `<div class="media dark"><canvas data-ascii></canvas><span class="soon">${t('ui.soonMedia', { title: w.title })}</span></div>`;

export const copyMail = (cls = 'btn ghost sm') =>
  `<button class="${cls}" data-copy="${me.email}"><span class="swap"><span class="a">${icon('at-sign')} ${t('ui.copyMail')}</span><span class="b">${icon('check')} ${t('ui.copied')}</span></span></button>`;

export const writeTg = (cls = 'btn sm') =>
  `<a class="${cls}" href="${me.telegram}" target="_blank" rel="noopener">${icon('telegram', 'ic fill')} ${t('ui.writeTg')}</a>`;

// кнопка живой версии в шапке работы: коротко «Открыть», полный адрес — в подсказке. Один компонент для кейса и страницы работы
export const cta = (w) => w.href ? `<a class="btn sm case-cta" href="${liveHref(w)}" target="_blank" rel="noopener" data-tip="${t('ui.open', { label: w.hrefLabel })}">${t('ui.openShort')} ${icon('arrow-up-right')}</a>` : '';

// подвал — подпись (js/fx/sign.js) и одна тихая строка на всех страницах: имя и год, версия и дата обновления (по клику — из чего сделан сайт),
// звёзды-пасхалки «★ n/10» (числа и поповер — js/fx/stars.js), наверх
// дата обновления сама берётся из времени выкладки страницы (Last-Modified), запасной вариант — site.updated
const updated = () => { const d = new Date(document.lastModified); return Number.isNaN(+d) || d.getFullYear() < 2026 ? site.updated : d; };
const upd = (d) => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long' }).format(new Date(d));
export const footer = () => `
<footer class="foot bf">
  ${sign()}
  <span>© ${new Date().getFullYear()} ${me.name}</span>
  <details class="foot-v soft"><summary>${t('ui.footVersion', { v: site.version })} · ${t('ui.footUpdated', { date: upd(updated()) })}</summary>
    <dl>${['code', 'font', 'icons', 'weather', 'sky', 'blog', 'host'].map((k, i) => `<div style="--ki:${i}"><dt>${t(`ui.aboutSite.${k}.0`)}</dt><dd>${t(`ui.aboutSite.${k}.1`)}</dd></div>`).join('')}</dl></details>
  <button class="foot-stars" data-stars aria-haspopup="dialog" aria-expanded="false">${icon('star')}<span class="vh">${t('stars.title')} </span><span><span data-stars-n>0</span>/<span data-stars-all></span></span></button>
  <button class="foot-up" data-up>${t('ui.toTop')} ${icon('arrow-up')}</button>
</footer>`;
