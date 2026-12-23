// imgsize.mjs — картинки в собранной странице: адрес от корня сайта и настоящие размеры файла.
// Сервисы, которые забирают работы по ссылке (Layers и похожие), часто не учитывают <base> и пропускают картинки без размеров.
// Размер берём из заголовка файла (webp, png, jpeg); у svg не ставим: это значки, их размер задаёт CSS.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const cache = new Map();
export function imgSize(file) {
  if (cache.has(file)) return cache.get(file);
  const b = existsSync(file) ? readFileSync(file) : Buffer.alloc(0);
  let s = null;
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') s = [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    else if (kind === 'VP8L') { const v = b.readUInt32LE(21); s = [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]; }
    else if (kind === 'VP8 ') s = [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  } else if (b.toString('latin1', 1, 4) === 'PNG') s = [b.readUInt32BE(16), b.readUInt32BE(20)];
  else if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9; i += 2 + b.readUInt16BE(i + 2)) {
      if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) { s = [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; break; }
    }
  }
  cache.set(file, s);
  return s;
}

const LOCAL = /( (?:src|poster)=")((?:img|blog|assets)\/)/g;
export const imgTags = (html, root) => html
  .replace(/<img\b[^>]*>/g, (tag) => {
    const src = tag.match(/ src="((?:img|blog|assets)\/[^"?]+)/)?.[1];
    const s = src && !/ (?:width|height)=/.test(tag) && imgSize(join(root, src));
    return s ? tag.replace('<img', `<img width="${s[0]}" height="${s[1]}"`) : tag;
  })
  .replace(/<(?:img|video|source)\b[^>]*>/g, (tag) => tag.replace(LOCAL, '$1/$2'));
