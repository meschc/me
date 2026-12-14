// tips.js — подсказки [data-tip] не вылезают за край экрана: перед показом сдвигаем их внутрь (--tx)
const ctx = document.createElement('canvas').getContext('2d');
const PAD = 8;
export function initTips() {
  document.addEventListener('pointerover', (e) => {
    const el = e.target.closest?.('[data-tip]');
    if (!el) return;
    const cs = getComputedStyle(el, '::after');
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const w = Math.max(...el.dataset.tip.split('\n').map((l) => ctx.measureText(l).width)) + 20;
    const r = el.getBoundingClientRect(), mid = r.left + r.width / 2;
    const left = mid - w / 2, right = mid + w / 2;
    const tx = left < PAD ? PAD - left : right > innerWidth - PAD ? innerWidth - PAD - right : 0;
    el.style.setProperty('--tx', `${Math.round(tx)}px`);
  });
}
