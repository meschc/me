// text.js — тело кейса: Tiptap, где каждый блок рисует код сайта (js/md.js), а подписи и цифры правятся прямо в нём
import { Editor, Node, Mark, Extension, mergeAttributes, StarterKit, Placeholder, Plugin, NodeSelection, Decoration, DecorationSet } from '../vendor/editor.js';
import { md, inline } from '../md.js';
import { mdOpts, ico } from '../views/parts.js';
import { icon } from '../icons.js';
import { workById, thumb } from '../data.js';
import { byHref } from '../brands.js';
import { ei } from './icons.js';
import { parse, serialize, blockMd, anchors } from './doc.js';
import { add, pickFile } from './store.js';

export const BLOCKS = [
  ['chapter', 'Глава', 'heading'], ['sub', 'Подзаголовок', 'type'], ['paragraph', 'Текст', 'pencil'], ['list', 'Список', 'list'],
  ['shot', 'Кадр или ролик', 'image'], ['pair', 'Два кадра', 'columns-2'], ['compare', 'Было и стало', 'cmp'], ['review', 'Отзыв', 'quote'], ['facts', 'Цифры', 'chart-no-axes-column'],
];
const shot = () => ({ alt: '', src: '', note: '' });
const NEW = {
  chapter: () => ({ type: 'chapter' }), sub: () => ({ type: 'sub' }), paragraph: () => ({ type: 'paragraph' }),
  list: () => ({ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] }),
  shot: () => ({ type: 'media', attrs: { kind: 'shot', d: { items: [shot()], cap: '' } } }),
  pair: () => ({ type: 'media', attrs: { kind: 'shot', d: { items: [shot(), shot()], cap: '' } } }),
  compare: () => ({ type: 'media', attrs: { kind: 'compare', d: { items: [{ alt: '', before: '', after: '' }], cap: '' } } }),
  review: () => ({ type: 'media', attrs: { kind: 'review', d: { who: '', text: '' } } }),
  facts: () => ({ type: 'media', attrs: { kind: 'facts', d: { items: [{ n: '', t: '' }, { n: '', t: '' }, { n: '', t: '' }] } } }),
};

// значок перед ссылкой — как на сайте: своя работа, известный сервис, иначе первая буква адреса
export const linkIcon = (href) => {
  const w = workById(href.match(/^\/([\w-]+)\/$/)?.[1]);
  if (w) return ico(w.logoTile ? w.logo : icon(w.icon, 'ico ic'));
  if (!/^https?:/.test(href)) return '';
  return byHref(href) || `<i class="ed-fav">${(href.match(/^https?:\/\/(?:www\.)?(.)/)?.[1] || '').toUpperCase()}</i>`;
};

const Chapter = Node.create({
  name: 'chapter', group: 'block', content: 'inline*', defining: true, marks: '',
  addAttributes: () => ({ id: { default: '', renderHTML: (a) => (a.id ? { 'data-id': a.id } : {}) }, toc: { default: '', rendered: false } }),
  parseHTML: () => [{ tag: 'h2' }, { tag: 'h1' }], renderHTML: ({ HTMLAttributes }) => ['h2', mergeAttributes(HTMLAttributes), 0],
  addKeyboardShortcuts() { return { Enter: () => this.editor.isActive('chapter') && this.editor.chain().splitBlock().setNode('paragraph').run() }; },
});
const Sub = Node.create({ name: 'sub', group: 'block', content: 'inline*', defining: true, parseHTML: () => [{ tag: 'h3' }, { tag: 'h4' }], renderHTML: () => ['h3', 0],
  addKeyboardShortcuts() { return { Enter: () => this.editor.isActive('sub') && this.editor.chain().splitBlock().setNode('paragraph').run() }; } });
const Html = Node.create({ name: 'html', group: 'inline', inline: true, atom: true, addAttributes: () => ({ src: { default: '' } }), renderHTML: () => ['span'],
  addNodeView: () => ({ node }) => { const dom = document.createElement('span'); dom.innerHTML = node.attrs.src; return { dom }; } });
const Ln = Mark.create({ name: 'ln', inclusive: false, addAttributes: () => ({ href: { default: '' }, note: { default: '', rendered: false } }),
  parseHTML: () => [{ tag: 'a[href]', getAttrs: (a) => ({ href: a.getAttribute('href'), note: a.dataset.own || '' }) }], // data-own — своя подпись ссылки: браузер перечитывает её при правке рядом
  renderHTML: ({ HTMLAttributes: a, mark }) => { const own = mark.attrs.note, w = workById(a.href.match(/^\/([\w-]+)\/$/)?.[1]); return ['a', { class: 'ln', href: a.href, ...(/^https?:/.test(a.href) ? { target: '_blank', rel: 'noopener' } : {}), ...(w?.img ? { 'data-peek': thumb(w.img), 'data-note': own || `${w.title} · ${w.lead}` } : {}), ...(own ? { 'data-own': own } : {}) }, 0]; } });
