// copy.js — [data-copy]: копирует, подпись превращается в галочку и обратно
import { say } from './toast.js';
export function initCopy() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    e.preventDefault();
    const v = b.dataset.copy;
    const ok = () => { b.classList.add('done'); say('Почта скопирована'); setTimeout(() => b.classList.remove('done'), 1600); };
    navigator.clipboard ? navigator.clipboard.writeText(v).then(ok, () => (location.href = 'mailto:' + v)) : (location.href = 'mailto:' + v);
  });
}
