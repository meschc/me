// parts.js — общие куски разметки для разных экранов
import { icon } from '../icons.js';
import { me, workById, thumb, works, socials, site } from '../data.js';
import { t } from '../i18n.js';
import { inline } from '../md.js';
import { inText } from '../brands.js';

// опыт считается от 2022 года, чтобы цифра на сайте не устаревала
export const experience = (ru) => { const n = new Date().getFullYear() - 2022; return t('years', null, ru)[n] || t('yearsMany', { n }, ru); };

// маленький значок работы перед ссылкой в тексте
export const ico = (src) => src.startsWith('<') ? src : `<img class="ico" src="${src}" alt="" aria-hidden="true">`;

// настройки Markdown для текстов сайта: ссылка на работу (/uklad/) получает значок и превью картинки,
// подпись превью — из кавычек в ссылке; {{experience}} — сколько лет опыта
export const mdOpts = (ru) => ({
  vars: { experience: experience(ru) },
  link: (href, note, txt) => {
    const w = workById(href.match(/^\/([\w-]+)\/$/)?.[1]);
    if (!w) return null;
    return `<a class="ln" href="${href}"${w.img ? ` data-peek="${thumb(w.img)}"` : ''} data-note="${note || `${w.title} · ${w.lead}`}">${ico(w.logoTile ? w.logo : icon(w.icon, 'ico ic'))}${txt}</a>`;
  },
});

export const rows = (list) =>
  `<dl class="rows${list.length === 1 ? ' one' : ''}">${list.map(([k, v]) => `<div><dt>${k}</dt><dd>${inText(inline(String(v)))}</dd></div>`).join('')}</dl>`;

export const media = (w, big) => w.img
  ? `<div class="media${big ? ' big' : ''}"${w.case ? ' data-zoom' : ''}><img src="${w.img}" alt="${w.title}: ${w.lead}" loading="lazy"${w.pos ? ` style="object-position:${w.pos}"` : ''}><span class="glare"></span></div>`
  : `<div class="media dark"><canvas data-ascii></canvas><span class="soon">${t('ui.soonMedia', { title: w.title })}</span></div>`;

export const copyMail = (cls = 'btn ghost sm') =>
  `<button class="${cls}" data-copy="${me.email}"><span class="swap"><span class="a">${icon('at-sign')} ${t('ui.copyMail')}</span><span class="b">${icon('check')} ${t('ui.copied')}</span></span></button>`;

export const writeTg = (cls = 'btn sm') =>
  `<a class="${cls}" href="${me.telegram}" target="_blank" rel="noopener">${icon('telegram', 'ic fill')} ${t('ui.writeTg')}</a>`;

// подвал главной: кто я, работы, разделы сайта, связь — чтобы в конце страницы было куда идти дальше
export const footer = () => `
<footer class="foot" data-stagger>
  <div class="foot-me bf"><b>${me.name}</b><span>${me.role}</span>${writeTg('btn sm')}</div>
  <nav class="foot-nav bf" aria-label="${t('ui.footNav')}">
    <div><h3>${t('nav.works')}</h3>${works.filter((w) => !w.archive).slice(0, 6).map((w) => `<a href="/${w.id}/">${w.title}</a>`).join('')}</div>
    <div><h3>${t('ui.footSite')}</h3>${['blog', 'about', 'contacts', 'cv'].map((r) => `<a href="/${r}/">${t(`nav.${r}`)}</a>`).join('')}</div>
    <div><h3>${t('ui.footLinks')}</h3>${socials.map((x) => `<a href="${x.href}" target="_blank" rel="noopener">${x.title}</a>`).join('')}<button class="foot-mail" data-copy="${me.email}"><span class="swap"><span class="a">${me.email}</span><span class="b">${t('ui.copied')} ${icon('check')}</span></span></button></div>
  </nav>
  <p class="foot-end bf"><span>© ${new Date().getFullYear()} ${me.name}</span><span>${t('ui.footVersion', { v: site.version })}</span></p>
</footer>`;
