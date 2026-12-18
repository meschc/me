// copy.js — [data-copy]: копирует, подпись превращается в галочку, над кнопкой всплывает «Скопировано»
import { say } from './toast.js';
import { t } from '../i18n.js';
export function initCopy() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    e.preventDefault();
    const v = b.dataset.copy;
    const ok = () => {
      // подпись уже сама меняется на «Скопировано ✓» (.swap) — тогда без второй всплывашки с тем же словом (Кирилл 18.12)
      const tip = b.dataset.tip, inline = b.querySelector('.swap .b');
      if (inline) b.classList.add('done'); else { b.dataset.tip = t('ui.copied'); b.classList.add('done', 'tip-on'); }
      say(t('ui.mailCopied'));
      setTimeout(() => { b.classList.remove('done', 'tip-on'); if (tip) b.dataset.tip = tip; else delete b.dataset.tip; }, 1600);
    };
    navigator.clipboard ? navigator.clipboard.writeText(v).then(ok, () => (location.href = 'mailto:' + v)) : (location.href = 'mailto:' + v);
  });
}
