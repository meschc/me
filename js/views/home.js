// home.js — главная: фото и имя, пара абзацев, ссылки строкой, работы списком или полным видом
import { icon } from '../icons.js';
import { me, shown, thumb, kinds, cv, isFresh } from '../data.js';
import { rows, mdOpts, go } from './parts.js';
import { clip } from '../ui/clip.js';
import { t, text, lang } from '../i18n.js';
import { statsBlock } from '../fx/heat.js';
import { seg } from '../ui/seg.js';
import { forPhone } from '../ui/pic.js';

export const title = () => t('ui.homeTitle');

const shots = (w) => w.shots || (w.img ? [w.img] : []);

// значок работы — один на список и карточки
const tile = (w) => `<span class="wl-tile${w.logoTile ? ' full' : ''}">${w.logo ? `<img src="${w.logo}" alt="">` : icon(w.icon)}</span>`;

// cut — работа за пределом limit на главной: в «Всех» скрыта до «Показать ещё»
const hid = (w, cut) => (w.archive || cut ? ' hidden' : '') + (cut ? ' data-cut' : '');
export const listRow = (w, cut = false) => `
  <a class="wl-row bf" href="/${w.id}/" data-id="${w.id}" data-kind="${w.kind}"${hid(w, cut)}>
    ${tile(w)}
    <span class="wl-text"><b>${w.title}</b><span>${w.lead}</span></span>
    <span class="wl-go">${w.soon ? `<em>${t('ui.soon')}</em>` : icon('arrow-right', 'ic arr')}</span>
    <span class="wl-fan${w.posters ? ' tall' : ''}" aria-hidden="true">${(w.posters ? w.posters.map((p) => `img/posters/${p.k}.webp`) : w.gallery ? w.gallery.map((g) => g.src) : shots(w).map(thumb)).slice(0, 3).map((s, i) => `<img src="${s}" alt="" loading="lazy" style="--i:${i}">`).join('') || '<i class="wl-soon"></i>'}</span>
  </a>`;

// полный вид: на главной и в «Других проектах» — кадр во всю колонку, под ним значок, название и описание;
// на странице всех работ (wide) — блоки в две колонки: слева значок, название, описание, справа крупный кадр
export const fullCard = (w, cut = false, lvl = 3) => `
  <article class="work bf" data-id="${w.id}" data-kind="${w.kind}"${hid(w, cut)}>
    <a class="work-link" href="/${w.id}/" aria-label="${w.title}">
      ${w.video ? `<div class="media">${clip(w.video, w.img, `${w.title}: ${w.lead}`)}<span class="glare"></span></div>`
        : w.img ? `<div class="media" data-cycle>${shots(w).map((s, i) => `<img src="${s}"${forPhone(s)} alt="${i ? '' : `${w.title}: ${w.lead}`}" loading="lazy"${i ? '' : ' class="on"'}>`).join('')}<span class="glare"></span>${shots(w).length > 1 ? `<span class="dots">${shots(w).map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</span>` : ''}</div>`
        : `<div class="media dark"><canvas data-ascii></canvas><span class="soon">${t('ui.soonMedia', { title: w.title })}</span></div>`}
    </a>
    <div class="work-info">${tile(w)}<h3 aria-level="${lvl}"><a href="/${w.id}/">${w.title}</a><span>${w.lead}</span></h3></div>
  </article>`;

// афиша свежего кейса: ролик шире колонки, текст прямо на нём
const poster = (w, lvl = 3) => `
  <article class="work poster bf" data-id="${w.id}" data-kind="${w.kind}">
    <a class="work-link" href="/${w.id}/">
      <div class="media">${clip(w.video, w.img, `${w.title}: ${w.lead}`)}<span class="glare"></span>
        <div class="poster-t"><small>${t('ui.fresh')}</small><h3 aria-level="${lvl}">${w.title}</h3><p>${w.poster}</p></div>
        <span class="poster-go">${t('ui.watch')} ${icon('arrow-right', 'ic arr')}</span>
      </div>
    </a>
  </article>`;