// значки ссылок рисуются рядом с текстом и в сам текст не попадают
const LinkIcons = Extension.create({ name: 'linkIcons', addProseMirrorPlugins: () => [new Plugin({ props: { decorations: (s) => {
  const out = []; let last = null;
  s.doc.descendants((n, pos) => { if (!n.isText) { if (!n.isInline) last = null; return; } const m = n.marks.find((x) => x.type.name === 'ln'); if (m && !(last && m.eq(last))) { const el = linkIcon(m.attrs.href); if (el) out.push(Decoration.widget(pos, () => { const i = document.createElement('span'); i.className = 'ed-li'; i.innerHTML = el; return i; }, { side: 1, marks: [m], key: m.attrs.href })); } last = m; });
  // якоря глав: по ним прокручивает оглавление
  const heads = []; s.doc.forEach((n, pos) => { if (n.type.name === 'chapter') heads.push({ pos, end: pos + n.nodeSize, id: n.attrs.id, title: n.textContent }); });
  anchors(heads).forEach((id, i) => out.push(Decoration.node(heads[i].pos, heads[i].end, { id })));
  return DecorationSet.create(s.doc, out);
} } })] });

const field = (el, value, ph, on) => {
  el.contentEditable = 'plaintext-only'; el.classList.add('ed-f'); el.dataset.ph = ph; el.spellcheck = true;
  const show = () => { el.innerHTML = value ? inline(value, mdOpts(true)) : ''; };
  show();
  el.addEventListener('focus', () => { el.textContent = value; });
  el.addEventListener('blur', show);
  el.addEventListener('input', () => { value = el.textContent.replace(/\n/g, ' ').trim(); on(value); });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
};

const Block = (draft) => Node.create({
  name: 'media', group: 'block', atom: true, selectable: true, draggable: true,
  addAttributes: () => ({ kind: { default: 'raw' }, d: { default: {} } }),
  renderHTML: () => ['div'],
  addNodeView: () => ({ node, editor, getPos }) => {
    const dom = document.createElement('div'); dom.className = 'ed-b';
    let self = false, d;
    const set = (nd, redraw) => { d = nd; self = !redraw; const tr = editor.state.tr.setNodeMarkup(getPos(), undefined, { kind: node.attrs.kind, d: nd }); editor.view.dispatch(tr); self = false; };
    const url = (p) => draft.files[p] || (/^(img|assets)\//.test(p) ? `/${p}` : p);
    const setItem = (i, p, redraw) => set({ ...d, items: d.items.map((x, k) => (k === i ? { ...x, ...p } : x)) }, redraw);
    const fill = async (i, key, file) => { if (file) setItem(i, { [key]: await add(draft, file) }, true); };
    // место для картинки: клик или перетаскивание; у готового кадра — кнопка «Заменить»
    const slot = (host, i, key, has, label) => {
      const accept = key === 'src' ? undefined : 'image/*';
      const b = document.createElement('button'); b.type = 'button'; b.className = has ? 'btn ghost sm ed-swap' : 'ed-slot'; b.innerHTML = has ? 'Заменить' : `${ei('image')}<span>${label}</span>`;
      b.onclick = async (e) => { e.preventDefault(); e.stopPropagation(); fill(i, key, await pickFile(accept)); };
      host.addEventListener('dragover', (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); e.stopPropagation(); host.classList.add('over'); } });
      host.addEventListener('dragleave', () => host.classList.remove('over'));
      host.addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); e.stopPropagation(); host.classList.remove('over'); fill(i, key, e.dataTransfer.files[0]); });
      host.append(b);
    };
    const draw = () => {
      const kind = node.attrs.kind; d = node.attrs.d; dom.dataset.kind = kind;
      const PX = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
      const v = kind === 'shot' ? { ...d, cap: d.cap || ' ', items: d.items.map((i) => ({ ...i, src: i.src || PX })) }
        : kind === 'compare' ? { ...d, cap: d.cap || '\u200b', items: d.items.map((i) => ({ ...i, before: i.before || PX, after: i.after || PX })) }
          : kind === 'review' ? { who: d.who || ' ', text: d.text || ' ' } : d;
      dom.innerHTML = md(blockMd(kind, v), mdOpts(true));
      dom.querySelectorAll('[data-zoom]').forEach((x) => x.removeAttribute('data-zoom'));
      dom.querySelectorAll('img,video').forEach((x) => { for (const a of ['src', 'poster', 'data-src']) if (x.hasAttribute(a)) x.setAttribute(a, url(x.getAttribute(a))); x.draggable = false; });
      dom.querySelectorAll('.bf').forEach((x) => x.classList.remove('bf'));
      dom.querySelectorAll('video').forEach((x) => { x.src = x.dataset.src; x.removeAttribute('data-clip'); x.play().catch(() => {}); });
      dom.querySelectorAll('.clip-b').forEach((x) => x.remove());
      const cap = () => { let c = dom.querySelector('figcaption'); if (!c) { c = document.createElement('figcaption'); dom.querySelector('figure').append(c); } field(c, d.cap, 'Подпись', (s) => set({ ...d, cap: s })); };
      if (kind === 'shot') { dom.querySelectorAll('.shot').forEach((s, i) => { const has = !!d.items[i].src; s.classList.toggle('blank', !has); slot(s, i, 'src', has, 'Картинка или ролик'); }); cap(); }
      if (kind === 'compare') { d.items.forEach((it, i) => { const c = dom.querySelectorAll('.cmp')[i]; if (it.before && it.after) { slot(c, i, 'after', true); return; }
        const two = document.createElement('div'); two.className = 'duo eq'; ['before', 'after'].forEach((k) => { const s = document.createElement('div'); s.className = `shot${it[k] ? '' : ' blank'}`; if (it[k]) s.innerHTML = `<img src="${url(it[k])}" alt="">`; slot(s, i, k, !!it[k], k === 'before' ? 'Было' : 'Стало'); two.append(s); }); c.replaceWith(two); }); cap(); }
      if (kind === 'review') { field(dom.querySelector('.tg-msg b'), d.who, 'Имя, роль', (s) => set({ ...d, who: s })); field(dom.querySelector('.tg-msg p'), d.text, 'Текст отзыва', (s) => set({ ...d, text: s })); }
      if (kind === 'facts') dom.querySelectorAll('.facts>div').forEach((x, i) => { field(x.querySelector('b'), d.items[i].n, '0', (s) => setItem(i, { n: s })); field(x.querySelector('span'), d.items[i].t, 'что это за цифра', (s) => setItem(i, { t: s })); });
    };
    draw();
    return { dom, update: (n) => { if (n.type !== node.type || n.attrs.kind !== node.attrs.kind) return false; const same = self || JSON.stringify(n.attrs.d) === JSON.stringify(node.attrs.d); node = n; if (same) d = n.attrs.d; else draw(); return true; },
      stopEvent: (e) => !/^drag|^drop/.test(e.type) && !!e.target.closest?.('.ed-f,button,input'), ignoreMutation: () => true };
  },
});

