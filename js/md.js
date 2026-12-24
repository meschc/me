// md.js — маленький Markdown для текстов сайта (content/<язык>/*.md). Понимает:
//   абзацы, **жирный**, *курсив*, [ссылка](/uklad/ "подсказка"), {{переменная}}, списки «- »,
//   ### подзаголовок, ## глава {#id toc="Коротко"} (в кейсе глава = раздел оглавления),
//   ![описание](img/x.webp "подпись в шапке окна") + строка *подпись под кадром* — кадр в рамке браузера,
//   :::compare подпись + строки ![описание](img/было.webp img/стало.webp) — ползунок «было и стало»;
//     вторая строка — те же экраны на телефоне, встают рядом с большим кадром,
//   ![описание](img/x.mp4) — ролик без звука по кругу, постер рядом: img/x.webp,
//   > пометка — серая плашка над текстом («Черновик текста»),
//   блоки, начинающиеся с HTML-тега (кроме строчных: a, span, b…), — как есть (сложные кадры, цифры).
// Каждый блок получает класс bf — так он появляется с анимацией, как остальной сайт.

import { byHref } from './brands.js';
import { cmp, cmpFig } from './ui/cmp.js';
import { clip } from './ui/clip.js';
import { forPhone } from './ui/pic.js';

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
// подпись окна (третий параметр картинки) больше не рисуется плашкой «макета экрана»; края кадра чуть размыты
const shot = (alt, src) => /\.mp4$/.test(src) ? `<div class="shot clip">${clip(src, src.replace(/mp4$/, 'webp'), attr(alt), true)}</div>` : `<div class="shot" data-zoom><img src="${attr(src)}"${forPhone(src)} alt="${attr(alt)}"${first ? '' : ' loading="lazy"'}><span class="edge" aria-hidden="true"></span></div>`;

const review = (who, text, opts) => `<figure class="tg bf"><span class="tg-ava" aria-hidden="true">${/^claude/i.test(who) ? '<img src="img/claude.svg" alt="">' : attr(who.trim()[0] || '')}</span><div class="tg-msg"><b>${inline(who, opts)}</b><p>${inline(text, opts)}</p></div></figure>`;

// «было и стало»: первая строка — большой кадр, вторая (если есть) — телефон
function compare(caption, lines, opts) {
  const pairs = lines.map((l) => l.match(/^!\[([^\]]*)\]\((\S+)\s+(\S+)\)$/)).filter(Boolean)
    .map(([, alt, before, after], i) => cmp({ before, after, alt, labels: opts.cmp, phone: i > 0 }));
  return cmpFig(pairs.length > 1 ? `<div class="cmp-duo">${pairs.join('')}</div>` : pairs.join(''), inline(caption, opts)).replace('cmp-fig', 'fig cmp-fig');
}

function figure(lines, opts) {
  const imgs = [], cap = [];
  for (const l of lines) {
    const m = l.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (m) imgs.push(m.slice(1)); else cap.push(l.replace(/^\*(.*)\*$/, '$1'));
  }
  const out = imgs.map(([a, s]) => shot(a, s));
  first = false;
  return `<figure class="fig bf">${out.length > 1 ? `<div class="duo">${out.join('')}</div>` : out[0]}${cap.length ? `<figcaption>${inline(cap.join(' '), opts)}</figcaption>` : ''}</figure>`;
}

// opts: { chapters: true — раскладывать по главам кейса, vars, link(href, title, text) → html или null }
export function md(src, opts = {}) {
  first = true;
  const blocks = String(src).replace(/\r/g, '').replace(/^<!--[\s\S]*?-->\n*/, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const out = [];
  let open = false;
  const close = () => { if (open) { out.push('</article>'); open = false; } };
  const article = (head = '') => { close(); out.push(`<article class="ch"${head} data-stagger>`); open = true; };
  for (const b of blocks) {
    const lines = b.split('\n');
    const h2 = b.match(/^##\s+(.+?)(?:\s+\{([^}]*)\})?$/);
    if (h2 && opts.chapters) {
      const meta = h2[2] || '', id = meta.match(/#([\w-]+)/)?.[1], toc = meta.match(/toc="([^"]*)"/)?.[1];
      article(`${id ? ` id="${id}"` : ''}${toc || id ? ` data-title="${attr(toc || h2[1])}"` : ''}`);
      out.push(`<h2 class="bf">${inline(h2[1], opts)}</h2>`);
      continue;
    }
    const isCmp = b.startsWith(':::compare'), isFig = isCmp || b.startsWith('![') || b.startsWith('<figure');
    if (opts.chapters && isFig) close();
    else if (opts.chapters && !open) article();
    // отзыв или комментарий — один компонент на весь сайт: «:::review Имя, роль» и текст следующими строками
    if (b.startsWith(':::review ')) { out.push(review(lines[0].slice(10).trim(), lines.slice(1).join(' '), opts)); continue; }
    if (isCmp) { out.push(compare(lines[0].slice(10).trim(), lines.slice(1), opts)); continue; }
    if (b.startsWith('> ')) continue; // пометки-черновики в тексте на сайт не выводятся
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
