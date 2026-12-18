// toast.js — короткое подтверждение внизу экрана
import { $ } from '../core/env.js';
import { icon } from '../icons.js';
let t;
// ic — значок слева (по умолчанию галочка; звёзды-пасхалки ставят 'star')
export function say(text, ic = 'check') {
  const el = $('.toast');
  if (!el) return;
  $('svg', el).outerHTML = icon(ic, ic === 'star' ? 'ic fill' : 'ic');
  el.classList.toggle('star', ic === 'star');
  $('span', el).textContent = text;
  el.classList.add('on');
  clearTimeout(t);
  t = setTimeout(() => el.classList.remove('on'), 1800);
}
