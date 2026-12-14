// duo.js — два кадра рядом одной высоты: каждому кадру ширина по его пропорциям (--ar = ширина / высота)
import { $$ } from '../core/env.js';

export function duo(root) {
  $$('.duo:not(.eq)>:is(.shot,.phone)', root).forEach((s) => {
    const img = s.querySelector('img');
    const set = () => img.naturalWidth && s.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(3));
    img.complete ? set() : img.addEventListener('load', set, { once: true });
    // ленивые картинки не грузятся, пока их не видно: пары берём сразу, чтобы высоты совпали с первого кадра
    img.loading = 'eager';
  });
}
