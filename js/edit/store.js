// store.js — черновики редактора: поля и текст в localStorage, картинки в IndexedDB. Ключ — id кейса или «new-…».
import { page } from '../i18n.js';
import { workById } from '../data.js';

const db = new Promise((ok, no) => { const r = indexedDB.open('edit', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = (mode, fn) => db.then((d) => new Promise((ok, no) => { const r = fn(d.transaction('files', mode).objectStore('files')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));

export const drafts = () => Object.keys(localStorage).filter((k) => k.startsWith('draft:')).map((k) => k.slice(6));
const DATE = /^(Год|Период|Year|Period)$/;
const LANGS = ['ru', 'en'];
const fresh = {
  ru: { title: '', lead: '', when: String(new Date().getFullYear()), desc: '', rows: [['Роль', ''], ['Работа', ''], ['Стек', '']], body: '## Проблема {#problem}\n\n## Решение {#solution}\n\n## Итог {#result}\n' },
  en: { title: '', lead: '', when: String(new Date().getFullYear()), desc: '', rows: [['Role', ''], ['Work', ''], ['Stack', '']], body: '## Problem {#problem}\n\n## Solution {#solution}\n\n## Result {#result}\n' },
};

// кейс с сайта → поля редактора
async function fromSite(id) {
  const w = workById(id), st = { id, kind: w.kind, href: w.href || '', logo: w.logo || '', cover: { img: w.img, src: w.img, frame: 'full' }, base: {}, was: { kind: w.kind, href: w.href, logo: w.logo, img: w.img, shots: w.shots } };
  for (const l of LANGS) {
    const d = (await (await fetch(`/i18n/${l}.json`)).json()).works[id] || {}, r = await fetch(`/content/${l}/${id}.md`);
    const rows = d.rows || [], when = rows.find(([k]) => DATE.test(k));
    st[l] = { title: d.title || '', lead: d.lead || '', desc: d.desc || '', when: when?.[1] || '', whenKey: when?.[0], whenAt: Math.max(0, rows.indexOf(when)), rows: rows.filter((x) => x !== when), body: r.ok ? await r.text() : '' };
    st.base[l] = st[l].body;
  }
  return st;
}
export async function open(key) {
  const saved = localStorage.getItem(`draft:${key}`);
  const st = saved ? JSON.parse(saved) : key.startsWith('new-') ? { id: '', kind: 'lab', href: '', logo: '', cover: {}, ...structuredClone(fresh) } : await fromSite(key);
  const files = {};
  for (const k of await tx('readonly', (s) => s.getAllKeys())) if (k.startsWith(`${key}|`)) { const b = await tx('readonly', (s) => s.get(k)); files[k.slice(key.length + 1)] = URL.createObjectURL(b); }
  return { key, st, files };
}
export const raw = (key) => localStorage.getItem(`draft:${key}`);
export const save = ({ key, st }) => localStorage.setItem(`draft:${key}`, JSON.stringify(st));
export async function drop(key) {
  localStorage.removeItem(`draft:${key}`);
  for (const k of await tx('readonly', (s) => s.getAllKeys())) if (k.startsWith(`${key}|`)) await tx('readwrite', (s) => s.delete(k));
}
export const paths = async (key) => (await tx('readonly', (s) => s.getAllKeys())).filter((k) => k.startsWith(`${key}|`)).map((k) => k.slice(key.length + 1));
export const keep = (key, path, blob) => tx('readwrite', (s) => s.put(blob, `${key}|${path}`));
export async function put(d, path, blob) { await keep(d.key, path, blob); return (d.files[path] = URL.createObjectURL(blob)); }

const load = (u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
const webp = (el, w, h) => new Promise((ok) => { const c = document.createElement('canvas'), k = Math.min(1, 1600 / w); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(el, 0, 0, c.width, c.height); c.toBlob(ok, 'image/webp', 0.9); });
// файл с компьютера: картинка сжимается в webp до 1600 px, svg и ролик остаются как есть, у ролика снимается постер
export async function add(d, file) {
  const base = file.name.replace(/\.\w+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'kadr';
  // имя не должно совпасть с файлом, который уже есть на сайте
  const name = async (ext) => { let n = 1, p; do { p = `img/${d.st.id || d.key}/${base}${n > 1 ? `-${n}` : ''}.${ext}`; n++; } while (d.files[p] || (await fetch(`/${p}`, { method: 'HEAD' })).ok); return p; };
  if (/svg/.test(file.type)) { const p = await name('svg'); await put(d, p, file); return p; }
  if (/^video\//.test(file.type)) {
    const p = await name('mp4'), v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(file);
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; });
    await put(d, p, file); await put(d, p.replace(/mp4$/, 'webp'), await webp(v, v.videoWidth, v.videoHeight)); return p;
  }
  const u = URL.createObjectURL(file), im = await load(u), p = await name('webp');
  await put(d, p, await webp(im, im.naturalWidth, im.naturalHeight)); URL.revokeObjectURL(u);
  return p;
}
export const pickFile = (accept = 'image/*,video/mp4') => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => ok(i.files[0]); i.oncancel = () => ok(null); i.click(); });
