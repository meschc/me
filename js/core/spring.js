// spring.js — пружина с жёсткостью k и демпфированием c, общий цикл rAF на все пружины
import { reduce } from './env.js';

const live = new Set();
let running = false, last = 0;

function loop(now) {
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
  last = now;
  live.forEach((s) => { s.step(dt / 2); s.step(dt / 2); });
  if (live.size) requestAnimationFrame(loop); else running = false;
}

export class Spring {
  constructor(value = 0, { k = 170, c = 26, onUpdate } = {}) {
    this.x = this.t = value; this.v = 0; this.k = k; this.c = c; this.onUpdate = onUpdate;
  }
  to(target) {
    this.t = target;
    if (reduce) return this.set(target);
    live.add(this);
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }
  set(value) {
    this.x = this.t = value; this.v = 0; live.delete(this);
    this.onUpdate?.(value);
  }
  step(dt) {
    this.v += (this.k * (this.t - this.x) - this.c * this.v) * dt;
    this.x += this.v * dt;
    if (Math.abs(this.v) < 0.01 && Math.abs(this.t - this.x) < 0.01) { this.x = this.t; this.v = 0; live.delete(this); }
    this.onUpdate?.(this.x);
  }
}

// две пружины для translate(x, y) одного элемента
export function spring2d(el, opts, extra = '') {
  const p = { x: 0, y: 0 };
  const apply = () => (el.style.transform = `translate(${p.x}px,${p.y}px)${extra}`);
  return {
    x: new Spring(0, { ...opts, onUpdate: (v) => { p.x = v; apply(); } }),
    y: new Spring(0, { ...opts, onUpdate: (v) => { p.y = v; apply(); } }),
  };
}