// блок работ — один компонент для главной, страницы всех работ и «Других проектов» в кейсе:
// заголовок, вид списком или карточками, фильтр по типу. Архив — только своей вкладкой, в «Всех» его нет.
// feature — главные работы: в виде списком стоят над строками крупно, с кадрами (Кирилл 22.12).
// Пока есть свежий кейс, крупный на странице только он, первым и афишей, а feature идут строками (Кирилл 23.12).
// limit — на главной в «Всех» первые limit работ, остальные по «Показать ещё» (Кирилл 20.12: 7); во вкладках по типу — все.
const kindsOf = (list) => kinds.filter((k) => k.id === 'all' || list.some((w) => w.kind === k.id))
  .map((k) => ({ id: k.id, title: k.title, n: k.id === 'all' ? list.filter((w) => !w.archive).length : list.filter((w) => w.kind === k.id).length }));
export const worksSection = ({ title, sub = '', h = 'h2', exclude = '', wide = false, all = false, limit = 0, feature = [], fresh = wide || feature.length > 0 }) => {
  const list = shown().filter((w) => w.id !== exclude);
  const live = list.filter((w) => !w.archive);
  const cut = (w) => limit > 0 && !w.archive && live.indexOf(w) >= limit;
  const feat = (w) => feature.includes(w.id);
  // свежий кейс — один на страницу: на главной (feature), на странице всех работ (wide) и на 404 (fresh)
  const hot = fresh && live.find((w) => isFresh(w) && w.video);
  const order = hot ? [hot, ...list.filter((w) => w !== hot)] : list;
  const feats = hot ? [] : list.filter(feat);
  const lvl = h === 'h1' ? 2 : 3; // уровень заголовков карточек — сразу под заголовком блока
  return `
<section class="works${wide ? ' wide' : ''}" data-stagger>
  <div class="sh bf">
    <div class="sh-t"><${h}>${all ? go('/works/', title) : title}</${h}>${sub ? `<p class="sub">${sub}</p>` : ''}</div>
    <div class="view-tg" role="group" aria-label="${t('ui.view')}">
      <button class="icon-btn" data-view="list" aria-label="${t('ui.list')}" data-tip="${t('ui.list')}">${icon('view-list')}</button>
      <button class="icon-btn" data-view="full" aria-label="${t('ui.full')}" data-tip="${t('ui.cards')}">${icon('view-full')}</button>
    </div>
  </div>
  ${seg(kindsOf(list), { label: t('ui.kindsLabel'), cls: 'kinds' })}
  <div class="views" data-view="${wide ? 'full' : 'list'}">
    ${feats.length ? `<div class="work-feat">${feats.map((w) => fullCard(w, false, lvl)).join('')}</div>` : ''}
    <div class="work-rows">${order.filter((w) => !feats.includes(w)).map((w) => (w === hot ? poster(w, lvl) : listRow(w, cut(w)))).join('')}</div>
    <div class="work-list">${order.map((w) => (w === hot ? poster(w, lvl) : fullCard(w, cut(w), lvl))).join('')}</div>
  </div>
  ${limit > 0 && live.length > limit ? `<div class="more bf"><button class="btn sm ghost" data-more-works>${t('ui.showMore')}</button></div>` : ''}
</section>`;
};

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
    <span data-zoom="natural" class="portrait"><img src="img/me.webp" alt="${t('me.photo')}" width="170" height="200"></span>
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

${worksSection({ title: t('ui.works'), all: true, limit: 7, feature: ['uklad', 'impositions'] })}
${statsBlock()}

<section class="home-blog">
  <div class="sh bf"><h2>${go('/blog/', t('ui.fromBlog'))}</h2></div>
  <div class="post-list" data-latest></div>
</section>

<section class="dom"><div class="dom-w"><div class="dom-b"><a class="dom-go" href="/homepage/" aria-label="${t('ui.enter')}: ${t('ui.room')}"><span>${t('ui.enter')} ${icon('arrow-right')}</span></a></div></div></section>
`;
