// sound.js — все звуки сайта в одном месте: синтез Web Audio без файлов.
// Движок как в mishanaer/sound (deslop): каждый звук — короткие всплески шума с экспоненциальным затуханием
// через фильтр, а частота и громкость чуть плавают от раза к разу, чтобы повтор не звучал машинкой.
// Регистр низкий и тёплый (дерево, бумага), без высоких «писков»: щелчок 900–1500 Гц, переходы ниже 1,5 кГц.
//
// Одно правило: какой звук у какого действия, решает таблица RULES ниже (первое совпадение и звучит).
// Открытие и закрытие увеличения и галереи — open/close: их зовут сами zoom.js и gallery.js.
// Переход на другую страницу — move: сразу по клику на пункт меню или ссылку, а при «Назад» — по popstate.
// По умолчанию выключено; кнопка со значком динамика в шапке включает, выбор хранится в localStorage 'sound'.
import { $$ } from '../core/env.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';

let ctx = null, master = null;
let on = localStorage.getItem('sound') === '1';

const audio = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = chain(ctx);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};
// общий выход: громкость и компрессор, который держит пики ровными, когда звуки накладываются
export function chain(c) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.002; comp.release.value = 0.08;
  const g = c.createGain(); g.gain.value = 4;
  g.connect(comp).connect(c.destination);
  return g;
}

const jitter = (v, k) => v * (1 + (Math.random() - 0.5) * k);

// всплеск шума: dur — длина, decay — за сколько мс гаснет, f — частота фильтра, to — куда она скользит
function burst(c, out, at, { f, to, dur = 0.006, decay = 1.2, q = 4, type = 'bandpass', gain = 1, rnd = 0.12 }) {
  const n = Math.max(1, Math.round(c.sampleRate * dur)), k = c.sampleRate * decay / 1000;
  const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / k);
  const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = buf; fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(jitter(f, rnd), at);
  if (to) fl.frequency.exponentialRampToValueAtTime(jitter(to, rnd), at + dur);
  g.gain.value = jitter(gain, 0.2);
  s.connect(fl).connect(g).connect(out); s.start(at);
}
// мягкий тон: короткие сигналы (скопировано, тема, папка)
function tone(c, out, at, { f, to, dur = 0.06, gain = 0.2 }) {
  const o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(jitter(f, 0.04), at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.02);
}

// рецепты: (контекст, выход, время) → звук
export const SOUNDS = {
  // нажатие кнопки: сухой щелчок с низким «телом»
  tap: (c, o, n) => { burst(c, o, n, { f: 1500, q: 5, gain: 2.2 }); burst(c, o, n, { f: 320, dur: 0.014, decay: 3, type: 'lowpass', q: 1, gain: 1.6 }); },
  // переключатель, вкладка, фильтр: деревянный тик (как tick из deslop), без звона и хруста
  toggle: (c, o, n) => { burst(c, o, n, { f: 260, dur: 0.02, decay: 1.4, type: 'lowpass', q: 1.2, gain: 2.4 }); burst(c, o, n, { f: 620, dur: 0.012, decay: 0.9, q: 2.2, gain: 1.1 }); },
  // наведение на пункт меню — едва слышное касание
  hover: (c, o, n) => { burst(c, o, n, { f: 1100, dur: 0.003, decay: 0.4, q: 3, gain: 1.4 }); },
  // переход на другую страницу: щелчок и короткий мягкий выдох сверху вниз
  move: (c, o, n) => {
    burst(c, o, n, { f: 900, q: 4, gain: 1.6 });
    burst(c, o, n + 0.01, { f: 1400, to: 380, dur: 0.16, decay: 40, type: 'lowpass', q: 0.7, gain: 0.25 });
  },
  // листание кадров (стрелки ленты, увеличения и галереи): лёгкий шелест
  step: (c, o, n) => { burst(c, o, n, { f: 700, to: 1200, dur: 0.07, decay: 14, q: 1.4, gain: 0.7 }); burst(c, o, n, { f: 300, dur: 0.012, decay: 2, type: 'lowpass', gain: 1 }); },
  // увеличение: выдох вверх; закрытие — тот же выдох вниз и тихий щелчок в конце
  open: (c, o, n) => { burst(c, o, n, { f: 380, to: 1500, dur: 0.22, decay: 70, type: 'lowpass', q: 0.8, gain: 0.4 }); },
  close: (c, o, n) => { burst(c, o, n, { f: 1500, to: 380, dur: 0.2, decay: 60, type: 'lowpass', q: 0.8, gain: 0.3 }); burst(c, o, n + 0.17, { f: 300, dur: 0.012, decay: 2, type: 'lowpass', gain: 0.9 }); },
  // папка в дереве
  fold: (c, o, n) => { tone(c, o, n, { f: 300, to: 220, dur: 0.07, gain: 0.12 }); burst(c, o, n, { f: 900, q: 3, gain: 0.8 }); },
  // скопировано: две мягкие ноты вверх (до — соль)
  copy: (c, o, n) => { tone(c, o, n, { f: 523, dur: 0.08, gain: 0.07 }); tone(c, o, n + 0.06, { f: 784, dur: 0.11, gain: 0.06 }); },
  // тема: в тёмную — тон вниз, в светлую — вверх
  dark: (c, o, n) => { tone(c, o, n, { f: 440, to: 262, dur: 0.16, gain: 0.12 }); },
  light: (c, o, n) => { tone(c, o, n, { f: 262, to: 440, dur: 0.16, gain: 0.12 }); },
};

