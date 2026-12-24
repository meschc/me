// doc.js — текст кейса туда и обратно: Markdown сайта (content/README.md) ⇄ документ редактора.
// Разбивка на блоки та же, что в js/md.js. Блок, который редактор не знает, хранится как есть (kind: 'raw').
const FIG = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;
const CMP = /^!\[([^\]]*)\]\((\S+)\s+(\S+)\)$/;
const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const USUAL = { проблема: 'problem', решение: 'solution', итог: 'result', процесс: 'process', задача: 'task', 'что дальше': 'next' };
export const slug = (s) => USUAL[s.trim().toLowerCase()] || s.toLowerCase().replace(/[а-яё]/g, (c) => RU[c] ?? '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');

/* ---------- строка ---------- */
const TOK = /(<(span|a|b|i|em|strong)\b[^>]*>[\s\S]*?<\/\2>|<(?:img|br)\b[^>]*>)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|\*\*(.+?)\*\*|(?<=^|[\s(«])\*(?!\s)(.+?)\*(?=[\s.,:;!?)»]|$)/g;
export function inlineIn(s, marks = []) {
  const out = [], push = (t) => t && out.push({ type: 'text', text: t, ...(marks.length ? { marks } : {}) });
  let at = 0;
  for (const m of s.matchAll(TOK)) {
    push(s.slice(at, m.index)); at = m.index + m[0].length;
    if (m[1]) out.push({ type: 'html', attrs: { src: m[1] }, ...(marks.length ? { marks } : {}) });
    else if (m[3]) out.push(...inlineIn(m[3], [...marks, { type: 'ln', attrs: { href: m[4], note: m[5] || '' } }]));
    else if (m[6]) out.push(...inlineIn(m[6], [...marks, { type: 'bold' }]));
    else out.push(...inlineIn(m[7], [...marks, { type: 'italic' }]));
  }
  push(s.slice(at));
  return out;
}
const has = (n, t) => n.marks?.find((m) => m.type === t);
// пробелы по краям выносим из звёздочек: «** слово**» сайт не поймёт
const wrap = (s, w) => { const [, a, b, c] = s.match(/^(\s*)([\s\S]*?)(\s*)$/); return b ? a + w + b + w + c : s; };
export function inlineOut(nodes = []) {
  let out = '';
  for (let i = 0; i < nodes.length;) {
    const l = has(nodes[i], 'ln'), key = l && JSON.stringify(l.attrs);
    let run = '';
    do {
      const n = nodes[i]; let s = n.type === 'text' ? n.text : n.type === 'html' ? n.attrs.src : ' ';
      if (has(n, 'italic')) s = wrap(s, '*');
      if (has(n, 'bold')) s = wrap(s, '**');
      run += s; i++;
    } while (l && i < nodes.length && JSON.stringify(has(nodes[i], 'ln')?.attrs) === key);
    out += l ? `[${run}](${l.attrs.href}${l.attrs.note ? ` "${l.attrs.note}"` : ''})` : run;
  }
  return out.replace(/\s*\n\s*/g, ' ');
}