export function mountText(host, draft, src, { onChange, onSelect }) {
  const ed = new Editor({
    element: host, content: parse(src),
    editorProps: { attributes: { class: 'ed-t', spellcheck: 'true' },
      handleClickOn: (v, p, n, np, e) => { if (e.target.closest('a.ln')) e.preventDefault(); return false; },
      handleDrop: (v, e, s, moved) => { const f = e.dataTransfer?.files?.[0]; if (moved || !f) return false; e.preventDefault(); insertFile(f, v.posAtCoords({ left: e.clientX, top: e.clientY })?.pos); return true; },
      handlePaste: (v, e) => { const f = e.clipboardData?.files?.[0]; if (!f) return false; insertFile(f); return true; } },
    extensions: [StarterKit.configure({ heading: false, blockquote: false, codeBlock: false, code: false, strike: false, horizontalRule: false, orderedList: false, hardBreak: false, link: false, underline: false, trailingNode: false, dropcursor: { color: '#2291ff', width: 2 } }),
      Placeholder.configure({ includeChildren: true, showOnlyCurrent: false, placeholder: ({ node }) => ({ chapter: 'Заголовок главы', sub: 'Подзаголовок', paragraph: 'Текст' }[node.type.name] || '') }),
      Chapter, Sub, Html, Ln, LinkIcons, Block(draft)],
    onUpdate: () => onChange(), onSelectionUpdate: () => onSelect(), onBlur: () => onSelect(),
  });
  const insertFile = async (f, at) => { if (!/^(image|video)\//.test(f.type)) return; const src = await add(draft, f); const n = NEW.shot(); n.attrs.d.items[0].src = src; insert(n, at); };
  // новый блок встаёт после блока at; на пустой строке — вместо неё
  const insert = (n, at) => {
    const s = ed.state, $p = s.doc.resolve(Math.min(at ?? s.selection.from, s.doc.content.size)), node = $p.depth ? $p.node(1) : $p.nodeAfter || $p.nodeBefore;
    const from = $p.depth ? $p.before(1) : $p.pos, blank = node?.type.name === 'paragraph' && !node.content.size;
    const pos = blank ? from : from + (node?.nodeSize || 0);
    const json = typeof n === 'string' ? NEW[n]() : n;
    // после кадра, отзыва и цифр сразу стоит строка для текста, если дальше её нет
    const next = s.doc.nodeAt(blank ? from + node.nodeSize : pos), list = json.type === 'media' && next?.type.name !== 'paragraph' ? [json, { type: 'paragraph' }] : [json];
    ed.chain().insertContentAt(blank ? { from, to: from + node.nodeSize } : pos, list).run();
    if (json.type !== 'media') ed.chain().focus(pos + (json.type === 'bulletList' ? 3 : 1)).run();
  };
  const chapters = () => { const list = []; ed.state.doc.forEach((n, pos) => { if (n.type.name === 'chapter') list.push({ pos, id: n.attrs.id, toc: n.attrs.toc, title: n.textContent }); }); const ids = anchors(list); return list.map((c, i) => ({ ...c, own: c.id, id: ids[i] })); };
  return { ed, insert, chapters, text: () => serialize(ed.getJSON()), NodeSelection };
}
