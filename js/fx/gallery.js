// gallery.js — галерея виджета поверх страницы: кадры, текст поста, листание стрелками, свайпом и клавишами
import { workById } from '../data.js';
import { ms } from '../core/env.js';
import { t } from '../i18n.js';
import { icon } from '../icons.js';
import { digits } from './clock.js';
import { play } from './sound.js';
import { modal } from '../core/modal.js';

export function initGallery() {
  document.addEventListener('click', (e) => {
    const card = e.target.closest('[data-w]');
    if (!card) return;
    e.preventDefault();
    play('open');
    open(card.dataset.w);
  });
}

function open(id) {
  const list = workById('widgets').gallery;
  let wi = list.findIndex((g) => g.id === id), fi = 0;
  const ov = document.createElement('div');
  ov.className = 'gal';
  ov.innerHTML = `
    <button class="icon-btn raised lg gal-x" aria-label="${t('ui.close')}">${icon('x')}</button>
    <div class="gal-stage"><img alt=""></div>
    <aside class="gal-side">
      <p class="gal-n"></p><p class="gal-t"></p><p class="gal-post"></p>
      <div class="gal-thumbs"></div>
      <div class="gal-nav">
        <button class="icon-btn raised lg" data-d="-1" aria-label="${t('ui.prev')}">${icon('arrow-left')}</button>
        <span class="gal-count"></span>
        <button class="icon-btn raised lg" data-d="1" aria-label="${t('ui.next')}">${icon('arrow-right')}</button>
      </div>
    </aside>`;
  document.body.append(ov);
  document.body.style.overflow = 'hidden';
  const $ = (s) => ov.querySelector(s);
  const img = $('.gal-stage img');
  const frames = () => { const g = list[wi]; return [g.screen, g.src, ...g.frames]; };

  const show = (fade = true) => {
    const g = list[wi], fr = frames();
    img.alt = g.t;
    $('.gal-n').textContent = `${g.n}/30`;
    $('.gal-t').textContent = g.t;
    $('.gal-post').textContent = g.post;
    digits($('.gal-count'), t('ui.of', { a: fi + 1, b: fr.length }));
    $('.gal-thumbs').innerHTML = fr.map((f, i) => `<button class="${i === fi ? 'on' : ''}" data-i="${i}" aria-label="${t('ui.of', { a: i + 1, b: fr.length })}"><img src="${f}" alt=""></button>`).join('');
    if (!fade) { img.src = fr[fi]; return; }
    img.classList.add('out');
    setTimeout(() => { img.src = fr[fi]; img.onload = () => img.classList.remove('out'); }, ms('--t-fast'));
  };
  // листаем кадры, на краю переходим к соседнему виджету
  const step = (d) => {
    const n = fi + d;
    if (n >= 0 && n < frames().length) fi = n;
    else { wi = (wi + d + list.length) % list.length; fi = d > 0 ? 0 : frames().length - 1; }
    show();
  };
  const close = () => {
    play('close');
    back();
    ov.classList.remove('on');
    document.body.style.overflow = '';
    removeEventListener('keydown', key);
    setTimeout(() => ov.remove(), ms('--t-mid'));
  };
  const key = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { play('step'); step(e.key === 'ArrowRight' ? 1 : -1); }
  };

  ov.addEventListener('click', (e) => {
    const t = e.target;
    if (t === ov || t.closest('.gal-x')) return close();
    const d = t.closest('[data-d]'); if (d) return step(+d.dataset.d);
    const th = t.closest('[data-i]'); if (th) { fi = +th.dataset.i; show(); }
    if (t === img) step(1);
  });
  let x0 = null;
  ov.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  ov.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  });
  addEventListener('keydown', key);
  show(false);
  const back = modal(ov, workById('widgets').title);
  requestAnimationFrame(() => ov.classList.add('on'));
}
