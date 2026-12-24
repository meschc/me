// files.js — кейс из редактора → файлы репозитория: текст (content/), короткие тексты (i18n/), работа в списке (js/cases.js)
const NAMES = { ru: 'Год', en: 'Year' };
export const readCases = (src) => JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
const HEAD = (src) => src.slice(0, src.indexOf('export const'));

// read(путь) → текст файла в репозитории или null; возвращает { путь: новый текст } — только то, что поменялось
export async function files(st, key, read, today) {
  const id = st.id, isNew = key.startsWith('new-'), out = {};
  const put = (p, was, now) => { if (now !== was) out[p] = now; };
  for (const l of ['ru', 'en']) {
    const s = st[l]; if (!s.title) continue; // перевода нет — сайт покажет русский
    const p = `content/${l}/${id}.md`, was = await read(p), rest = (x) => (x || '').replace(/^<!--[\s\S]*?-->\s*/, '');
    if (!isNew && st.base && was !== null && rest(was) !== rest(st.base[l])) throw new Error('Текст на сайте уже изменился. Открой кейс заново');
    if (rest(was) !== rest(s.body)) put(p, was, ((was || '').match(/^<!--[\s\S]*?-->\s*/)?.[0] || '') + rest(s.body));
    const ip = `i18n/${l}.json`, src = await read(ip), dict = JSON.parse(src), old = dict.works[id] || {};
    const rows = s.rows.filter(([k, v]) => k && v).map(([k, v]) => [k, v]);
    if (s.when) rows.splice(Math.min(s.whenAt ?? rows.length, rows.length), 0, [s.whenKey || NAMES[l], s.when]);
    const next = { ...old, title: s.title, lead: s.lead, desc: s.desc, rows };
    if (!('rows' in old) && !rows.length) delete next.rows;
    if (!('desc' in old) && !s.desc) delete next.desc;
    dict.works[id] = next;
    put(ip, src, `${JSON.stringify(dict, null, 2)}\n`.replace(/\n+$/, src.endsWith('\n') ? '\n' : ''));
  }
  // работа в списке: у новой — все поля, у старой — только то, что поменяли в редакторе
  const cp = 'js/cases.js', src = await read(cp), all = readCases(src), was = st.was || {}, set = {};
  for (const [k, v] of [['kind', st.kind], ['href', st.href], ['logo', st.logo], ['img', st.cover.img]]) if (v && v !== was[k]) set[k] = v;
  if (set.logo) set.logoTile = true;
  if (set.kind) set.archive = set.kind === 'archive';
  if (set.img) set.shots = [set.img, ...(was.shots || []).slice(1)];
  if (isNew) Object.assign(set, { icon: 'layout-grid', case: true });
  if (Object.keys(set).length || Object.keys(out).length) {
    all[id] = { ...all[id], ...set, updated: today };
    put(cp, src, `${HEAD(src)}export const cases = ${JSON.stringify(all, null, 2)};\n`);
  }
  return out;
}
