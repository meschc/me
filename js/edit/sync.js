// sync.js — черновики на всех устройствах: закрытый репозиторий meschc/drafts, <ключ>.json — поля и текст, files/<отпечаток> — картинки и ролики.
// GitHub принимает запись только поверх той версии, которую мы видели (sha): поправили в другом месте — запись не пройдёт, и выбирает человек.
// localStorage sync:<ключ> = { sha: версия, поверх которой правим, dirty: есть неотправленное, files: { путь: отпечаток } }.
import { call, token, b64, DRAFTS } from './gh.js';
import * as store from './store.js';

const repo = DRAFTS;
const meta = (key) => JSON.parse(localStorage.getItem(`sync:${key}`) || 'null') || { sha: null, dirty: !!store.raw(key), files: {} };
const note = (key, m) => localStorage.setItem(`sync:${key}`, JSON.stringify(m));
export const touch = (key) => note(key, { ...meta(key), dirty: true });
const file = (key) => `/contents/${encodeURIComponent(key)}.json`;
const text = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const mark = async (blob) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].slice(0, 16).map((x) => x.toString(16).padStart(2, '0')).join('');
const read = async (key, signal) => { const r = await call(file(key), { repo, signal }); return r && { sha: r.sha, ...JSON.parse(text(r.content)) }; };

// чужая версия становится местной; сначала картинки, потом текст — оборвалось посередине, старый черновик цел
export async function take(key, far) {
  const m = meta(key), here = await store.paths(key);
  for (const [path, id] of Object.entries(far.files)) {
    if (m.files[path] === id && here.includes(path)) continue;
    const blob = await call(`/contents/files/${id}`, { repo, raw: 'blob' });
    if (!blob) throw new Error('Картинка черновика не нашлась');
    await store.keep(key, path, new Blob([blob], { type: TYPES[path.split('.').pop()] || '' }));
  }
  store.save({ key, st: far.st }); note(key, { sha: far.sha, dirty: false, files: far.files });
}
const TYPES = { webp: 'image/webp', svg: 'image/svg+xml', mp4: 'video/mp4', png: 'image/png', jpg: 'image/jpeg' };

// перед открытием и при возврате на вкладку: true — местный черновик сменился
export async function pull(key) {
  if (!token()) return false;
  const m = meta(key), far = await read(key, AbortSignal.timeout(8000));
  if (!far) { // на другом устройстве опубликовали или удалили
    if (!m.sha) return false;
    if (m.dirty) { note(key, { ...m, sha: null }); return false; }
    await store.drop(key); localStorage.removeItem(`sync:${key}`); return true;
  }
  if (far.sha === m.sha || (m.dirty && store.raw(key))) return false; // правили в обоих местах — решится при отправке
  await take(key, far); return true;
}

let line = Promise.resolve(); // записи идут по одной
const queue = (fn) => (line = line.catch(() => {}).then(fn));
// null — отправлено; иначе версия с другого устройства, которую надо сравнить
export const push = (d) => queue(async () => {
  if (!token() || !meta(d.key).dirty || !store.raw(d.key)) return null;
  const st = store.raw(d.key), files = {};
  for (const [path, url] of Object.entries(d.files)) {
    const blob = await (await fetch(url)).blob(), id = files[path] = await mark(blob);
    if (Object.values(meta(d.key).files).includes(id)) continue;
    if (!await call(`/contents/files/${id}`, { repo, raw: 'blob' })) await call(`/contents/files/${id}`, { repo, method: 'PUT', body: { message: 'Картинка', content: await b64(blob) } });
    const m = meta(d.key); note(d.key, { ...m, files: { ...m.files, [path]: id } });
  }
  const content = await b64(new Blob([JSON.stringify({ at: Date.now(), st: JSON.parse(st), files })]));
  for (let n = 0; ; n++) {
    const { sha } = meta(d.key);
    try {
      const r = await call(file(d.key), { repo, method: 'PUT', body: { message: 'Черновик', content, ...(sha ? { sha } : {}) } });
      note(d.key, { sha: r.content.sha, dirty: store.raw(d.key) !== st, files }); return null;
    } catch (e) {
      if (![409, 422].includes(e.status)) throw e;
      const far = await read(d.key);
      if (far && far.sha !== sha) return far;
      if (n) throw e;
      if (!far) note(d.key, { ...meta(d.key), sha: null });
    }
  }
});
// оставить местную версию: пишем поверх чужой
export const over = (key, far) => note(key, { ...meta(key), sha: far.sha, dirty: true });

export const drop = (key) => queue(async () => {
  const far = token() && await call(file(key), { repo });
  if (far) await call(file(key), { repo, method: 'DELETE', body: { message: 'Черновик убран', sha: far.sha } });
  await store.drop(key); localStorage.removeItem(`sync:${key}`);
});

// все черновики: местные и с других устройств
export async function list() {
  const far = token() ? ((await call('/contents/', { repo, signal: AbortSignal.timeout(8000) })) || []).filter((f) => f.name.endsWith('.json') && f.name !== 'site.json').map((f) => f.name.slice(0, -5)) : [];
  const here = store.drafts().filter((k) => k !== 'site' && (far.includes(k) || !meta(k).sha || meta(k).dirty || !token()));
  const name = (st) => st.ru.title || st.en.title || 'Без названия';
  return Promise.all([...new Set([...here, ...far])].map(async (key) => ({ key, name: name(store.raw(key) ? JSON.parse(store.raw(key)) : (await read(key)).st) })));
}