// какой звук у какого клика: первое совпадение побеждает; null — промолчать (звучит сам модуль)
const RULES = [
  ['.theme-btn', () => (document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark')],
  ['[data-zoom], [data-w], .gal-x', null],
  ['[data-copy]', 'copy'],
  ['.tree-row[aria-expanded]', 'fold'],
  ['[data-lang], [data-view], .seg button, [role="tab"], .m-toggle', 'toggle'],
  ['[data-strip], .zoom-b, [data-d], .gal-thumbs button', 'step'],
  ['.tree-row, .mnav a', 'move'],
  // ссылка внутри сайта ведёт на другую страницу; якорь и внешняя ссылка — обычный щелчок
  ['a', (el) => (el.origin === location.origin && (!el.target || el.target === '_self') && !el.getAttribute('href').startsWith('#') ? 'move' : 'tap')],
  ['button', 'tap'],
];

let last = 0;
export function play(kind) {
  if (!on || !SOUNDS[kind] || !audio()) return;
  const n = ctx.currentTime;
  if (n - last < 0.04) return; // одно действие — один звук
  last = n;
  SOUNDS[kind](ctx, master, n + 0.005);
}

const paint = () => $$('.sound-btn').forEach((b) => {
  b.classList.toggle('done', on);
  b.setAttribute('aria-pressed', String(on));
  b.dataset.tip = t(on ? 'ui.soundOff' : 'ui.soundOn');
  b.setAttribute('aria-label', b.dataset.tip);
});

const button = () => `<button class="icon-btn sound-btn" aria-pressed="false"><span class="swap"><span class="a">${icon('volume-x')}</span><span class="b">${icon('volume-2')}</span></span></button>`;

export function initSound() {
  // кнопка в шапке рядом с языком и темой (шапка одна и на десктопе, и на телефоне)
  $$('.side-top .theme-btn').forEach((th) => { if (!th.parentElement.querySelector('.sound-btn')) th.insertAdjacentHTML('beforebegin', button()); });
  paint();
  document.addEventListener('click', (e) => {
    const el = e.target.closest('button, a, [data-zoom], [data-w]');
    if (!el) return;
    if (el.classList.contains('sound-btn')) {
      on = !on; localStorage.setItem('sound', on ? '1' : '0'); paint();
      if (on) play('toggle');
      return;
    }
    const rule = RULES.find(([sel]) => el.matches(sel));
    const kind = typeof rule?.[1] === 'function' ? rule[1](el) : rule?.[1];
    if (kind) play(kind);
  }, true);
  // пролёт мышью по меню слева — касание на каждом новом пункте
  let hovered = null;
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.target.closest?.('.tree-row, .wl-row');
    if (!r || r === hovered) return;
    hovered = r; play('hover');
  });
  // смена страницы без клика (кнопки «Назад» и «Вперёд» браузера) — тот же звук перехода
  addEventListener('popstate', () => play('move'));
}
