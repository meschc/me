// zoom.js — клик по [data-zoom]: картинка вылетает со своего места на пружине и возвращается
import { Spring } from '../core/spring.js';
export function initZoom() {
  document.addEventListener('click', (e) => {
    const box = e.target.closest('[data-zoom]');
    if (!box) return;
    const img = box.querySelector('img');
    if (!img) return;
    e.preventDefault();
    const r = img.getBoundingClientRect();
    const ov = document.createElement('div'); ov.className = 'zoom';
    const cl = img.cloneNode(); cl.removeAttribute('style'); ov.append(cl); document.body.append(ov);
    const ratio = img.naturalWidth / img.naturalHeight || r.width / r.height;
    let tw = Math.min(innerWidth * 0.92, 1400), th = tw / ratio;
    if (th > innerHeight * 0.88) { th = innerHeight * 0.88; tw = th * ratio; }
    const tx = (innerWidth - tw) / 2, ty = (innerHeight - th) / 2, s0 = r.width / tw;
    cl.style.width = tw + 'px'; cl.style.height = th + 'px';
    const sp = new Spring(0, { k: 210, c: 26, onUpdate: (p) => {
      cl.style.transform = `translate(${r.left + (tx - r.left) * p}px,${r.top + (ty - r.top) * p}px) scale(${s0 + (1 - s0) * p})`;
    } });
    sp.set(0); img.style.visibility = 'hidden';
    requestAnimationFrame(() => { ov.classList.add('on'); sp.to(1); });
    const esc = (k) => k.key === 'Escape' && close();
    const close = () => {
      ov.classList.remove('on'); sp.to(0); removeEventListener('keydown', esc);
      const wait = setInterval(() => { if (sp.x < 0.01) { clearInterval(wait); img.style.visibility = ''; ov.remove(); } }, 30);
    };
    ov.addEventListener('click', close); addEventListener('keydown', esc);
  });
}
