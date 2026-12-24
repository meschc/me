// modal.js — окно поверх страницы для клавиатуры и экранного диктора (просмотр картинок, галерея виджетов):
// объявляет окно, переносит в него фокус, Tab ходит по кругу внутри. Вернёт функцию: вернуть фокус туда, где он был.
export function modal(el, label) {
  const back = document.activeElement;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', label);
  el.tabIndex = -1;
  el.style.outline = 'none';
  el.focus({ preventScroll: true });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const all = [...el.querySelectorAll('button, a[href]')];
    if (!all.length) { e.preventDefault(); return; }
    const first = all[0], last = all.at(-1), now = document.activeElement;
    if (e.shiftKey ? now === first || now === el : now === last) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
  });
  return () => { if (back?.isConnected) back.focus({ preventScroll: true }); };
}
