// facts.js — карточки-цифры кейса: символы числа по очереди проступают из размытия,
// а под курсором проступает поле ASCII-символов, которое «дышит», пока курсор на карточке.
// То же поле — у любого блока с [data-ascii-field] (афиша свежего кейса); цвет и размер пятна — .fx-a в css/case.css
import { $$, reduce, fine } from '../core/env.js';

const S = ' .:-=+*#%@';

function field(cols, rows, t, mx, my) {
  let out = '';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = Math.sin(Math.hypot(x - mx, (y - my) * 1.9) * 0.55 - t) * 0.5 + 0.5;
      out += S[Math.floor(v * v * (S.length - 1))];
    }
    out += '\n';
  }
  return out;
}

// over — поле поверх картинки или ролика, а не под текстом карточки
function asciiField(el, over = false) {
  if (!fine || reduce) return;
  const pre = document.createElement('pre');
  pre.className = 'fx-a';
  pre.setAttribute('aria-hidden', 'true');
  over ? el.querySelector('video, img').after(pre) : el.prepend(pre);
  let raf = 0, t = 0, mx = 0, my = 0, on = false;
  const loop = () => {
    if (!on || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    pre.textContent = field(Math.ceil(r.width / 7) + 1, Math.ceil(r.height / 10) + 1, t, mx / 7, my / 10);
    t += 0.12;
    raf = requestAnimationFrame(loop);
  };
  el.addEventListener('pointerenter', () => { on = true; cancelAnimationFrame(raf); loop(); });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    el.style.setProperty('--x', `${mx}px`); el.style.setProperty('--y', `${my}px`);
  });
  el.addEventListener('pointerleave', () => { on = false; });
}

export function facts(root) {
  $$('.facts>div', root).forEach((card) => {
    const b = card.querySelector('b');
    if (b && !reduce && b.textContent.trim()) {
      b.innerHTML = [...b.textContent].map((c, i) => (c === ' ' ? ' ' : `<i style="--i:${i}">${c}</i>`)).join('');
      b.classList.add('blur-in');
      const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); b.classList.add('on'); } }, { threshold: 0.6 });
      io.observe(b);
    }
    asciiField(card);
  });
  $$('[data-ascii-field]', root).forEach((el) => asciiField(el, true));
}
