// home.js — главная: кто я, ссылки строкой, работы с фильтром
import { icon } from '../icons.js';
import { me, works, kinds } from '../data.js';
import { rows, media } from './parts.js';

export const title = 'Кирилл Мещеряков — дизайнер и разработчик';

export const html = () => `
<section class="intro" data-stagger>
  <h1 class="bf">${me.name}</h1>
  <p class="sub bf">${me.role}</p>
  <p class="bf">Проектирую интерфейсы и сам довожу их до кода. Четыре года делаю сайты и продукты для клиентов из России, Таиланда и ЮАР.</p>
  <p class="bf">Сейчас строю <a class="ln" href="#/uklad" data-peek="img/uk-plan.webp" data-note="Уклад · система управления складом">Уклад</a>: систему управления складом, где план стеллажей, задания, экран ТСД и кабинет продавца собраны в один продукт. В свободное время делаю <a class="ln" href="#/mind" data-peek="img/mind.webp" data-note="Мысль · 124 живые схемы">генеративные схемы</a> и <a class="ln" href="#/marvel" data-peek="img/marvel.webp" data-note="Карта Marvel · 370 персонажей">карты данных</a>.</p>
  <p class="bf">Москва, сейчас <span class="clock">--:--</span> <span class="status"><i></i>открыт к работе</span></p>
  <p class="inline bf">
    <a href="${me.telegram}" target="_blank" rel="noopener">Telegram</a> ·
    <a href="https://themeschc.t.me" target="_blank" rel="noopener">Канал</a> ·
    <a href="../cv.html">Резюме</a> ·
    <button class="mail" data-copy="${me.email}"><span class="swap"><span class="a">${me.email} ${icon('copy')}</span><span class="b">Скопировано ${icon('check')}</span></span></button>
  </p>
</section>

<section class="works">
  <div class="sh bf"><h2>Работы</h2></div>
  <div class="seg bf" role="tablist"><i></i>${kinds.map((k, i) => `<button role="tab" data-kind="${k.id}"${i ? '' : ' class="on" aria-selected="true"'}>${k.title}</button>`).join('')}</div>
  <div class="work-list">
    ${works.map((w) => `
    <article class="work bf" data-id="${w.id}" data-kind="${w.kind}">
      <a class="work-link" href="#/${w.id}" aria-label="${w.title}">${media(w, true)}</a>
      <h3><a href="#/${w.id}">${w.lead}</a></h3>
      <p>${w.desc}</p>
      ${rows([['Проект', w.title], ...w.rows])}
    </article>`).join('')}
  </div>
</section>`;
