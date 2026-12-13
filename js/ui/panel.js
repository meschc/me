// panel.js — правая колонка тихая: часы и ссылки статичны, ниже место для временных блоков
import { $, $$, h, reduce } from '../core/env.js';

export function createPanel(root) {
  const body = $('.panel-body', root);

  const swap = (html) => {
    $$('.panel-view', body).forEach((v) => { v.classList.add('out'); setTimeout(() => v.remove(), reduce ? 0 : 240); });
    if (!html) return null;
    const next = h(`<div class="panel-view">${html}</div>`);
    body.append(next);
    return next;
  };

  return { clear: () => swap('') };
}
