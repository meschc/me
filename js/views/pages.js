// pages.js — «Кто я» и «Контакты»
import { icon } from '../icons.js';
import { me, socials } from '../data.js';
import { rows, copyMail, writeTg } from './parts.js';

export const about = () => `
<article class="single" data-stagger>
  <h1 class="bf">Кто я</h1>
  <p class="sub bf">${me.role}, Москва</p>
  <p class="bf">Самоучка. С 2022 года на фрилансе: сайты, интерфейсы, дизайн-системы и low-code. Люблю, когда макет и код — одна работа, а не две. Сильная сторона — разбор: смотрю на решение с разных сторон и предлагаю, как сделать лучше.</p>
  <div class="bf">${rows([
    ['Студии', '<a class="ln" href="https://hardcore.studio" target="_blank" rel="noopener">Hardcore Studio</a>, <a class="ln" href="https://markiprint.ru" target="_blank" rel="noopener">Marki</a>, <a class="ln" href="https://eeelmnt.com" target="_blank" rel="noopener">Element</a>'],
    ['Клиенты', 'Россия, Таиланд, ЮАР'],
    ['Награды', 'Серебро «АртМастерс 2022», веб-дизайн'],
    ['Грант', '150 000 ₽'],
    ['Резюме', '<a class="ln" href="cv.html" target="_blank" rel="noopener">kirmesch.ru/cv</a>'],
  ])}</div>
  <div class="tags bf">${['Figma', 'Переменные', 'Rive', 'HTML / CSS / JS', 'React', 'Framer', 'Webflow', 'Tilda', 'Bubble', 'Claude Code'].map((t) => `<span class="tag">${t}</span>`).join('')}</div>
</article>`;

export const contacts = () => `
<article class="single" data-stagger>
  <h1 class="bf">Контакты</h1>
  <p class="sub bf">Отвечаю в течение дня</p>
  <div class="links bf">
    ${socials.map((s) => `<a href="${s.href}" target="_blank" rel="noopener"><span>${s.title}</span><span class="r">${s.href.replace(/^https:\/\//, '')} ${icon('arrow-up-right', 'ic arr')}</span></a>`).join('')}
    <button data-copy="${me.email}"><span>Почта</span><span class="r swap"><span class="a">${me.email} ${icon('copy', 'ic arr')}</span><span class="b">Скопировано ${icon('check')}</span></span></button>
  </div>
  <div class="btns bf">${writeTg()}${copyMail()}</div>
</article>`;
