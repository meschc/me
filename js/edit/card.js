// card.js — панель справа: обложка работы и её карточка в списке, адрес, раздел, короткое описание
import { $, $$, h } from '../core/env.js';
import { seg, segMount } from '../ui/seg.js';
import { ei } from './icons.js';
import { draw, SIZES, BG, DEF } from './cover.js';
import { put, pickFile, add } from './store.js';

const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
export function mountCard({ d, S, url, saved, kinds }) {
  d.st.cover = { ...DEF, ...d.st.cover };
  const o = d.st.cover;
  const el = h(`<aside class="ed-card" aria-label="Обложка" inert>
    <div class="ed-ch"><h2>Обложка</h2><button type="button" class="icon-btn" data-x aria-label="Закрыть">${ei('x')}</button></div>
    ${seg(Object.entries(SIZES).map(([id, [title]]) => ({ id, title })), { label: 'Размер' })}
    <div class="ed-cv"><canvas></canvas><button type="button" class="ed-slot">${ei('image')}<span>Картинка</span></button></div>
    <div class="ed-ctl"><div class="ed-l"><span>Вид</span>${[['window', 'Окно'], ['phone', 'Телефон'], ['full', 'Целиком']].map(([k, n]) => `<button type="button" class="ed-chip" data-frame="${k}">${n}</button>`).join('')}</div>
      <div class="ed-l ed-bg"><span>Фон</span>${Object.entries(BG).map(([k, [a, b]]) => `<button type="button" class="ed-sw" data-bg="${k}" style="background:linear-gradient(${a},${b})" aria-label="${k}"></button>`).join('')}<label class="ed-sw any" aria-label="Свой цвет"><input type="color" value="${o.color || '#2291ff'}"></label></div>
      <div class="ed-l ed-bg"><span>Точки</span><button type="button" class="ed-chip" data-dots>Сетка</button></div>
      <div class="ed-l"><span>Размер</span><input type="range" min="40" max="130" aria-label="Размер"></div></div>
    <div class="btns"><button type="button" class="btn ghost sm" data-pick>${ei('image')} Заменить</button><button type="button" class="btn ghost sm" data-dl>${ei('download')} Скачать</button></div>
    <h2>Карточка</h2>
    <label class="ed-in"><span>Описание</span><textarea rows="3"></textarea></label>
    <label class="ed-in"><span>Адрес</span><span class="ed-adr">kirmesch.ru/<input data-id></span></label>
    <div class="ed-l"><span>Раздел</span>${kinds.map((k) => `<button type="button" class="ed-chip" data-kind="${k.id}">${k.title}</button>`).join('')}</div>
  </aside>`);
  $('.seg', el).classList.remove('bf');
  const cv = $('canvas', el), cx = cv.getContext('2d');
  let size = 'site', im = null, t;
  const paint = () => {
    [, cv.width, cv.height] = SIZES[size]; cv.style.aspectRatio = `${cv.width}/${cv.height}`;
    el.classList.toggle('none', !im); el.classList.toggle('full', o.frame === 'full'); if (im) draw(cx, im, o);
    $$('[data-frame]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.frame === o.frame));
    $$('[data-bg]', el).forEach((b) => b.setAttribute('aria-pressed', !o.color && b.dataset.bg === o.bg));
    $('.any', el).setAttribute('aria-pressed', !!o.color); $('.any', el).style.setProperty('--c', o.color || 'transparent');
    $('[data-dots]', el).setAttribute('aria-pressed', !!o.dots); $('[type=range]', el).value = o.scale;
  };
  // обложка сайта сохраняется сама; для площадок — «Скачать»
  const change = (p) => { Object.assign(o, p); paint(); clearTimeout(t); t = setTimeout(async () => {
    if (!im) return; const c = document.createElement('canvas'); [, c.width, c.height] = SIZES.site; draw(c.getContext('2d'), im, o);
    const path = `img/${d.st.id || d.key}/cover-card.webp`; await put(d, path, await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.9))); o.img = path; saved(); }, 400); };
  const use = async (file) => { if (!file || !/^image\//.test(file.type)) return; o.src = await add(d, file); im = await load(url(o.src)); change({ x: 0, y: 0, frame: im.height > im.width * 1.3 ? 'phone' : o.frame === 'phone' ? 'window' : o.frame }); };
  const pick = async () => use(await pickFile('image/*'));
  $('.ed-slot', el).onclick = pick; $('[data-pick]', el).onclick = pick;
  const box = $('.ed-cv', el); box.ondragover = (e) => { e.preventDefault(); box.classList.add('over'); }; box.ondragleave = () => box.classList.remove('over'); box.ondrop = (e) => { e.preventDefault(); box.classList.remove('over'); use(e.dataTransfer.files[0]); };
  let drag = null; // картинку двигают прямо на обложке
  cv.onpointerdown = (e) => { drag = [e.clientX, e.clientY, o.x, o.y]; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = (e) => { if (!drag) return; const k = 1600 / cv.clientWidth; change({ x: Math.round(drag[2] + (e.clientX - drag[0]) * k), y: Math.round(drag[3] + (e.clientY - drag[1]) * k) }); };
  cv.onpointerup = () => { drag = null; };
  el.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
    if ('x' in s) toggle(false); if (s.frame) change({ frame: s.frame, x: 0, y: 0 }); if (s.bg) change({ bg: s.bg, color: '' }); if ('dots' in s) change({ dots: !o.dots });
    if (s.kind) { d.st.kind = s.kind; saved(); sync(); }
    if ('dl' in s && im) cv.toBlob((f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = `${d.st.id || 'cover'}-${size}.png`; a.click(); });
  };
  $('[type=range]', el).oninput = (e) => change({ scale: +e.target.value });
  $('[type=color]', el).oninput = (e) => change({ color: e.target.value });
  segMount($('.seg', el), (k) => { size = k; paint(); });
  const ta = $('textarea', el), id = $('[data-id]', el);
  ta.oninput = () => { S().desc = ta.value.replace(/\n/g, ' '); saved(); };
  id.oninput = () => { d.st.id = id.value.toLowerCase().replace(/[^a-z0-9-]/g, ''); saved(); }; id.disabled = !d.key.startsWith('new-');
  const sync = () => { ta.value = S().desc; if (document.activeElement !== id) id.value = d.st.id; $$('[data-kind]', el).forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === d.st.kind)); };
  const toggle = (on = !el.classList.contains('on')) => { el.classList.toggle('on', on); el.inert = !on; if (on) { sync(); dispatchEvent(new Event('resize')); } };
  paint(); if (o.src) load(url(o.src)).then((i) => { im = i; paint(); }).catch(() => {});
  return { el, toggle, sync };
}
