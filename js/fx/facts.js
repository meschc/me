// facts.js — карточки-цифры кейса: когда карточка появилась, символы числа по очереди проступают из размытия.
// Больше никаких эффектов: ни перебора символов, ни поля под курсором.
import { $$, reduce } from '../core/env.js';

export function facts(root) {
  $$('.facts>div>b', root).forEach((b) => {
    if (reduce || !b.textContent.trim()) return;
    b.innerHTML = [...b.textContent].map((c, i) => (c === ' ' ? ' ' : `<i style="--i:${i}">${c}</i>`)).join('');
    b.classList.add('blur-in');
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); b.classList.add('on'); } }, { threshold: 0.6 });
    io.observe(b);
  });
}
