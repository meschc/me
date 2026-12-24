// publish.js — публикация: файлы кейса уходят одним коммитом в ветку case/…, дальше .github/workflows/case.yml собирает сайт, проверяет и вливает.
// Черновик после публикации убирается со всех устройств (sync.drop).
import { site } from '../data.js';
import { files, siteFiles } from './files.js';
import { call, b64 } from './gh.js';
import * as sync from './sync.js';

// уменьшенная копия обложки для списков (thumb в data.js): 560 px в ширину
async function small(blob) {
  const im = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = 560; c.height = Math.round(im.height * 560 / im.width);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return new Promise((ok) => c.toBlob(ok, 'image/webp', 0.86));
}

const hollow = (md) => md.trim().split(/^(?=## )/m).find((x) => /^## /.test(x) && !x.trim().includes('\n'))?.match(/^## (.+?)(?: \{|$)/m)?.[1];
export const check = (d) => (!d.st.ru.title ? 'Нет названия' : !d.st.ru.lead ? 'Нет строки о проекте' : !d.st.id ? 'Нет адреса' : !d.st.cover.img ? 'Нет обложки' : hollow(d.st.ru.body) ? `Глава «${hollow(d.st.ru.body)}» пустая` : '');
export async function publish(d) {
  free(); const { st, key } = d, base = (await call('/git/ref/heads/main')).object.sha;
  if (key.startsWith('new-') && await call(`/contents/${st.id}?ref=${base}`)) throw new Error(`Адрес kirmesch.ru/${st.id} занят`);
  const text = await files(st, key, reader(base), new Date().toISOString().slice(0, 10));
  if (!Object.keys(text).length) throw new Error('Изменений нет');
  // картинки — только те, что стоят в кейсе
  const used = JSON.stringify([st.ru.body, st.en.body, st.logo, st.cover.img]), tree = Object.entries(text).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content }));
  const image = async (path, blob) => tree.push({ path, mode: '100644', type: 'blob', sha: (await call('/git/blobs', { method: 'POST', body: { content: await b64(blob), encoding: 'base64' } })).sha });
  for (const [path, url] of Object.entries(d.files)) {
    if (!used.includes(path) && !used.includes(path.replace(/\.webp$/, '.mp4'))) continue;
    const blob = await (await fetch(url)).blob(); await image(path, blob);
    if (path === st.cover.img) await image(path.replace(/^img\//, 'img/t/'), await small(blob));
  }
  return commit({ base, tree, title: `Кейс: ${st.ru.title}`, key, id: st.id });
}
const reader = (base) => (p) => call(`/contents/${p}?ref=${base}`, { raw: true });
const free = () => { if (pending()) throw new Error('Дождись прошлой публикации'); };
export async function publishSite({ st, key }) {
  free(); const base = (await call('/git/ref/heads/main')).object.sha, text = await siteFiles(st, reader(base));
  if (!Object.keys(text).length) throw new Error('Изменений нет');
  return commit({ base, tree: Object.entries(text).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content })), title: 'Правки страниц', key, id: '' });
}
async function commit({ base, tree, title, key, id }) {
  const root = (await call(`/git/commits/${base}`)).tree.sha, made = await call('/git/trees', { method: 'POST', body: { base_tree: root, tree } });
  const commit = await call('/git/commits', { method: 'POST', body: { message: title, tree: made.sha, parents: [base] } });
  await call('/git/refs', { method: 'POST', body: { ref: `refs/heads/case/${id || key}-${Date.now().toString(36)}`, sha: commit.sha } });
  const job = { key, id, sha: commit.sha, from: site.version, at: Date.now() };
  localStorage.setItem('publishing', JSON.stringify(job));
  return job;
}
export const pending = () => { const job = JSON.parse(localStorage.getItem('publishing') || 'null'); return job && Date.now() - job.at < 20 * 60000 ? job : null; };
// ждём проверку, потом саму страницу: готово, когда на сайте сменилась версия
export async function watch(job, every = 10000) {
  const stop = () => localStorage.removeItem('publishing');
  for (;;) {
    if (Date.now() - job.at > 20 * 60000) { stop(); throw new Error('Публикация идёт слишком долго'); }
    const runs = (await call(`/commits/${job.sha}/check-runs`).catch(() => null))?.check_runs || [], run = runs.find((r) => r.name === 'case');
    if (run?.status === 'completed' && run.conclusion !== 'success') { stop(); throw Object.assign(new Error('Проверка сайта не прошла'), { url: run.html_url }); }
    if (run?.conclusion === 'success') {
      const v = (await (await fetch(`/js/data.js?${Date.now()}`, { cache: 'no-store' })).text()).match(/version: '([\d.]+)'/)?.[1];
      if (v && v !== job.from) { stop(); await sync.drop(job.key); return `/${job.id}/`; }
    }
    await new Promise((ok) => setTimeout(ok, every));
  }
}