/* ---------- блоки ---------- */
const block = (kind, d) => ({ type: 'media', attrs: { kind, d } });
const para = (s) => ({ type: 'paragraph', ...(s ? { content: inlineIn(s) } : {}) });
export function parse(src) {
  const list = String(src).replace(/\r/g, '').replace(/^<!--[\s\S]*?-->\n*/, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const content = list.map((b) => {
    const lines = b.split('\n'), h2 = b.match(/^##\s+(.+?)(?:\s+\{([^}]*)\})?$/);
    if (h2) return { type: 'chapter', attrs: { id: h2[2]?.match(/#([\w-]+)/)?.[1] || '', toc: h2[2]?.match(/toc="([^"]*)"/)?.[1] || '' }, content: inlineIn(h2[1]) };
    if (b.startsWith('### ')) return { type: 'sub', content: inlineIn(b.slice(4)) };
    if (b.startsWith(':::review ')) return block('review', { who: lines[0].slice(10).trim(), text: lines.slice(1).join(' ') });
    if (b.startsWith(':::compare')) return block('compare', { cap: lines[0].slice(10).trim(), items: lines.slice(1).map((l) => l.match(CMP)).filter(Boolean).map(([, alt, before, after]) => ({ alt, before, after })) });
    if (b.startsWith('![')) {
      const items = [], cap = [];
      for (const l of lines) { const m = l.match(FIG); if (m) items.push({ alt: m[1], src: m[2], note: m[3] || '' }); else cap.push(l.replace(/^\*(.*)\*$/, '$1')); }
      return items.length ? block('shot', { items, cap: cap.join(' ') }) : block('raw', { src: b });
    }
    if (/^<div class="facts/.test(b)) return block('facts', { items: [...b.matchAll(/<div><b>([\s\S]*?)<\/b><span>([\s\S]*?)<\/span><\/div>/g)].map(([, n, t]) => ({ n, t })) });
    if (b.startsWith('> ') || /^<(?!(a|span|strong|em|b|i|img|br)[\s>])/.test(b)) return block('raw', { src: b });
    if (lines.every((l) => /^- /.test(l))) return { type: 'bulletList', content: lines.map((l) => ({ type: 'listItem', content: [para(l.slice(2))] })) };
    return para(lines.join(' '));
  });
  // под заголовком без текста стоит пустая строка: в неё сразу пишут
  const full = content.flatMap((n, i) => (n.type === 'chapter' && (content[i + 1]?.type ?? 'chapter') === 'chapter' ? [n, para('')] : [n]));
  return { type: 'doc', content: full.length ? full : [para('')] };
}

export const blockMd = (kind, d) => ({
  raw: () => d.src,
  review: () => `:::review ${d.who}\n${d.text}`,
  compare: () => `:::compare${d.cap ? ` ${d.cap}` : ''}\n${d.items.map((i) => `![${i.alt}](${i.before} ${i.after})`).join('\n')}`,
  shot: () => d.items.map((i) => `![${i.alt}](${i.src}${i.note ? ` "${i.note}"` : ''})`).join('\n') + (d.cap ? `\n*${d.cap}*` : ''),
  facts: () => `<div class="facts bf">\n${d.items.map((i) => `<div><b>${i.n}</b><span>${i.t}</span></div>`).join('\n')}\n</div>`,
}[kind]());
// пустой блок (картинку ещё не выбрали, цифры не вписали) в кейс не попадает
export const empty = (kind, d) => ({ raw: () => !d.src, review: () => !d.text, compare: () => !d.items.every((i) => i.before && i.after), shot: () => !d.items.every((i) => i.src), facts: () => !d.items.some((i) => i.n) }[kind]());

// якорь главы: свой или из заголовка; одинаковые получают номер
export function anchors(chapters) {
  const seen = {};
  return chapters.map(({ id, title }) => { const a = id || slug(title) || 'chapter'; seen[a] = (seen[a] || 0) + 1; return seen[a] > 1 ? `${a}-${seen[a]}` : a; });
}
const textOf = (n) => (n.content || []).map((c) => c.text || '').join('');
export function serialize(doc) {
  const ids = anchors(doc.content.filter((n) => n.type === 'chapter').map((n) => ({ id: n.attrs.id, title: textOf(n) })));
  let c = 0;
  return doc.content.map((n) => {
    if (n.type === 'chapter') { const id = ids[c++], s = inlineOut(n.content); return s && `## ${s} {#${id}${n.attrs.toc ? ` toc="${n.attrs.toc}"` : ''}}`; }
    if (n.type === 'sub') { const s = inlineOut(n.content); return s && `### ${s}`; }
    if (n.type === 'bulletList') return n.content.map((li) => `- ${li.content.map((p) => inlineOut(p.content)).join(' ')}`).join('\n');
    if (n.type === 'media') return empty(n.attrs.kind, n.attrs.d) ? '' : blockMd(n.attrs.kind, n.attrs.d);
    return inlineOut(n.content).trim();
  }).filter(Boolean).join('\n\n') + '\n';
}
