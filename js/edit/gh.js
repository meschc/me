// gh.js — GitHub из браузера. Ключ (fine-grained, только Contents, репозитории meschc/me и meschc/drafts)
// лежит в localStorage этого браузера и уходит только на api.github.com.
export const SITE = 'me', DRAFTS = 'drafts';
export const KEY_URL = 'https://github.com/settings/personal-access-tokens/new?name=kirmesch.ru&target_name=meschc&expires_in=366&contents=write';
export const token = () => localStorage.getItem('gh-key');
const fail = (text, status) => Object.assign(new Error(text), { status });
export const call = async (path, { method = 'GET', body, key = token(), raw, repo = SITE, signal } = {}) => {
  const r = await fetch(`https://api.github.com/repos/meschc/${repo}${path}`, { method, signal, cache: 'no-store', headers: { Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', ...(key ? { Authorization: `Bearer ${key}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (r.status === 404 && method === 'GET') return null;
  if (r.status === 401) { localStorage.removeItem('gh-key'); throw fail('Ключ GitHub не подошёл или закончился', 401); }
  if (!r.ok) throw fail(r.status === 403 || r.status === 404 ? `У ключа нет доступа на запись в meschc/${repo}` : `GitHub ответил ошибкой ${r.status}`, r.status);
  return raw === 'blob' ? r.blob() : raw ? r.text() : r.json();
};
export async function saveToken(key) {
  for (const repo of [SITE, DRAFTS]) if (!(await call('', { key, repo }))?.permissions?.push) throw fail(`У ключа нет доступа к meschc/${repo}`, 403);
  localStorage.setItem('gh-key', key);
}
// один коммит в новую ветку case/<имя>-<время>: дальше .github/workflows/case.yml. Кейсы, страницы и книги библиотеки
export async function pushCase({ base, tree, title, name }) {
  const root = (await call(`/git/commits/${base}`)).tree.sha, made = await call('/git/trees', { method: 'POST', body: { base_tree: root, tree } });
  const commit = await call('/git/commits', { method: 'POST', body: { message: title, tree: made.sha, parents: [base] } });
  await call('/git/refs', { method: 'POST', body: { ref: `refs/heads/case/${name}-${Date.now().toString(36)}`, sha: commit.sha } });
  return commit.sha;
}
export const b64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
