// tilt.js — картинки работ чуть наклоняются к курсору, блик идёт следом, нажатие проседает
import { $$, fine } from '../core/env.js';
import { Spring } from '../core/spring.js';
export function tilt(root) {
  if (!fine) return;
  $$('.media', root).forEach((m) => {
    const st = { rx: 0, ry: 0, s: 1 };
    const ap = () => (m.style.transform = `perspective(1100px) rotateX(${st.rx}deg) rotateY(${st.ry}deg) scale(${st.s})`);
    const rx = new Spring(0, { k: 180, c: 18, onUpdate: (v) => { st.rx = v; ap(); } });
    const ry = new Spring(0, { k: 180, c: 18, onUpdate: (v) => { st.ry = v; ap(); } });
    const sc = new Spring(1, { k: 380, c: 24, onUpdate: (v) => { st.s = v; ap(); } });
    m.addEventListener('pointermove', (e) => {
      const r = m.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      ry.to(nx * 1.6); rx.to(-ny * 1.6);
      m.style.setProperty('--gx', (nx + 0.5) * 100 + '%'); m.style.setProperty('--gy', (ny + 0.5) * 100 + '%');
    });
    m.addEventListener('pointerleave', () => { rx.to(0); ry.to(0); sc.to(1); });
    m.addEventListener('pointerdown', () => sc.to(0.985));
    m.addEventListener('pointerup', () => sc.to(1));
  });
}
