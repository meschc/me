// zoom.js — клик по [data-zoom]: картинка вылетает со своего места на пружине и возвращается.
// Если кадр из ленты поста, в увеличении можно листать соседние: стрелки по краям, ← → на клавиатуре.
import { Spring } from '../core/spring.js';
import { tok, ms } from '../core/env.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { play } from './sound.js';
import { modal } from '../core/modal.js';

// картинку, которая увеличивается по клику, можно выбрать Tab и открыть Enter или пробелом
export function zoomKeys(root) {
  root.querySelectorAll('[data-zoom]').forEach((box) => {
    const img = box.querySelector('img');
    if (!img || box.closest('a, button') || box.querySelector('a, button')) return;
    box.tabIndex = 0;
    box.setAttribute('role', 'button');
    box.setAttribute('aria-label', [t('ui.zoom'), img.alt].filter(Boolean).join(': '));
  });
}
export function initZoom() {
  document.addEventListener('keydown', (e) => {
    if ((e.key !== 'Enter' && e.key !== ' ') || !e.target.matches?.('[data-zoom][role="button"]')) return;
    e.preventDefault();
    e.target.click();
  });
  document.addEventListener('click', (e) => {
    const box = e.target.closest('[data-zoom]');
    if (!box) return;
    let img = box.querySelector('img');
    if (!img) return;
    e.preventDefault();
    const group = [...(box.closest('.post-media, .slides, .duo')?.querySelectorAll('[data-zoom] img') || [img])];
    let at = group.indexOf(img);
    const ov = document.createElement('div'); ov.className = 'zoom';
    const cl = img.cloneNode(); cl.removeAttribute('style'); cl.removeAttribute('loading'); cl.removeAttribute('srcset'); // крупно — всегда полный кадр
    ov.append(cl);
    // постеры: острые углы и подпись только в увеличении (как описание у виджетов)
    if (box.classList.contains('paper')) ov.classList.add('sharp');
    const cap = box.closest('figure')?.querySelector('[data-zoom-cap]');
    if (cap) ov.insertAdjacentHTML('beforeend', `<div class="zoom-cap pop">${cap.innerHTML}</div>`);
    document.body.append(ov);
    let r, tx, ty, s0;
    const fit = () => {
      r = img.getBoundingClientRect();
      const ratio = img.naturalWidth / img.naturalHeight || r.width / r.height;
      // маленький исходник (data-zoom="natural", фото на главной) не растягиваем больше его настоящего размера
      let tw = Math.min(innerWidth * 0.92, 1400, box.dataset.zoom === 'natural' ? img.naturalWidth || Infinity : Infinity), th = tw / ratio;
      if (th > innerHeight * 0.88) { th = innerHeight * 0.88; tw = th * ratio; }
      tx = (innerWidth - tw) / 2; ty = (innerHeight - th) / 2; s0 = r.width / tw;
      cl.style.width = tw + 'px'; cl.style.height = th + 'px';
    };
    fit();
    const sp = new Spring(0, { k: 210, c: 26, onUpdate: (p) => {
      cl.style.transform = `translate(${r.left + (tx - r.left) * p}px,${r.top + (ty - r.top) * p}px) scale(${s0 + (1 - s0) * p})`;
    } });
    sp.set(0); img.style.visibility = 'hidden';
    play('open');
    let closed = false; // закрыли раньше первого кадра — не раскрывать заново
    requestAnimationFrame(() => { if (closed) return; ov.classList.add('on'); sp.to(1); });
    const step = (d) => {
      img.style.visibility = '';
      at = (at + d + group.length) % group.length; img = group[at];
      img.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      cl.src = img.src; img.style.visibility = 'hidden';
      fit(); sp.set(1);
      cl.animate([{ opacity: 0.4, filter: `${getComputedStyle(cl).filter.replace('none', '')} blur(${tok('--blur-m')})`.trim() }, { opacity: 1, filter: getComputedStyle(cl).filter }], { duration: ms('--t-fast'), easing: tok('--ease') });
    };
    if (group.length > 1) {
      ov.insertAdjacentHTML('beforeend', `<button class="icon-btn raised lg zoom-b prev" data-d="-1" aria-label="${t('ui.prev')}">${icon('arrow-left')}</button><button class="icon-btn raised lg zoom-b next" data-d="1" aria-label="${t('ui.next')}">${icon('arrow-right')}</button>`);
    }
    const back = modal(ov, img.alt || t('ui.zoom'));
    const key = (k) => { if (k.key === 'Escape') close(); else if (group.length > 1 && (k.key === 'ArrowRight' || k.key === 'ArrowLeft')) { play('step'); step(k.key === 'ArrowRight' ? 1 : -1); } };
    const close = () => {
      closed = true; play('close'); back(); ov.classList.remove('on'); fit(); sp.to(0); removeEventListener('keydown', key);
      const wait = setInterval(() => { if (sp.x < 0.01) { clearInterval(wait); img.style.visibility = ''; ov.remove(); } }, 30);
    };
    ov.addEventListener('click', (ev) => { const b = ev.target.closest('.zoom-b'); if (b) step(+b.dataset.d); else close(); });
    addEventListener('keydown', key);
  });
}
