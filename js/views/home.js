// home.js — главная: фото и имя, пара абзацев, ссылки строкой, работы списком или полным видом
import { icon } from '../icons.js';
import { me, works } from '../data.js';
import { rows, experience, ico } from './parts.js';

export const title = 'Кирилл Мещеряков — дизайнер и разработчик';

const shots = (w) => w.shots || (w.img ? [w.img] : []);

export const listRow = (w) => `
  <a class="wl-row" href="/${w.id}/" data-id="${w.id}">
    <span class="wl-tile${w.logoTile ? ' full' : ''}">${w.logo ? `<img src="${w.logo}" alt="">` : icon(w.icon)}</span>
    <span class="wl-text"><b>${w.title}</b><span>${w.lead}</span></span>
    <span class="wl-go">${w.soon ? '<em>скоро</em>' : icon('arrow-up-right', 'ic arr')}</span>
    <span class="wl-fan" aria-hidden="true">${(w.gallery ? w.gallery.map((g) => g.src) : shots(w)).slice(0, 3).map((s, i) => `<img src="${s}" alt="" loading="lazy" style="--i:${i}">`).join('') || '<i class="wl-soon"></i>'}</span>
  </a>`;

const fullCard = (w) => `
  <article class="work" data-id="${w.id}">
    <a class="work-link" href="/${w.id}/" aria-label="${w.title}">
      ${w.img ? `<div class="media" data-cycle>${shots(w).map((s, i) => `<img src="${s}" alt="${i ? '' : `${w.title}: ${w.lead}`}" loading="lazy"${i ? '' : ' class="on"'}>`).join('')}<span class="glare"></span>${shots(w).length > 1 ? `<span class="dots">${shots(w).map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}</div>`
        : `<div class="media dark"><canvas data-ascii></canvas><span class="soon">${w.title} · скоро</span></div>`}
    </a>
    <h3><a href="/${w.id}/">${w.title}</a><span>${w.lead}</span></h3>
    ${rows(w.rows)}
  </article>`;

// личная ссылка: kirmesch.ru/?hi=Александр → приветствие по имени (можно &co=Ozon)
const esc = (t) => t.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
function hello() {
  const q = new URLSearchParams(location.search);
  const name = (q.get('hi') || '').trim().slice(0, 40), co = (q.get('co') || '').trim().slice(0, 40);
  if (!name) return '';
  return `<p class="hello bf">Добрый день, ${esc(name)}! Здесь мои работы${co ? ` и то, чем я могу быть полезен ${esc(co)}` : ''}. Если удобнее голосом, напишите в Телеграм, созвонимся.</p>`;
}

export const html = () => `
<section class="intro" data-stagger>
  ${hello()}
  <div class="me-head bf" data-portrait-area>
    <span class="portrait"><img src="img/me.webp" alt="Фото Кирилла" width="170" height="200"></span>
    <div>
      <h1>${me.name}
        <span class="say"><button class="say-btn" data-say="${document.documentElement.lang === 'en' ? 'en' : 'ru'}" aria-label="Как звучит имя" data-tip="Как звучит имя" title="${me.say.hint}">${icon('volume-2')}</button></span>
      </h1>
      <p class="sub">${me.role}</p>
    </div>
  </div>
  <p class="bf">Проектирую интерфейсы и сам воплощаю их в коде, до рабочего продукта. ${experience()} делаю сайты и продукты для клиентов из России, Таиланда и ЮАР.</p>
  <p class="bf">Сейчас строю <a class="ln" href="/uklad/" data-peek="img/uk-plan.webp" data-note="Уклад · система управления складом">${ico('img/logo-uklad.svg')}Уклад</a>: систему управления складом, где план стеллажей, задания, экран ТСД и кабинет продавца собраны в один продукт. В свободное время делаю <a class="ln" href="/mind/" data-peek="img/mind.webp" data-note="Мысль · 124 живые схемы">${ico(icon('waypoints', 'ico ic'))}генеративные схемы</a> и <a class="ln" href="/marvel/" data-peek="img/marvel.webp" data-note="Карта Marvel · 370 персонажей">${ico(icon('map', 'ico ic'))}карты данных</a>.</p>
  <p class="bf"><span class="status"><i></i>Ищу работу</span> в крупной IT-компании или в интересном продукте, где буду делать решения, которые немного улучшают жизнь пользователей.</p>
  <p class="inline bf">
    <a href="${me.telegram}" target="_blank" rel="noopener">Telegram</a> ·
    <a href="/cv/">Резюме</a> ·
    <button class="mail" data-copy="${me.email}" data-tip="Скопировать почту"><span class="swap"><span class="a">${me.email} ${icon('copy')}</span><span class="b">Скопировано ${icon('check')}</span></span></button>
  </p>
</section>

<section class="works">
  <div class="sh bf">
    <h2>Работы</h2>
    <div class="view-tg" role="group" aria-label="Вид">
      <button class="icon-btn" data-view="list" aria-label="Списком" data-tip="Списком">${icon('view-list')}</button>
      <button class="icon-btn" data-view="full" aria-label="Полный вид" data-tip="Карточками">${icon('view-full')}</button>
    </div>
  </div>
  <div class="views" data-view="list">
    <div class="work-rows">${works.map(listRow).join('')}</div>
    <div class="work-list">${works.map(fullCard).join('')}</div>
  </div>
</section>

<section class="home-blog">
  <div class="sh"><h2>Из блога</h2><a class="more" href="/blog/">Все посты ${icon('arrow-right')}</a></div>
  <div class="post-list" data-latest></div>
</section>`;
