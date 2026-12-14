// strip.js — лента кадров в посте: стрелки по краям листают её на кадр, прячутся, когда листать некуда
export function initStrip() {
  const sync = (st) => {
    const m = st.querySelector('.post-media');
    if (!m) return;
    st.querySelector('.prev')?.classList.toggle('on', m.scrollLeft > 4);
    st.querySelector('.next')?.classList.toggle('on', m.scrollLeft + m.clientWidth < m.scrollWidth - 4);
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-strip]');
    if (!b) return;
    const m = b.closest('.strip').querySelector('.post-media');
    m.scrollBy({ left: +b.dataset.strip * m.clientWidth * 0.8, behavior: 'smooth' });
  });
  document.addEventListener('scroll', (e) => { const st = e.target.closest?.('.strip'); if (st) sync(st); }, true);
  const all = () => document.querySelectorAll('.strip.many').forEach(sync);
  addEventListener('route', () => setTimeout(all, 400)); addEventListener('resize', all); addEventListener('load', all);
  setTimeout(all, 400);
  // картинки догружаются — ширина ленты меняется
  document.addEventListener('load', (e) => { const st = e.target.closest?.('.strip'); if (st) sync(st); }, true);
}
