// home.js — главная: фото и имя, пара абзацев, ссылки строкой, работы списком или полным видом
import { icon } from '../icons.js';
import { me, works, thumb, kinds, cv } from '../data.js';
import { rows, mdOpts, footer } from './parts.js';
import { t, text, lang } from '../i18n.js';
import { statsBlock } from '../fx/heat.js';

export const title = () => t('ui.homeTitle');

// на главной сначала текущие работы, старые — отдельным блоком «Архив» ниже
const main = () => works.filter((w) => !w.archive);
const archive = () => works.filter((w) => w.archive);
// подпись «Архив» внутри списка: старые работы идут в конце, после текущих
const sep = (cls) => `<div class="${cls} bf" data-kind="archive">${t('nav.archive')}</div>`;

const shots = (w) => w.shots || (w.img ? [w.img] : []);

export const listRow = (w) => `
  <a class="wl-row bf" href="/${w.id}/" data-id="${w.id}" data-kind="${w.kind}">
    <span class="wl-tile${w.logoTile ? ' full' : ''}">${w.logo ? `<img src="${w.logo}" alt="">` : icon(w.icon)}</span>
    <span class="wl-text"><b>${w.title}</b><span>${w.lead}</span></span>
    <span class="wl-go">${w.soon ? `<em>${t('ui.soon')}</em>` : icon('arrow-up-right', 'ic arr')}</span>
    <span class="wl-fan${w.posters ? ' tall' : ''}" aria-hidden="true">${(w.posters ? w.posters.map((p) => `img/posters/${p.k}.webp`) : w.gallery ? w.gallery.map((g) => g.src) : shots(w).map(thumb)).slice(0, 3).map((s, i) => `<img src="${s}" alt="" loading="lazy" style="--i:${i}">`).join('') || '<i class="wl-soon"></i>'}</span>
  </a>`;

const fullCard = (w) => `
  <article class="work bf" data-id="${w.id}" data-kind="${w.kind}">
    <a class="work-link" href="/${w.id}/" aria-label="${w.title}">
      ${w.img ? `<div class="media" data-cycle>${shots(w).map((s, i) => `<img src="${s}" alt="${i ? '' : `${w.title}: ${w.lead}`}" loading="lazy"${i ? '' : ' class="on"'}>`).join('')}<span class="glare"></span>${shots(w).length > 1 ? `<span class="dots">${shots(w).map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}</div>`
        : `<div class="media dark"><canvas data-ascii></canvas><span class="soon">${t('ui.soonMedia', { title: w.title })}</span></div>`}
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
  return `<p class="hello bf">${t('ui.hello', { name: esc(name), co: co ? t('ui.helloCo', { co: esc(co) }) : '' })}</p>`;
}

export const html = () => `
<section class="intro" data-stagger>
  ${hello()}
  <div class="me-head bf" data-portrait-area>
    <span class="portrait"><img src="img/me.webp" alt="${t('me.photo')}" width="170" height="200"></span>
    <div>
      <h1>${me.name}
        <span class="say"><button class="say-btn" data-say="${document.documentElement.lang === 'en' ? 'en' : 'ru'}" aria-label="${t('ui.say')}" data-tip="${t('ui.say')}&#10;${me.say.hint}">${icon('volume-2')}</button></span>
      </h1>
      <p class="sub">${me.role}</p>
    </div>
  </div>
  ${text('home', mdOpts)}
  <p class="inline bf">
    <a class="ln" href="${me.telegram}" target="_blank" rel="noopener" data-tip="${t('ui.writeTg')}">Telegram</a> ·
    <a class="ln" href="/cv/" data-doc="${cv.preview[lang] || cv.preview.ru}">${t('nav.cv')}</a> ·
    <button class="mail ln" data-copy="${me.email}" data-tip="${t('ui.copyMail')}"><span class="swap"><span class="a">${me.email} ${icon('copy')}</span><span class="b">${t('ui.copied')} ${icon('check')}</span></span></button>
  </p>
</section>

<section class="works" data-stagger>
  <div class="sh bf">
    <h2>${t('ui.works')}</h2>
    <div class="view-tg" role="group" aria-label="${t('ui.view')}">
      <button class="icon-btn" data-view="list" aria-label="${t('ui.list')}" data-tip="${t('ui.list')}">${icon('view-list')}</button>
      <button class="icon-btn" data-view="full" aria-label="${t('ui.full')}" data-tip="${t('ui.cards')}">${icon('view-full')}</button>
    </div>
  </div>
  <div class="seg kinds bf" role="tablist" aria-label="${t('ui.kindsLabel')}">${kinds.filter((k) => k.id === 'all' || works.some((w) => w.kind === k.id)).map((k) => `<button role="tab" data-kind="${k.id}"${k.id === 'all' ? ' class="on" aria-selected="true"' : ' aria-selected="false"'}>${k.title}</button>`).join('')}<i></i></div>
  <div class="views" data-view="list">
    <div class="work-rows">${main().map(listRow).join('')}${sep('wl-sep')}${archive().map(listRow).join('')}</div>
    <div class="work-list">${main().map(fullCard).join('')}${sep('wl-sep big')}${archive().map(fullCard).join('')}</div>
  </div>
</section>
${statsBlock()}

<section class="home-blog">
  <div class="sh bf"><h2>${t('ui.fromBlog')}</h2><a class="more" href="/blog/">${t('ui.allPosts')} ${icon('arrow-right')}</a></div>
  <div class="post-list" data-latest></div>
</section>
${footer()}`;
