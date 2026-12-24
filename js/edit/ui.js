// ui.js — общее для редактора кейса и правки сайта: поле на месте, всплывающие панели, ключ GitHub, черновик между устройствами
import { $, h } from '../core/env.js';
import { icon } from '../icons.js';
import { inline } from '../md.js';
import { inText } from '../brands.js';
import { say } from '../fx/toast.js';
import { ei } from './icons.js';
import * as store from './store.js';
import * as sync from './sync.js';
import { token, saveToken, KEY_URL } from './gh.js';
import { watch } from './publish.js';

export const I = (n) => (n === 'cmp' ? icon('chevrons-left-right') : ei(n));
/* ---------- поле, которое правится на месте ---------- */
// raw — показываем как есть; иначе вне фокуса текст рисуется как на сайте: ссылки и логотипы сервисов
export const edit = (el, get, set, ph, { raw = false, blur } = {}) => {
  el.contentEditable = 'plaintext-only'; el.classList.add('ed-f'); el.dataset.ph = ph;
  const show = () => { if (raw) el.textContent = get(); else el.innerHTML = inText(inline(String(get()))); };
  show();
  el.addEventListener('focus', () => { if (!raw) el.textContent = get(); });
  el.addEventListener('input', () => set(el.textContent.replace(/\s*\n\s*/g, ' ').trim()));
  el.addEventListener('blur', () => { show(); blur?.(); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
  return el;
};

/* ---------- всплывающие панели на .pop ---------- */
export let pop = null;
export const closePop = () => { pop?.off(); pop?.el.remove(); pop = null; };
// телефон: клавиатура ложится поверх страницы и размер окна не меняет, видимую часть знает только visualViewport.
// Вопросы и ключ стоят над панелью, с клавиатурой — сразу над ней; остальные панели страница подвозит, если поле закрыто
const phone = matchMedia('(max-width:760px)'), vv = window.visualViewport;
function stand(el) {
  if (!vv) return;
  const end = vv.offsetTop + vv.height, keys = innerHeight - vv.height > 120;
  if (phone.matches && el.matches('.ed-ask')) { el.style.position = 'fixed'; el.style.left = '12px'; el.style.top = `${Math.max(vv.offsetTop + 12, end - el.offsetHeight - (keys ? 12 : 80))}px`; return; }
  const low = el.getBoundingClientRect().bottom + 12 - end; if (keys && low > 0 && el.contains(document.activeElement)) scrollBy(0, low);
}
export function openPop(html, rect, { cls = '', mount, up } = {}) {
  closePop();
  const el = h(`<div class="pop ed-pop ${cls}">${html}</div>`);
  document.body.append(el);
  const below = rect.bottom + 8 + el.offsetHeight < innerHeight - 80 && !up;
  el.style.left = `${Math.max(12, Math.min(innerWidth - el.offsetWidth - 12, rect.left)) + scrollX}px`;
  el.style.top = `${(below ? rect.bottom + 8 : Math.max(12, rect.top - el.offsetHeight - 8)) + scrollY}px`;
  requestAnimationFrame(() => el.classList.add('on'));
  const at = () => stand(el); vv?.addEventListener('resize', at); vv?.addEventListener('scroll', at);
  pop = { el, off: () => { vv?.removeEventListener('resize', at); vv?.removeEventListener('scroll', at); } }; mount?.(el); at();
  return el;
}
addEventListener('pointerdown', (e) => { if (pop && !pop.el.contains(e.target)) closePop(); }, true);
addEventListener('keydown', (e) => { if (e.key === 'Escape') setTimeout(closePop); }, true);
export const items = (list) => list.map(([k, name, ic]) => `<button type="button" data-k="${k}">${I(ic)}<span>${name}</span></button>`).join('');

/* ---------- ключ GitHub: один раз на устройство ---------- */
export const askKey = (at, done, { note = '', up } = {}) => openPop(`<p class="ed-note">${note || 'Нужен ключ GitHub с доступом к репозиториям me и drafts'}</p><form><input class="field" type="password" autocomplete="off" placeholder="github_pat_…" aria-label="Ключ GitHub"><div class="btns"><button class="btn sm">Сохранить ключ</button><a class="btn ghost sm" href="${KEY_URL}" target="_blank" rel="noopener">Создать ${icon('arrow-up-right')}</a></div></form>`, at(), { cls: 'ed-ask', up, mount: (el) => {
  const i = $('input', el); if (matchMedia('(pointer:fine)').matches) i.focus({ preventScroll: true }); // на телефоне сначала «Создать», клавиатура — по нажатию на поле
  $('form', el).onsubmit = async (e) => { e.preventDefault(); const v = i.value.trim(); if (!v) return; try { await saveToken(v); closePop(); done(); } catch (x) { $('.ed-note', el).textContent = x.message; stand(el); } };
} });

/* ---------- черновик: сохранить здесь, отправить на GitHub, подхватить с другого устройства ---------- */
// d = { key, st, files }; spot() — где показать вопрос; idle() — можно ли трогать (не публикуем); reload() — открыть заново
export function follower(d, { spot, idle, reload, onSave }) {
  const { key } = d; let told = false, timer, later, dead = false, last = JSON.stringify(d.st);
  // черновик пишется, только если что-то поменяли: просмотр кейса черновика не оставляет
  const keep = () => { clearTimeout(timer); const now = JSON.stringify(d.st); if (now === last) return; last = now; store.save(d); sync.touch(key); clearTimeout(later); later = setTimeout(share, 3000); };
  const saved = () => { clearTimeout(timer); timer = setTimeout(() => { keep(); onSave?.(true); }, 400); onSave?.(false); };
  // на GitHub, чтобы продолжить с другого устройства; там уже другая версия — выбирает Кирилл
  const again = () => { dead = true; clearTimeout(timer); clearTimeout(later); last = null; reload(); };
  const share = async () => {
    clearTimeout(later); if (dead || !idle()) return;
    let far; try { far = await sync.push(d); told = false; } catch (e) { if (!told && !dead) say(e.status ? e.message : 'Черновик пока только на этом устройстве', 'x'); told = true; return; }
    if (!far || dead || !idle()) return;
    openPop(`<p class="ed-note">Черновик правили и на другом устройстве: ${new Date(far.at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}. Какую версию оставить?</p><div class="btns"><button type="button" class="btn sm" data-k="here">Эту</button><button type="button" class="btn ghost sm" data-k="far">С другого устройства</button></div>`, spot(), { cls: 'ed-ask', up: true, mount: (el) => { el.onclick = async (e) => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return; closePop();
      if (k === 'here') { sync.over(key, far); share(); return; }
      try { await sync.take(key, far); again(); } catch (x) { say(x.message, 'x'); }
    }; } });
  };
  const seen = async () => { if (dead || !idle()) return; if (document.hidden) { keep(); share(); return; } keep(); try { if (await sync.pull(key) && !dead) again(); } catch { /* нет связи — правим местный */ } };
  document.addEventListener('visibilitychange', seen);
  return { keep, saved, share, pause: () => { keep(); clearTimeout(later); },
    stop: () => { if (last !== null) { keep(); clearTimeout(later); sync.push(d).catch(() => {}); } dead = true; clearTimeout(timer); clearTimeout(later); document.removeEventListener('visibilitychange', seen); } };
}

/* ---------- публикация: ключ один раз, одно подтверждение, ждём проверку сайта ---------- */
export function publisher({ btn, spot, busy, note, send, share, done }) {
  const lock = (x) => { busy(x); btn.disabled = x; btn.textContent = x ? 'Публикую' : 'Опубликовать'; };
  const follow = async (job) => {
    lock(true);
    try { done(await watch(job)); }
    catch (e) { lock(false); openPop(`<p class="ed-note">${e.message}</p>${e.url ? `<a class="btn ghost sm" href="${e.url}" target="_blank" rel="noopener">Подробнее</a>` : ''}`, spot(), { cls: 'ed-ask', up: true }); }
  };
  const go = async () => { lock(true); let job; try { job = await send(); } catch (e) { lock(false); if (!token()) needKey(e.message); else openPop(`<p class="ed-note">${e.message}</p>`, spot(), { cls: 'ed-ask', up: true }); return; } follow(job); };
  const ask = () => openPop(`<p class="ed-note">${note()}</p><button type="button" class="btn sm">Опубликовать</button>`, spot(), { cls: 'ed-ask', up: true, mount: (el) => { $('.btn', el).onclick = () => { closePop(); go(); }; } });
  const needKey = (text) => askKey(spot, () => { share(); ask(); }, { note: text, up: true });
  return { follow, start: () => (token() ? ask() : needKey()) };
}
