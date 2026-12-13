// pages.js — «Кто я» и «Контакты»
import { icon } from '../icons.js';
import { me, socials } from '../data.js';
import { rows, copyMail, writeTg } from './parts.js';

export const about = () => `
<article class="single" data-stagger>
  <h1 class="bf">Кто я</h1>
  <p class="sub bf">${me.role}, Москва</p>
  <p class="bf">Самоучка. С 2022 года на фрилансе: сайты, интерфейсы, дизайн-системы, low-code и no-code. Люблю, когда макет быстрее становится реальностью: проектирую в Figma на переменных, анимирую в Rive, сам верстаю на HTML, CSS, JS и React, собираю сайты во Framer, Webflow, Tilda и Bubble, а с Claude Code довожу продукт до рабочего состояния.</p>
  <p class="bf">При этом я человек системный. Сначала основательно разбираюсь в задаче: выстраиваю процессы и логику, и только потом начинаю работу. Люблю систематизировать, автоматизировать задачи и распределять их. Ещё одна сильная сторона — разбор: смотрю на решение с разных сторон и предлагаю, как сделать лучше.</p>
  <div class="bf">${rows([
    ['Клиенты', '<a class="ln" href="https://hardcore.studio" target="_blank" rel="noopener">Hardcore Studio</a>, <a class="ln" href="https://markiprint.ru" target="_blank" rel="noopener">Marki</a>, <a class="ln" href="https://eeelmnt.com" target="_blank" rel="noopener">Element</a>'],
    ['География', 'Россия, Таиланд, ЮАР'],
    ['Награды', 'Серебро «АртМастерс 2022», веб-дизайн'],
    ['Грант', '150 000 ₽'],
    ['Резюме', '<a class="ln" href="/cv/">Открыть</a>'],
  ])}</div>
</article>`;

export const contacts = () => `
<article class="single" data-stagger>
  <h1 class="bf">Контакты</h1>
  <p class="sub bf">Отвечаю в течение дня</p>
  <div class="links bf">
    ${socials.map((s) => `<a href="${s.href}" target="_blank" rel="noopener"><span>${s.title}</span><span class="r" data-tip="${s.title === 'Telegram' ? 'Написать в Telegram' : `Перейти в ${s.title}`}">${s.href.replace(/^https:\/\//, '')} ${icon('arrow-up-right', 'ic arr')}</span></a>`).join('')}
    <button data-copy="${me.email}"><span>Почта</span><span class="r swap" data-tip="Скопировать почту"><span class="a">${me.email} ${icon('copy', 'ic arr')}</span><span class="b">Скопировано ${icon('check')}</span></span></button>
  </div>
  <div class="btns bf">${writeTg()}${copyMail()}</div>
</article>`;

// Резюме на сайте: превью документа, скачать PDF, открыть отдельной страницей (её удобно пересылать)
export const cv = () => `
<article class="single cv-page" data-stagger>
  <h1 class="bf">Резюме</h1>
  <p class="sub bf">Продуктовый дизайнер: опыт, проекты, навыки и контакты на одной странице.</p>
  <div class="btns bf">
    <a class="btn sm" href="assets/cv.pdf" download="CV_Мещеряков_Кирилл.pdf">${icon('file-text')} Скачать PDF</a>
    <a class="btn ghost sm" href="resume.html" target="_blank" rel="noopener">Открыть ${icon('arrow-up-right')}</a>
  </div>
  <div class="embed doc bf"><iframe src="resume.html" title="Резюме Кирилла Мещерякова" loading="lazy"></iframe></div>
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
