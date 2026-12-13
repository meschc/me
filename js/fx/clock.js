// clock.js — московское время: меняются только изменившиеся цифры, с blur-fade
import { $$, reduce } from '../core/env.js';

const fmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', second: '2-digit' });

// меняем только те цифры, что изменились, и роняем их сверху
export function digits(el, s) {
  const prev = el.dataset.v || '';
  if (prev.length !== s.length) el.innerHTML = [...s].map((c) => `<span>${c}</span>`).join('');
  else [...s].forEach((c, i) => {
    if (c === prev[i]) return;
    const sp = el.children[i]; sp.textContent = c;
    if (!reduce) { sp.classList.remove('tick'); void sp.offsetWidth; sp.classList.add('tick'); }
  });
  el.dataset.v = s;
}

function tick() {
  const now = fmt.format(new Date());
  $$('.clock').forEach((el) => digits(el, el.dataset.short != null ? now.slice(0, 5) : now));
}

export function initClock() {
  tick();
  setInterval(tick, 1000);
}
