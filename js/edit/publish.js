// publish.js — публикация: файлы кейса уходят одним коммитом в ветку case/…, дальше .github/workflows/case.yml собирает сайт, проверяет и вливает.
// Ключ GitHub (fine-grained, только meschc/me, только Contents) лежит в localStorage этого браузера и уходит только на api.github.com.
import { site } from '../data.js';
import { files } from './files.js';
import * as store from './store.js';

const API = 'https://api.github.com/repos/meschc/me';
export const KEY_URL = 'https://github.com/settings/personal-access-tokens/new?name=kirmesch.ru&target_name=meschc&expires_in=366&contents=write';
export const token = () => localStorage.getItem('gh-key');
const call = async (path, { method = 'GET', body, key = token(), raw } = {}) => {
  const r = await fetch(API + path, { method, cache: 'no-store', headers: { Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(key ? { Authorization: `Bearer ${key}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (r.status === 404 && method === 'GET') return null;
  if (r.status === 401) { localStorage.removeItem('gh-key'); throw new Error('Ключ GitHub не подошёл или закончился'); }
  if (!r.ok) throw new Error(r.status === 403 ? 'У ключа нет доступа на запись' : `GitHub ответил ошибкой ${r.status}`);
  return raw ? r.text() : r.json();
};
export async function saveToken(key) {
  const repo = await call('', { key });
  if (!repo?.permissions?.push) throw new Error('У ключа нет доступа на запись');
  localStorage.setItem('gh-key', key);
}
const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
// уменьшенная копия обложки для списков (thumb в data.js): 560 px в ширину
async function small(blob) {
  const im = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = 560; c.height = Math.round(im.height * 560 / im.width);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return new Promise((ok) => c.toBlob(ok, 'image/webp', 0.86));
}

const hollow = (md) => md.trim().split(/^(?=## )/m).find((x) => /^## /.test(x) && !x.trim().includes('\n'))?.match(/^## (.+?)(?: \{|$)/m)?.[1];
export const check = (d) => (!d.st.ru.title ? 'Нет названия' : !d.st.ru.lead ? 'Нет строки о проекте' : !d.st.id ? 'Нет адреса' : !d.st.cover.img ? 'Нет обложки' : hollow(d.st.ru.body) ? `Глава «${hollow(d.st.ru.body)}» пустая` : '');
export async function publish(d) {
  const { st, key } = d, base = (await call('/git/ref/heads/main')).object.sha;
  if (key.startsWith('new-') && await call(`/contents/${st.id}?ref=${base}`)) throw new Error(`Адрес kirmesch.ru/${st.id} занят`);
  const read = (p) => call(`/contents/${p}?ref=${base}`, { raw: true });
  const text = await files(st, key, read, new Date().toISOString().slice(0, 10));
  if (!Object.keys(text).length) throw new Error('Изменений нет');
  // картинки — только те, что стоят в кейсе
  const used = JSON.stringify([st.ru.body, st.en.body, st.logo, st.cover.img]), tree = Object.entries(text).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content }));
  const image = async (path, blob) => tree.push({ path, mode: '100644', type: 'blob', sha: (await call('/git/blobs', { method: 'POST', body: { content: await b64(blob), encoding: 'base64' } })).sha });
  for (const [path, url] of Object.entries(d.files)) {
    if (!used.includes(path) && !used.includes(path.replace(/\.webp$/, '.mp4'))) continue;
    const blob = await (await fetch(url)).blob(); await image(path, blob);
    if (path === st.cover.img) await image(path.replace(/^img\//, 'img/t/'), await small(blob));
  }
  const root = (await call(`/git/commits/${base}`)).tree.sha, made = await call('/git/trees', { method: 'POST', body: { base_tree: root, tree } });
  const commit = await call('/git/commits', { method: 'POST', body: { message: `Кейс: ${st.ru.title}`, tree: made.sha, parents: [base] } });
  await call('/git/refs', { method: 'POST', body: { ref: `refs/heads/case/${st.id}-${Date.now().toString(36)}`, sha: commit.sha } });
  const job = { key, id: st.id, sha: commit.sha, from: site.version, at: Date.now() };
  localStorage.setItem('publishing', JSON.stringify(job));
  return job;
}
export const pending = () => JSON.parse(localStorage.getItem('publishing') || 'null');
// ждём проверку, потом саму страницу: готово, когда на сайте сменилась версия
export async function watch(job, every = 10000) {
  const stop = () => localStorage.removeItem('publishing');
  for (;;) {
    if (Date.now() - job.at > 20 * 60000) { stop(); throw new Error('Публикация идёт слишком долго'); }
    const runs = (await call(`/commits/${job.sha}/check-runs`).catch(() => null))?.check_runs || [], run = runs.find((r) => r.name === 'case');
    if (run?.status === 'completed' && run.conclusion !== 'success') { stop(); throw Object.assign(new Error('Проверка сайта не прошла'), { url: run.html_url }); }
    if (run?.conclusion === 'success') {
      const v = (await (await fetch(`/js/data.js?${Date.now()}`, { cache: 'no-store' })).text()).match(/version: '([\d.]+)'/)?.[1];
      if (v && v !== job.from) { stop(); await store.drop(job.key); return `/${job.id}/`; }
    }
    await new Promise((ok) => setTimeout(ok, every));
  }
}
