// md.js — маленький Markdown для текстов сайта (content/<язык>/*.md). Понимает:
//   абзацы, **жирный**, *курсив*, [ссылка](/uklad/ "подсказка"), {{переменная}}, списки «- »,
//   ### подзаголовок, ## глава {#id toc="Коротко"} (в кейсе глава = раздел оглавления),
//   ![описание](img/x.webp "подпись в шапке окна") + строка *подпись под кадром* — кадр в рамке браузера,
//   > пометка — серая плашка над текстом («Черновик текста»),
//   блоки, начинающиеся с HTML-тега (кроме строчных: a, span, b…), — как есть (сложные кадры, цифры).
// Каждый блок получает класс bf — так он появляется с анимацией, как остальной сайт.

import { byHref } from './brands.js';

const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

export function inline(s, opts = {}) {
  return s
    .replace(/\{\{(\w+)\}\}/g, (m, k) => (opts.vars && k in opts.vars ? opts.vars[k] : m))
    .replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g, (m, txt, href, title) =>
      opts.link?.(href, title, txt) ?? (/^https?:/.test(href)
        ? `<a class="ln" href="${attr(href)}" target="_blank" rel="noopener"${title ? ` title="${attr(title)}"` : ''}>${byHref(href)}${txt}</a>`
        : `<a class="ln" href="${attr(href)}"${title ? ` title="${attr(title)}"` : ''}>${txt}</a>`))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(«])\*(?!\s)(.+?)\*(?=[\s.,:;!?)»]|$)/g, '$1<em>$2</em>');
}

let first;
const shot = (alt, src, bar) => `<div class="shot" data-zoom>${bar ? `<div class="barx"><i></i><i></i><i></i><span>${bar}</span></div>` : ''}<img src="${attr(src)}" alt="${attr(alt)}"${first ? '' : ' loading="lazy"'}></div>`;

function figure(lines, opts) {
  const imgs = [], cap = [];
  for (const l of lines) {
    const m = l.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (m) imgs.push(m.slice(1)); else cap.push(l.replace(/^\*(.*)\*$/, '$1'));
  }
  const out = imgs.map(([a, s, b]) => shot(a, s, b && inline(b, opts)));
  first = false;
  return `<figure class="fig bf">${out.length > 1 ? `<div class="duo">${out.join('')}</div>` : out[0]}${cap.length ? `<figcaption>${inline(cap.join(' '), opts)}</figcaption>` : ''}</figure>`;
}

// opts: { chapters: true — раскладывать по главам кейса, vars, link(href, title, text) → html или null }
export function md(src, opts = {}) {
  first = true;
  const blocks = String(src).replace(/\r/g, '').replace(/^<!--[\s\S]*?-->\n*/, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const out = [];
  let open = false, n = 0;
  const close = () => { if (open) { out.push('</article>'); open = false; } };
  const article = (head = '') => { close(); out.push(`<article class="ch"${head} data-stagger>`); open = true; };
  for (const b of blocks) {
    const lines = b.split('\n');
    const h2 = b.match(/^##\s+(.+?)(?:\s+\{([^}]*)\})?$/);
    if (h2 && opts.chapters) {
      const meta = h2[2] || '', id = meta.match(/#([\w-]+)/)?.[1], toc = meta.match(/toc="([^"]*)"/)?.[1];
      article(`${id ? ` id="${id}"` : ''}${toc || id ? ` data-title="${attr(toc || h2[1])}"` : ''}`);
      out.push(`<h2 class="bf"><em>${String(++n).padStart(2, '0')}</em>${inline(h2[1], opts)}</h2>`);
      continue;
    }
    const isFig = b.startsWith('![') || b.startsWith('<figure');
    if (opts.chapters && isFig) close();
    else if (opts.chapters && !open) article();
    if (b.startsWith('> ')) { out.push(`<span class="draft bf">${inline(b.slice(2), opts)}</span>`); continue; }
    if (/^<(?!(a|span|strong|em|b|i|img|br)[\s>])/.test(b)) { out.push(b); if (isFig) first = false; continue; }
    if (isFig) { out.push(figure(lines, opts)); continue; }
    if (h2) { out.push(`<h2 class="bf">${inline(h2[1], opts)}</h2>`); continue; }
    if (b.startsWith('### ')) { out.push(`<h3 class="bf">${inline(b.slice(4), opts)}</h3>`); continue; }
    if (lines.every((l) => /^- /.test(l))) { out.push(`<ul class="bf">${lines.map((l) => `<li>${inline(l.slice(2), opts)}</li>`).join('')}</ul>`); continue; }
    out.push(`<p class="bf">${inline(lines.join(' '), opts)}</p>`);
  }
  close();
  return out.join('\n');
}
