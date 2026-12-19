// stars.js — звёзды-пасхалки: секреты по сайту (сколько — STARS.length). Найденные хранятся в localStorage 'stars' (в этом браузере),
// счётчик «★ n/10» стоит в подвале (parts.js → footer), по клику — поповер со списком: найденные с названием,
// остальные с подсказкой. Каждая находка — тост с посланием и звук 'star'.
// Тексты (название, подсказка, послание) — в i18n: stars.list.<id>.name/hint/msg; их пишет Кирилл.
// Новая звезда: id в STARS, строки в i18n/ru.json и en.json, условие — в initStars() ниже (или award(id) из другого модуля).
import { $, $$, fine, reduce } from '../core/env.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { say } from './toast.js';
import { play } from './sound.js';
import { openAward } from './award.js';

export const STARS = ['name', 'tab', 'night', 'offline', 'lost', 'photo', 'theme', 'console', 'shake', 'end', 'weather'];
const KEY = 'stars';
const load = () => { try { return new Set((JSON.parse(localStorage.getItem(KEY)) || []).filter((id) => STARS.includes(id))); } catch { return new Set(); } };
let found = load();

// поповер: строки по порядку STARS, найденные — залитой звездой и названием, остальные — контуром и подсказкой
// когда собраны все — вместо счёта в шапке кнопка «Награда», она снова открывает экран награды
const list = () => `<div class="stars-head"><b>${t('stars.title')}</b>${found.size === STARS.length ? `<button class="go" data-award>${t('award.open')} ${icon('arrow-up-right')}</button>` : `<span>${t('stars.count', { n: found.size, all: STARS.length })}</span>`}</div>
<ul>${STARS.map((id) => found.has(id)
    ? `<li class="got">${icon('star', 'ic fill')}<span>${t(`stars.list.${id}.name`)}</span></li>`
    : `<li>${icon('star')}<span>${t(`stars.list.${id}.hint`)}</span></li>`).join('')}</ul>`;

const paint = (pulse) => $$('[data-stars]').forEach((b) => {
  $('[data-stars-n]', b).textContent = found.size;
  $('[data-stars-all]', b).textContent = STARS.length;
  b.classList.toggle('all', found.size === STARS.length);
  if (pulse && !reduce) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
  const pop = b.parentElement.querySelector('.stars');
  if (pop) pop.innerHTML = list();
});

// нашёл звезду: один раз на браузер; вернёт true, если она новая
export function award(id) {
  if (!STARS.includes(id) || found.has(id)) return false;
  found.add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch { /* приватный режим: звезда живёт до перезагрузки */ }
  say(t('stars.toast', { msg: t(`stars.list.${id}.msg`), n: found.size, all: STARS.length }), 'star');
  play('star');
  paint(true);
  // последняя звезда — после тоста открывается экран награды
  if (found.size === STARS.length) setTimeout(() => openAward(found.size), 1400);
  return true;
}

/* ---------- поповер в подвале ---------- */
const close = () => $$('.stars.on').forEach((p) => { p.classList.remove('on'); p.parentElement.querySelector('[data-stars]')?.setAttribute('aria-expanded', 'false'); });
function toggle(btn) {
  let pop = btn.parentElement.querySelector('.stars');
  if (!pop) { btn.insertAdjacentHTML('afterend', `<div class="stars pop" role="dialog" aria-label="${t('stars.title')}"></div>`); pop = btn.nextElementSibling; }
  const open = !pop.classList.contains('on');
  close();
  if (!open) return;
  pop.innerHTML = list();
  void pop.offsetWidth; // чтобы появление из блюра сыграло и на только что вставленном поповере
  pop.classList.add('on');
  btn.setAttribute('aria-expanded', 'true');
}

/* ---------- сами пасхалки ---------- */
export function initStars() {
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-award]')) { close(); return openAward(found.size); }
    const b = e.target.closest('[data-stars]');
    if (b) return toggle(b);
    if (!e.target.closest('.stars')) close();
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && close());
  addEventListener('route', close);
  // другая вкладка нашла звезду — счётчик здесь тоже обновится
  addEventListener('storage', (e) => { if (e.key === KEY) { found = load(); paint(); } });
  // подвал рисуется заново на каждой странице — подставляем в него текущее число
  new MutationObserver(() => paint()).observe($('#view'), { childList: true });
  paint();

  // имя: выделить своё имя в заголовке главной или «Кто я»
  document.addEventListener('selectionchange', () => {
    const s = getSelection();
    const n = s?.anchorNode;
    if (n && s.toString().trim().length > 2 && (n.nodeType === 1 ? n : n.parentElement)?.closest('.me-head h1')) award('name');
  });

  // вкладка: ушёл — заголовок зовёт назад, вернулся — звезда
  let away = null;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { away = document.title; document.title = t('stars.tabTitle'); }
    else if (away !== null) { if (document.title === t('stars.tabTitle')) document.title = away; away = null; award('tab'); }
  });

  // ночь: зашёл с полуночи до пяти утра по своему времени
  if (new Date().getHours() < 5) setTimeout(() => award('night'), 1500);

  // офлайн: пропал интернет
  addEventListener('offline', () => award('offline'));

  // фото: открыть своё фото три раза за визит
  let looks = 0;
  document.addEventListener('click', (e) => { if (e.target.closest('.portrait img') && ++looks >= 3) award('photo'); });

  // тема: четыре переключения за три секунды
  let flips = [];
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.theme-btn')) return;
    const now = Date.now(); flips = [...flips.filter((x) => now - x < 3000), now];
    if (flips.length >= 4) award('theme');
  });

  // консоль: послание для тех, кто открыл инструменты разработчика, и функция star()
  window.star = () => (award('console') ? '★' : t('stars.consoleAgain'));
  console.log(`%c★ ${t('stars.console')}`, 'font:500 13px/1.5 system-ui;color:#1f8fff');

  // тряска: курсор быстро мечется влево-вправо — страница вздрагивает (та же встряска, что у повторного клика в дереве)
  if (fine) {
    let dir = 0, x0 = 0, turns = [];
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const dx = e.clientX - x0;
      if (Math.abs(dx) < 30) return;
      const d = Math.sign(dx); x0 = e.clientX;
      if (d === dir) return;
      dir = d;
      const now = performance.now(); turns = [...turns.filter((x) => now - x < 900), now];
      if (turns.length < 7) return;
      turns = [];
      const v = $('#view'); v.classList.remove('shake'); void v.offsetWidth; v.classList.add('shake');
      award('shake');
    }, { passive: true });
  }

  // конец кейса: низ текста кейса показался на экране
  let tick = false;
  addEventListener('scroll', () => {
    if (tick) return; tick = true;
    requestAnimationFrame(() => { tick = false; const b = $('.case-body'); if (b && b.getBoundingClientRect().bottom < innerHeight) award('end'); });
  }, { passive: true });
}
