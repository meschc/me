// pages.js — «Кто я» и «Контакты»
import { icon } from '../icons.js';
import { me, socials } from '../data.js';
import { rows, copyMail, writeTg, mdOpts } from './parts.js';
import { t, text } from '../i18n.js';

export const about = () => `
<article class="single" data-stagger>
  <h1 class="bf">${t('ui.aboutTitle')}</h1>
  <p class="sub bf">${t('ui.aboutSub', { role: me.role })}</p>
  ${text('about', mdOpts)}
  <div class="bf">${rows(t('about.rows'))}</div>
</article>`;

export const contacts = () => `
<article class="single" data-stagger>
  <h1 class="bf">${t('ui.contactsTitle')}</h1>
  <p class="sub bf">${t('ui.contactsSub')}</p>
  <div class="links bf">
    ${socials.map((s) => `<a href="${s.href}" target="_blank" rel="noopener"><span>${s.title}</span><span class="r" data-tip="${s.title === 'Telegram' ? t('ui.writeTg') : t('ui.goTo', { s: s.title })}">${s.href.replace(/^https:\/\//, '')} ${icon('arrow-up-right', 'ic arr')}</span></a>`).join('')}
    <button data-copy="${me.email}"><span>${t('ui.mail')}</span><span class="r swap" data-tip="${t('ui.copyMail')}"><span class="a">${me.email} ${icon('copy', 'ic arr')}</span><span class="b">${t('ui.copied')} ${icon('check')}</span></span></button>
  </div>
  <div class="btns bf">${writeTg()}${copyMail()}</div>
</article>`;

// Резюме на сайте: превью документа, скачать PDF, открыть отдельной страницей (её удобно пересылать)
export const cv = () => `
<article class="single cv-page" data-stagger>
  <h1 class="bf">${t('ui.cvTitle')}</h1>
  <p class="sub bf">${t('ui.cvSub')}</p>
  <div class="btns bf">
    <a class="btn sm" href="assets/cv.pdf" download="${t('ui.cvFile')}">${icon('file-text')} ${t('ui.cvDownload')}</a>
    <a class="btn ghost sm" href="resume.html" target="_blank" rel="noopener">${t('ui.cvOpen')} ${icon('arrow-up-right')}</a>
  </div>
  <div class="embed doc bf"><iframe src="resume.html" title="${t('ui.cvFrame')}" loading="lazy"></iframe></div>
</article>`;

// превью документа рисуем в ширину компьютера (1040px) и уменьшаем под колонку, чтобы не включалась мобильная вёрстка
const DOC_W = 1040;
export function fitDocs(root = document) {
  root.querySelectorAll('.embed.doc').forEach((box) => {
    const f = box.querySelector('iframe');
    // на телефоне резюме открывается своей мобильной вёрсткой: уменьшенный лист там не прочитать
    const fit = () => { if (box.clientWidth < 600) { Object.assign(f.style, { width: '100%', height: '100%', transform: 'none' }); return; } const k = box.clientWidth / DOC_W; f.style.width = `${DOC_W}px`; f.style.height = `${box.clientHeight / k}px`; f.style.transform = `scale(${k})`; };
    new ResizeObserver(fit).observe(box); fit();
  });
}
