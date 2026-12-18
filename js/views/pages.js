// pages.js — «Кто я» и «Контакты»
import { icon } from '../icons.js';
import { me, socials, cv as cvData } from '../data.js';
import { rows, copyMail, writeTg, mdOpts } from './parts.js';
import { t, text, lang } from '../i18n.js';

export const about = () => `
<article class="single" data-stagger>
  <div class="me-head about-head bf">
    <span data-zoom="natural" class="portrait still"><img src="img/me.webp" alt="${t('me.photo')}" width="170" height="200"></span>
    <div><h1>${t('ui.aboutTitle')}</h1><p class="sub">${t('ui.aboutSub', { role: me.role })}</p></div>
  </div>
  ${text('about', mdOpts)}
  <div class="bf">${rows(t('about.rows'))}</div>
</article>`;

export const contacts = () => `
<article class="single" data-stagger>
  <h1 class="bf">${t('ui.contactsTitle')}</h1>
  <p class="sub bf">${t('ui.contactsSub')}</p>
  <div class="cards bf">
    ${socials.map((s) => `<a class="ccard${s.dark ? ' mono' : ''}" href="${s.href}" target="_blank" rel="noopener" style="--brand:${s.brand};--on:${s.on}" aria-label="${s.title === 'Telegram' ? t('ui.writeTg') : t('ui.goTo', { s: s.title })}">
      <span class="ccard-logo">${icon(s.logo, 'ic fill')}</span><span class="ccard-text"><b>${s.title}</b><span>${s.href.replace(/^https:\/\//, '')}</span></span>${icon('arrow-up-right', 'ic arr')}</a>`).join('')}
    <button class="ccard" data-copy="${me.email}" style="--brand:#EA4335;--on:#fff" aria-label="${t('ui.copyMail')}">
      <span class="ccard-logo">${icon('b-gmail', 'ic fill')}</span><span class="ccard-text"><b>${t('ui.mail')}</b><span class="swap"><span class="a">${me.email}</span><span class="b">${t('ui.copied')}</span></span></span>${icon('copy', 'ic arr')}</button>
  </div>
  <div class="btns bf">${writeTg()}${copyMail()}</div>
</article>`;

// Резюме на сайте: превью документа, скачать PDF, открыть отдельной страницей (её удобно пересылать)
// PDF и документ на языке сайта: тексты резюме — i18n → cv, файлы PDF собирает scripts/cv-pdf.mjs
export const cv = () => { const doc = `kirill-meshcheryakov/${lang === 'en' ? '?lang=en' : ''}`; return `
<article class="single cv-page" data-stagger>
  <h1 class="bf">${t('ui.cvTitle')}</h1>
  <p class="sub bf">${t('ui.cvSub')}</p>
  <div class="btns bf">
    <a class="btn sm" href="${cvData.pdf[lang] || cvData.pdf.ru}" download="${t('cv.pdfName')}">${icon('file-text')} ${t('ui.cvDownload')}</a>
    <a class="btn ghost sm" href="${doc}" target="_blank" rel="noopener">${t('ui.cvOpen')} ${icon('arrow-up-right')}</a>
  </div>
  <div class="embed doc bf"><iframe src="${doc}" title="${t('ui.cvFrame')}" loading="lazy"></iframe></div>
</article>`; };

// превью документа рисуем в ширину компьютера (1040px) и уменьшаем под колонку, чтобы не включалась мобильная вёрстка
// ширина листа резюме (kirill-meshcheryakov/: 800 + поля) — лист заполняет рамку по ширине, рамка в пропорциях A4
const DOC_W = 864;
export function fitDocs(root = document) {
  root.querySelectorAll('.embed.doc').forEach((box) => {
    const f = box.querySelector('iframe');
    // на телефоне резюме открывается своей мобильной вёрсткой: уменьшенный лист там не прочитать
    const fit = () => { if (box.clientWidth < 600) { Object.assign(f.style, { width: '100%', height: '100%', transform: 'none' }); return; } const k = box.clientWidth / DOC_W; f.style.width = `${DOC_W}px`; f.style.height = `${box.clientHeight / k}px`; f.style.transform = `scale(${k})`; };
    new ResizeObserver(fit).observe(box); fit();
  });
}
