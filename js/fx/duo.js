// duo.js — два кадра рядом одной высоты: каждому кадру ширина по его пропорциям (--ar = ширина / высота)
import { $$ } from '../core/env.js';

export function duo(root) {
  $$('.duo:not(.eq)>:is(.shot,.phone)', root).forEach((s) => {
    const img = s.querySelector('img');
    const set = () => {
      if (!img.naturalWidth) return;
      const ar = img.naturalWidth / img.naturalHeight;
      s.style.setProperty('--ar', ar.toFixed(3));
      s.classList.toggle('tall', ar < 1); // вертикальный кадр: на телефоне ограничиваем по высоте экрана
    };
    img.complete ? set() : img.addEventListener('load', set, { once: true });
    // ленивые картинки не грузятся, пока их не видно: пары берём сразу, чтобы высоты совпали с первого кадра
    img.loading = 'eager';
  });
}
