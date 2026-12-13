// press.js — кнопки проседают и с клавиатуры (пробел, Enter), как при нажатии мышью
export function initPress() {
  const on = (e) => { const b = e.target.closest?.('.btn, .icon-btn'); if (b && (e.key === ' ' || e.key === 'Enter')) b.classList.add('press'); };
  const off = (e) => e.target.closest?.('.btn, .icon-btn')?.classList.remove('press');
  document.addEventListener('keydown', on);
  document.addEventListener('keyup', off);
  document.addEventListener('focusout', off);
}
