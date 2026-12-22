// wlive.js — живые виджеты в сетке: поверх картинки ложится SVG с тем же рисунком, и он движется.
// Все состояния — из макетов Кирилла (img/w/<номер>/several.webp): змейка от точки до полного поля, громкость 12 → 65 → 80 → 120 dB.
// Координаты — кадр 400×400 вокруг виджета (центр картинки img/w/wNN.webp, 320 из 600 px). Стили — .wlive в css/widgets.css
import { $, $$, reduce } from '../core/env.js';

const two = (n) => String(Math.floor(n)).padStart(2, '0');
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => k * k * (3 - 2 * k);

// 04 — помодоро 25 минут: змейка заполняет поле. Минута идёт за секунду, начало — кадр из макета (13:44)
function snake() {
  const X = 46, STEP = 9.85, TOP = 46, BOT = 223, COLS = 30, R = STEP / 2;
  let d = `M${X} ${TOP}`;
  for (let i = 0; i < COLS; i++) {
    const x = X + i * STEP, down = i % 2 === 0;
    d += `L${x} ${down ? BOT - R : TOP + R}`;
    if (i < COLS - 1) d += `A${R} ${R} 0 0 ${down ? 0 : 1} ${x + STEP} ${down ? BOT - R : TOP + R}`;
  }
  return {
    svg: `<rect x="14" y="14" width="372" height="372" rx="70" fill="#000"/><path d="${d}" pathLength="1000" fill="none" stroke="#c565c7" stroke-width="7.4" stroke-linecap="round"/><text x="200" y="354" class="w-time">13:44</text>`,
    mount(s) {
      const p = $('path', s), tx = $('text', s);
      return (sec) => {
        const m = (13 + 44 / 60 + sec) % 27, v = Math.min(m, 25); // две секунды стоит на 25:00
        p.style.strokeDasharray = `${(v / 25) * 1000} 2000`;
        tx.textContent = `${two(v)}:${two((v % 1) * 60)}`;
      };
    },
  };
}

// 07 — громкость вокруг: круг растёт и меняет цвет по четырём состояниям макета
function noise() {
  const KEYS = [ // dB, центр и радиус круга, цвет круга, цвет числа
    [12, 285, 47, 32, [69, 217, 20], 0], [65, 107, 123, 233, [252, 211, 62], 0],
    [80, 312, 316, 253, [217, 93, 16], 1], [120, 257, 111, 306, [219, 19, 19], 1],
  ];
  const PATH = [0, 1, 2, 3, 2, 1]; // тише → громче → тише
  return {
    svg: '<clipPath id="wl-noise"><rect x="5" y="5" width="390" height="390" rx="74"/></clipPath><g clip-path="url(#wl-noise)"><rect x="5" y="5" width="390" height="390" fill="#fff"/><circle/></g><text x="200" y="230" class="w-db"><tspan>12</tspan><tspan class="u" dx="3">dB</tspan></text>',
    mount(s) {
      const c = $('circle', s), tx = $('text', s), n = $('tspan', s), u = $('.u', s);
      return (sec) => {
        const at = sec / 2.6, i = Math.floor(at) % PATH.length, k = ease(Math.max(0, Math.min(1, ((at % 1) - 0.4) / 0.6)));
        const a = KEYS[PATH[i]], b = KEYS[PATH[(i + 1) % PATH.length]];
        c.setAttribute('cx', mix(a[1], b[1], k)); c.setAttribute('cy', mix(a[2], b[2], k)); c.setAttribute('r', mix(a[3], b[3], k));
        c.setAttribute('fill', `rgb(${a[4].map((v, j) => Math.round(mix(v, b[4][j], k)))})`);
        n.textContent = Math.round(mix(a[0], b[0], k) + (k ? 0 : Math.sin(sec * 5) * 1.4)); // звук никогда не стоит на месте
        const w = mix(a[5], b[5], k), g = Math.round(255 * w);
        tx.style.fill = `rgb(${g},${g},${g})`;
        u.style.fill = `rgba(${g},${g},${g},.34)`;
      };
    },
  };
}

