// pic.js — кадр под размер экрана: у крупных картинок есть копия 1200 px для телефона (img/m/, делает scripts/img-phone.py).
// Список копий с размером оригинала (место под кадр занято до загрузки, текст не прыгает) — js/imgset.js, его пишет scripts/build.mjs. Копии нет — атрибутов нет, грузится оригинал.
import { PHONE } from '../imgset.js';

export const forPhone = (src) => PHONE[src]
  ? ` srcset="/${src.replace(/^img\//, 'img/m/')} 1200w, /${src} ${PHONE[src][0]}w" sizes="(max-width:760px) 92vw, 1400px" width="${PHONE[src][0]}" height="${PHONE[src][1]}"` : '';
