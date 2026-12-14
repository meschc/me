// cv.js — резюме (resume.html). Один источник с сайтом: имя, роль, почта, Telegram и соцсети — из data.js,
// тексты резюме — i18n/<язык>.json → cv. scripts/build.mjs вписывает русскую версию прямо в resume.html,
// в браузере js/cv.js перерисовывает её на выбранном языке.
import { icon } from '../icons.js';
import { me, socials, cv } from '../data.js';
import { t, plural, lang, locale } from '../i18n.js';

const ext = (href, label) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`;
// все значки резюме — одной линией, бренды тоже (линейные версии l-*), чтобы список выглядел ровно
const LINE = { telegram: 'send', 'b-github': 'l-github', 'b-x': 'l-x', 'b-layers': 'l-layers' };
const li = (ic, html) => `<li>${icon(LINE[ic] || ic, 'ic')}${html}</li>`;
const bare = (href) => href.replace(/^https?:\/\//, '').replace(/\/$/, '');
const phone = (p) => p.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '+7 ($1) $2-$3-$4');

export const years = () => new Date().getFullYear() - 2022;
export const title = () => t('cv.title', { name: me.name });

export const html = () => {
  const n = years();
  const date = new Date(cv.updated).toLocaleDateString(locale(), lang === 'en' ? { day: 'numeric', month: 'long', year: 'numeric' } : { day: '2-digit', month: '2-digit', year: 'numeric' });
  // ссылки: сайт и соцсети сайта, кроме личного Telegram (он уже в контактах)
  const links = [li('globe', ext('https://kirmesch.ru', 'kirmesch.ru')),
    ...socials.filter((s) => s.href !== me.telegram).map((s) => li(s.logo, ext(s.href, bare(s.href))))];
  return `
<div class="header">
  <div class="name">
    <img src="/assets/img/img.webp" alt="${t('me.photo')}">
    <div><h1>${me.name}</h1><p>${me.role}</p></div>
  </div>
  <div class="actions">
    <a class="lang" href="?lang=${lang === 'en' ? 'ru' : 'en'}" data-lang title="${t('ui.langTip')}">${t('ui.langOther')}</a>
    <button id="download">${t('cv.download')}</button>
  </div>
</div>
<div class="tags">
  <p class="tag">${t('ui.moscow')}</p>
  <p class="tag" data-exp>${plural(n, 'cv.exp').replace('{n}', n)}</p>
  ${t('cv.tags').map((x) => `<p class="tag">${x}</p>`).join('\n  ')}
</div>
<div class="body">
  <div class="contacts">
    <h2>${t('cv.h.contacts')}</h2>
    <ul>
      ${li('send', ext(me.telegram, bare(me.telegram)))}
      ${li('mail', `<a href="mailto:${me.email}">${me.email}</a>`)}
      ${li('phone', `<a href="tel:${me.phone}">${phone(me.phone)}</a>`)}
    </ul>
    <h2>${t('cv.h.links')}</h2>
    <ul>
      ${links.join('\n      ')}
    </ul>
    <h2>${t('cv.h.refs')}</h2>
    <ul>
      ${cv.refs.map(([k, href]) => li('send', ext(href, t(`cv.refs.${k}`)))).join('\n      ')}
    </ul>
  </div>
  <div class="info">
    <h2>${t('cv.h.summary')}</h2>
    <p>${t('cv.summary')}</p>
    <h2>${t('cv.h.skills')}</h2>
    <ul>
      ${t('cv.skills').map((x) => `<li>${x}</li>`).join('\n      ')}
    </ul>
    <h2>${t('cv.h.jobs')}</h2>
    ${t('cv.jobs').map((j) => `<div class="job">
      <div class="tittle"><h3>${j.title}</h3><h3 class="transparent">${j.period}</h3></div>
      <ul>${j.items.map((x) => `<li>${x}</li>`).join('')}</ul>
    </div>`).join('\n    ')}
    <h2>${t('cv.h.awards')}</h2>
    <ul>
      ${t('cv.awards').map((x) => `<li>${x}</li>`).join('\n      ')}
    </ul>
    <h2>${t('cv.h.edu')}</h2>
    <p>${t('cv.edu')}</p>
    <p class="transparent" style="margin-top: 1.5em;">${t('cv.updated', { date })}</p>
  </div>
</div>
<button class="share-button" id="share">${t('cv.downloadMobile')}</button>`;
};
