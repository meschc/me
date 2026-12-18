// details.js — раскрывашки <details class="soft">: содержимое появляется из блюра по строке, а прячется
// тем же блюром, а не пропадает разом (у <details> закрытие мгновенное, поэтому ждём конец анимации)
import { reduce, ms } from '../core/env.js';
export function initDetails() {
  document.addEventListener('click', (e) => {
    const sum = e.target.closest('details.soft>summary');
    if (!sum || reduce) return;
    const d = sum.parentElement;
    if (!d.open || d.classList.contains('closing')) return;
    e.preventDefault();
    d.classList.add('closing');
    setTimeout(() => { d.open = false; d.classList.remove('closing'); }, ms('--t-fast')); // столько длится bf-out в css/base.css
  });
}
