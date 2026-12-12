// clock.js — московское время, цифра падает сверху, когда меняется
import { $$, reduce } from '../core/env.js';
const fmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit' });
export function initClock() {
  const tick = () => {
    const s = fmt.format(new Date());
    $$('.clock').forEach((el) => {
      const prev = el.dataset.v || '';
      if (prev.length !== s.length) el.innerHTML = [...s].map((c) => `<span>${c}</span>`).join('');
      else [...s].forEach((c, i) => {
        if (c === prev[i]) return;
        const sp = el.children[i]; sp.textContent = c;
        if (!reduce) { sp.classList.remove('tick'); void sp.offsetWidth; sp.classList.add('tick'); }
      });
      el.dataset.v = s;
    });
  };
  tick();
  setInterval(tick, 1000);
}
