// mnav.js — мобильное меню: снизу две плавающие пилюли, по кнопке — матовый экран с крупными пунктами
import { $, $$, h } from '../core/env.js';
import { icon } from '../icons.js';
import { works, me } from '../data.js';
import { current, url } from '../router.js';
import { t } from '../i18n.js';

export function createMobileNav() {
  const main = [
    ['', 'house', t('nav.home')],
    ['about', 'user', t('nav.me')],
    ['contacts', 'at-sign', t('nav.contacts')],
  ];
  const root = h(`<div class="m-nav">
  <div class="m-sheet" aria-hidden="true">
    <nav class="m-main">
      ${main.map(([r, i, label]) => `<a href="${url(r)}" data-r="${r}">${icon(i)}<span>${label}</span></a>`).join('')}
      <a href="/cv/">${icon('file-text')}<span>${t('nav.cv')}</span></a>
    </nav>
    <p class="m-label">${t('nav.works')}</p>
    <nav class="m-sub">${works.map((w) => `<a href="/${w.id}/" data-r="${w.id}">${w.title}${w.soon ? ` <em>${t('ui.soon')}</em>` : ''}</a>`).join('')}</nav>
  </div>
  <div class="m-bar">
    <a class="btn" href="${me.telegram}" target="_blank" rel="noopener">${icon('send')} ${t('ui.write')}</a>
    <div class="m-pill">
      <button class="icon-btn lang-btn" data-lang aria-label="${t('ui.langTip')}" data-tip="${t('ui.langTip')}" data-tip-up><span>${t('ui.langOther')}</span></button>
      <button class="icon-btn theme-btn" aria-label="${t('ui.themeSwitch')}" data-tip="${t('ui.themeSwitch')}" data-tip-up><span class="swap"><span class="a">${icon('moon')}</span><span class="b">${icon('sun')}</span></span></button>
      <button class="icon-btn" data-copy="${me.email}" aria-label="${t('ui.copyMail')}" data-tip="${t('ui.copyMail')}" data-tip-up>${icon('mail')}</button>
      <button class="icon-btn m-toggle" aria-label="${t('ui.menu')}" data-tip="${t('ui.menu')}" data-tip-up aria-expanded="false"><span class="swap"><span class="a">${icon('menu')}</span><span class="b">${icon('x')}</span></span></button>
    </div>
  </div>
</div>`);
  document.body.append(root);
  const sheet = $('.m-sheet', root), btn = $('.m-toggle', root);
  const set = (open) => {
    document.body.classList.toggle('m-open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    btn.setAttribute('aria-expanded', String(open));
    btn.classList.toggle('on', open);
  };
  btn.addEventListener('click', () => set(!document.body.classList.contains('m-open')));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  const mark = () => $$('[data-r]', sheet).forEach((a) => a.classList.toggle('on', a.dataset.r === current()));
  addEventListener('route', mark); mark();
  return { close: () => set(false) };
}
