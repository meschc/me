// sound.js — микрозвуки интерфейса, синтез Web Audio без файлов: тихо, коротко, без «игровых» эффектов.
// tap — касание кнопки или ссылки, toggle — переключатели (тема, язык, вид, фильтр), page — перелистывание
// (смена страницы, стрелки ленты и увеличения), copy — скопировано, fold — папка в дереве.
// По умолчанию выключено; кнопка со значком динамика в шапке включает, выбор хранится в localStorage 'sound'.
import { $$ } from '../core/env.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';

let ctx = null, master = null, noiseBuf = null;
let on = localStorage.getItem('sound') === '1';

const audio = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // полсекунды белого шума — основа для щелчков и шелеста страницы
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

// короткий тон с мягкой атакой и быстрым затуханием
const tone = (f, at, dur, vol, type = 'sine', to) => {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, at);
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(master); o.start(at); o.stop(at + dur + 0.02);
};
// шум через полосовой фильтр: щелчок (коротко) или шелест бумаги (длинно, частота скользит вниз)
const noise = (at, dur, vol, f1, f2 = f1, q = 1.2) => {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(f1, at); f.frequency.exponentialRampToValueAtTime(f2, at + dur);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + Math.min(0.012, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(master); s.start(at, Math.random() * 0.3); s.stop(at + dur + 0.02);
};

const SOUNDS = {
  tap: (n) => { noise(n, 0.018, 0.09, 3800); tone(1900, n, 0.035, 0.025); },
  toggle: (n) => { tone(1240, n, 0.05, 0.035); tone(1660, n + 0.045, 0.06, 0.03); },
  page: (n) => { noise(n, 0.16, 0.07, 2600, 700, 0.9); noise(n + 0.05, 0.09, 0.035, 5200, 2400, 1.5); },
  copy: (n) => { tone(1568, n, 0.07, 0.03); tone(2093, n + 0.06, 0.09, 0.03); },
  fold: (n) => { tone(420, n, 0.07, 0.05, 'sine', 300); noise(n, 0.02, 0.04, 1500); },
  // наведение на пункт меню — едва слышный тик, высота чуть плавает, чтобы пролёт мышью не звучал машинкой
  hover: (n) => { tone(2400 + Math.random() * 500, n, 0.018, 0.012); },
  // тема: в тёмную — тон вниз, в светлую — вверх
  dark: (n) => { tone(880, n, 0.16, 0.035, 'sine', 440); tone(1320, n + 0.03, 0.12, 0.015, 'sine', 660); },
  light: (n) => { tone(440, n, 0.16, 0.035, 'sine', 880); tone(660, n + 0.03, 0.12, 0.015, 'sine', 1320); },
  // увеличение — лёгкий ветерок: шум нарастает и уходит вверх
  zoom: (n) => { noise(n, 0.32, 0.06, 500, 2600, 0.7); },
  // рывок подсветки в меню — порыв, сила и длина зависят от расстояния (k от 0 до 1)
  gust: (n, k = 0.5) => { noise(n, 0.12 + 0.25 * k, 0.03 + 0.07 * k, 3200, 600, 0.6); },
};

let last = 0;
export function play(kind, k) {
  if (!on || !SOUNDS[kind] || !audio()) return;
  const n = ctx.currentTime;
  if (n - last < 0.03) return; // не наслаивать звуки от одного действия
  last = n;
  SOUNDS[kind](n + 0.005, k);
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
    const el = e.target.closest('button, a, [data-zoom]');
    if (!el) return;
    if (el.classList.contains('sound-btn')) {
      on = !on; localStorage.setItem('sound', on ? '1' : '0'); paint();
      if (on) play('toggle');
      return;
    }
    if (el.matches('.theme-btn')) return play(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    if (el.matches('[data-zoom], [data-zoom] *')) return play('zoom');
    if (el.matches('[data-lang], [data-view], .seg button, [role="tab"], .m-toggle')) return play('toggle');
    if (el.matches('[data-copy]')) return play('copy');
    if (el.matches('[data-strip], [class*="zoom-"]')) return play('page');
    if (el.matches('.tree-row[aria-expanded]')) return play('fold');
    // ссылка внутри сайта — звук перелистывания даст смена страницы
    if (el.tagName === 'A' && el.origin === location.origin && (!el.target || el.target === '_self')) return;
    play('tap');
  }, true);
  // пролёт мышью по меню слева — тик на каждом новом пункте
  let hovered = null;
  document.addEventListener('pointerover', (e) => {
    const r = e.target.closest?.('.tree-row, .wl-row, .mnav a');
    if (!r || r === hovered) return;
    hovered = r; play('hover');
  });
  // смена страницы: если подсветка в меню переехала — порыв ветра по длине рывка, иначе шелест страницы
  const pillY = () => document.querySelector('.tree-pill')?.getBoundingClientRect().top ?? 0;
  let y0 = pillY();
  addEventListener('route', () => {
    setTimeout(() => {
      const y = pillY(), d = Math.abs(y - y0); y0 = y;
      if (d > 8) play('gust', Math.min(1, d / 400)); else play('page');
    }, 60);
  });
}
