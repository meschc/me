// doctip.js — наведи на ссылку с [data-doc="картинка"]: ровно под ней всплывает уменьшенный лист A4,
// как маленький экран с документом (так показываем резюме)
import { fine } from '../core/env.js';
export function initDocTip() {
  if (!fine) return;
  const el = document.createElement('div'); el.className = 'doctip pop'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<img alt="">'; document.body.append(el);
  let cur = null;
  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest?.('[data-doc]');
    if (!a || a === cur) return;
    cur = a; el.firstChild.src = a.dataset.doc;
    const r = a.getBoundingClientRect(), w = el.offsetWidth;
    el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
    el.style.top = `${r.bottom + 10}px`;
    el.classList.add('on');
  });
  document.addEventListener('pointerout', (e) => { if (cur && !cur.contains(e.relatedTarget)) { cur = null; el.classList.remove('on'); } });
  addEventListener('scroll', () => { cur = null; el.classList.remove('on'); }, { passive: true });
}
