// clock.js — московское время (цифры падают сверху) и сколько ты сегодня на сайте, как в старой версии
import { $$, reduce } from '../core/env.js';

const fmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const day = () => new Date().toDateString();
const pad = (n) => String(n).padStart(2, '0');
let spent = localStorage.getItem('visit-day') === day() ? Number(localStorage.getItem('visit-sec')) || 0 : 0;

const dur = (t) => {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : m ? `${m}:${pad(s)}` : `${s} с`;
};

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

function tick(count = true) {
  const now = fmt.format(new Date());
  $$('.clock').forEach((el) => digits(el, el.dataset.short != null ? now.slice(0, 5) : now));
  if (count && !document.hidden) spent++;
  $$('.site-timer').forEach((el) => digits(el, dur(spent)));
  if (spent % 10 === 0) { localStorage.setItem('visit-sec', spent); localStorage.setItem('visit-day', day()); }
}

export function initClock() {
  tick(false);
  setInterval(tick, 1000);
}
