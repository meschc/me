// room.js — «Домашняя страница» на главной: живая комната в блоке .dom. Сама страница (/homepage/?in) грузится в окно,
// когда блок рядом с экраном; до этого и без скриптов видна заставка, а блок — обычная ссылка.
// Нажатие раскрывает комнату на весь экран, адрес меняется на /homepage/; «назад» сворачивает обратно.
import { $, reduce } from '../core/env.js';
import { overlay } from '../router.js';

const dark = () => document.documentElement.dataset.theme === 'dark';
const TURN = 800; // мс: раскрытие на весь экран

export function room(root) {
  const box = $('.dom-b', root); if (!box) return;
  const wrap = box.parentElement, link = $('.dom-go', box), sec = box.closest('.dom');
  let f = null, ready = false, open = false, back = '';
  const say = (m) => f?.contentWindow?.postMessage(m, location.origin);
  // окно размером с экран, уменьшенное до блока: при раскрытии комната просто вырастает
  const fit = () => {
    if (!f) return;
    f.style.width = `${innerWidth}px`; f.style.height = `${innerHeight}px`;
    if (open) return;
    const r = wrap.getBoundingClientRect(), z = Math.max(r.width / innerWidth, r.height / innerHeight);
    f.style.transform = `translate(${(r.width - innerWidth * z) / 2}px,${innerWidth < 761 ? 0 : (r.height - innerHeight * z) / 2}px) scale(${z})`;
  };
  const load = () => {
    if (f) return;
    f = document.createElement('iframe');
    Object.assign(f, { src: `/homepage/?in&n=${dark() ? 1 : 0}`, tabIndex: -1, title: link.getAttribute('aria-label'), allow: 'autoplay' });
    f.inert = true; box.prepend(f); fit();
  };
  const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { sec.classList.add('near'); if (!navigator.connection?.saveData) load(); near.disconnect(); } }, { rootMargin: '300px' });
  const seen = new IntersectionObserver((es) => { if (!open) say(es.at(-1).isIntersecting ? 'play' : 'pause'); });
  // большая комната на экране — кнопка-комната в панели её повторяет, прячем (.room-seen в shell.css)
  const twin = (on) => document.documentElement.classList.toggle('room-seen', on);
  const half = new IntersectionObserver((es) => twin(es.at(-1).isIntersecting), { threshold: .3 });
  const theme = new MutationObserver(() => say({ night: dark() }));
  near.observe(wrap); seen.observe(wrap); half.observe(wrap); theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });

  const place = (r) => Object.assign(box.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  const enter = () => {
    open = true; back = location.pathname + location.search;
    say('enter');
    // встаём на своё место без перехода: иначе координаты едут от нуля и комната вылетает из угла экрана
    place(wrap.getBoundingClientRect()); box.style.transition = 'none'; sec.classList.add('open'); box.offsetWidth;
    box.style.transition = '';
    document.documentElement.classList.add('in-room');
    sec.classList.add('full'); place({ left: 0, top: 0, width: innerWidth, height: innerHeight }); f.style.transform = 'none';
    f.inert = false; f.focus();
    history.pushState({ room: 1 }, '', '/homepage/');
    overlay(leave);
  };
  // сворачиваем: адрес к этому моменту уже вернул браузер
  function leave() {
    if (!open) return false;
    open = false; say('leave'); f.inert = true;
    document.documentElement.classList.remove('in-room');
    sec.classList.remove('full'); place(wrap.getBoundingClientRect()); fit();
    setTimeout(() => { if (!open) { sec.classList.remove('open'); box.removeAttribute('style'); link.focus({ preventScroll: true }); } }, reduce ? 0 : TURN);
    return true;
  }
  const onMsg = (e) => {
    if (!f || e.source !== f.contentWindow || e.origin !== location.origin) return;
    if (e.data === 'ready') { ready = true; sec.classList.add('ready'); say({ night: dark() }); }
    // пока гуляли по комнатам, в истории копились шаги окна: возвращаемся сразу к главной
    if (e.data === 'exit' && open) { leave(); overlay(null); history.replaceState({}, '', back); }
  };
  const onSize = () => { fit(); if (open) place({ left: 0, top: 0, width: innerWidth, height: innerHeight }); };
  addEventListener('message', onMsg); addEventListener('resize', onSize);
  link.addEventListener('click', (e) => {
    if (!ready || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // ещё грузится — обычный переход
    e.preventDefault(); e.stopPropagation(); enter();
  });
  // ушли на другой экран сайта — отпускаем всё
  addEventListener('route', () => {
    near.disconnect(); seen.disconnect(); half.disconnect(); theme.disconnect(); overlay(null); twin(false);
    document.documentElement.classList.remove('in-room');
    removeEventListener('message', onMsg); removeEventListener('resize', onSize);
  }, { once: true });
}
