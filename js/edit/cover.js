// cover.js — обложка работы: картинка в окне, в телефоне или во весь кадр на фоне. Один рисунок под все размеры.
export const SIZES = { site: ['Сайт', 1600, 1000], behance: ['Behance', 1616, 1264], dribbble: ['Dribbble', 1600, 1200], layers: ['Layers', 1920, 1080] };
export const BG = { sky: ['#8ecbff', '#5fb0fb'], blue: ['#3d9eff', '#0066cc'], light: ['#fbfbfb', '#e6e6e6'], ink: ['#2a2c31', '#141518'], sun: ['#ffd9a0', '#ff9d6c'], moss: ['#cfe3bd', '#7fae62'] };
export const DEF = { frame: 'window', bg: 'sky', color: '', dots: false, scale: 72, x: 0, y: 0 };
const mix = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

export function draw(cx, im, o) {
  const { width: w, height: h } = cx.canvas, k = w / 1600;
  cx.clearRect(0, 0, w, h);
  if (o.frame === 'full') {
    const s = Math.max(w / im.width, h / im.height) * Math.max(1, o.scale / 72), iw = im.width * s, ih = im.height * s;
    const lim = (v, free) => Math.max(-free / 2, Math.min(free / 2, v)); // край картинки не отходит от края обложки
    cx.drawImage(im, (w - iw) / 2 + lim(o.x * k, iw - w), (h - ih) / 2 + lim(o.y * k, ih - h), iw, ih); return;
  }
  const [a, b] = o.color ? [o.color, mix(o.color, 0.82)] : BG[o.bg] || BG.sky, g = cx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.7);
  g.addColorStop(0, a); g.addColorStop(1, b); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  if (o.dots) { cx.fillStyle = o.bg === 'light' && !o.color ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.28)'; const st = 32 * k; for (let y = st / 2; y < h; y += st) for (let x = (w % st) / 2; x < w; x += st) { cx.beginPath(); cx.arc(x, y, 2 * k, 0, 7); cx.fill(); } }
  const phone = o.frame === 'phone', iw = w * (o.scale / 100) * (phone ? 0.55 : 1), ih = iw * im.height / im.width, pad = phone ? iw * 0.032 : 0, r = phone ? iw * 0.13 : 20 * k;
  const x = (w - iw) / 2 + o.x * k, y = (ih + pad * 2 < h * 0.9 ? (h - ih) / 2 : h * 0.1) + o.y * k;
  const box = (p) => { cx.beginPath(); cx.roundRect(x - p, y - p, iw + p * 2, ih + p * 2, r + p); };
  cx.save(); cx.shadowColor = 'rgba(10,20,40,.28)'; cx.shadowBlur = 70 * k; cx.shadowOffsetY = 28 * k; cx.fillStyle = phone ? '#16171a' : '#fff'; box(pad); cx.fill(); cx.restore();
  cx.save(); box(0); cx.clip(); cx.drawImage(im, x, y, iw, ih); cx.restore();
}