// 09 — два города: настоящее время, дата и разница с Гринвичем
function cities() {
  const Z = [['MOS', 'Europe/Moscow', 118], ['NYC', 'America/New_York', 281]];
  const part = (zone, opt) => new Intl.DateTimeFormat('en-GB', { timeZone: zone, ...opt }).format(new Date());
  return {
    svg: Z.map(([, , x]) => `<rect x="${x - 50}" y="176" width="100" height="72" fill="#000"/><rect x="${x - 30}" y="302" width="60" height="34" fill="#000"/><text x="${x}" y="210" class="w-city"></text><text x="${x}" y="239" class="w-date"></text><text x="${x}" y="328" class="w-gmt"></text>`).join(''),
    mount(s) {
      const tx = $$('text', s);
      let shown = -1;
      return (sec) => {
        if (Math.floor(sec) === shown) return;
        shown = Math.floor(sec);
        Z.forEach(([, zone], i) => {
          tx[i * 3].textContent = part(zone, { hour: '2-digit', minute: '2-digit' });
          tx[i * 3 + 1].textContent = part(zone, { day: '2-digit', month: '2-digit' });
          tx[i * 3 + 2].textContent = (part(zone, { timeZoneName: 'shortOffset' }).match(/GMT(.*)/)?.[1] || '+0').replace('-', '−');
        });
      };
    },
  };
}

// 11 — таймер: красный сектор тает к нулю (минута за секунду), потом его заводят снова
function timer() {
  const CX = 197.5, CY = 198.5, R = 126;
  return {
    svg: `<circle cx="${CX}" cy="${CY}" r="${R + 2.5}" fill="#fff"/><path fill="#cf202e"/><g class="w-knob"><path d="M${CX} ${CY}V${CY - 18}" stroke="#000" stroke-width="7" stroke-linecap="round"/><circle cx="${CX}" cy="${CY}" r="10"/></g>`,
    mount(s) {
      const p = $('path', s), g = $('g', s);
      return (sec) => {
        const at = (sec + 0.001) % 41, m = at < 37.5 ? 37.5 - at : at < 38.5 ? 0 : 37.5 * ease((at - 38.5) / 2.5);
        const a = (m / 60) * 2 * Math.PI;
        p.setAttribute('d', m < 0.05 ? '' : `M${CX} ${CY}V${CY - R}A${R} ${R} 0 ${m > 30 ? 1 : 0} 0 ${CX - R * Math.sin(a)} ${CY - R * Math.cos(a)}Z`);
        g.setAttribute('transform', `rotate(${-m * 6} ${CX} ${CY})`);
      };
    },
  };
}

const LIVE = { '04': snake, '07': noise, '09': cities, 11: timer };

export function wlive(root) {
  if (reduce) return;
  const items = $$('.wcard[data-w]', root).filter((c) => LIVE[c.dataset.w]).map((card) => {
    const w = LIVE[card.dataset.w]();
    card.insertAdjacentHTML('beforeend', `<svg class="wlive" viewBox="0 0 400 400" aria-hidden="true">${w.svg}</svg>`);
    const draw = w.mount(card.lastElementChild);
    draw(0);
    return { card, draw, on: false, sec: 0 };
  });
  if (!items.length) return;
  let raf = 0, last = 0;
  const loop = (now) => {
    raf = 0;
    if (!items[0].card.isConnected) return io.disconnect(); // ушли на другую страницу
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const live = items.filter((it) => it.on);
    live.forEach((it) => { it.sec += dt; it.draw(it.sec); });
    if (live.length) raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver((list) => {
    list.forEach((e) => { items.find((it) => it.card === e.target).on = e.isIntersecting; });
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }, { threshold: 0.2 });
  items.forEach((it) => io.observe(it.card));
}
