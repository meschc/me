// toast.js — короткое подтверждение внизу экрана
import { $ } from '../core/env.js';
let t;
export function say(text) {
  const el = $('.toast');
  if (!el) return;
  $('span', el).textContent = text;
  el.classList.add('on');
  clearTimeout(t);
  t = setTimeout(() => el.classList.remove('on'), 1800);
}
