/**
 * Инфраструктура запросов к внешним источникам.
 *
 * Здесь нет знания о конкретных сайтах — только единая форма результата,
 * HTTP-обёртка, разбор HTML и диагностика. Сами адаптеры живут в Sources.gs.
 */

/**
 * Единая форма ответа любого источника.
 *
 * Набор полей намеренно широкий: тянем всё, что вообще встречается на
 * карточках. Какие из них реально доезжают — покажет probeSources().
 * Отсутствующее поле остаётся пустой строкой, contents и genres — массивами.
 */
function emptyResult(source) {
  return {
    source: source,
    ok: false,
    error: '',

    // Основное
    isbn: '', title: '', author: '', year: '', pages: '', lang: '',
    logline: '', cover: '', link: '',

    // Дополнительное
    publisher: '',    // издательство
    series: '',       // серия
    origTitle: '',    // оригинальное название (для переводных)
    yearWritten: '',  // год написания произведения, не издания
    translator: '',   // переводчик
    binding: '',      // переплёт
    ageLimit: '',     // возрастной ценз, 18+
    circulation: '',  // тираж
    contents: [],     // состав сборника
    genres: [],       // жанры источника — только как подсказка, не в колонку
    extRating: ''     // средняя оценка площадки — не путать с личной «Оценкой»
  };
}

function fetchText(url, extraHeaders) {
  const headers = { 'User-Agent': BROWSER_UA, 'Accept-Language': 'ru,en;q=0.8' };
  if (extraHeaders) {
    Object.keys(extraHeaders).forEach(function (k) { headers[k] = extraHeaders[k]; });
  }

  const response = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true,
    followRedirects: true,
    validateHttpsCertificates: true
  });

  const code = response.getResponseCode();
  if (code !== 200) throw new Error('HTTP ' + code + ' — ' + url);
  return response.getContentText();
}

/** Тихий вариант: подчинённые запросы не должны ронять основной результат. */
function tryFetchText(url) {
  try {
    return fetchText(url);
  } catch (e) {
    return '';
  }
}

/** Снимает теги и сущности — аннотации приходят размеченными. */
function stripHtml(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&[mn]dash;/gi, '—')
    .replace(/&hellip;/gi, '…')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Режет логлайн по границе предложения, чтобы не обрывать на полуслове. */
function trimLogline(text) {
  const clean = stripHtml(text);
  if (clean.length <= LOGLINE_MAX) return clean;

  const head = clean.slice(0, LOGLINE_MAX);
  const stop = Math.max(head.lastIndexOf('. '), head.lastIndexOf('! '), head.lastIndexOf('? '));
  if (stop > LOGLINE_MAX / 2) return head.slice(0, stop + 1);

  const space = head.lastIndexOf(' ');
  return (space > 0 ? head.slice(0, space) : head) + '…';
}

/**
 * Признаки рекламной подписи магазина.
 *
 * og:description у Читай-города — не аннотация книги, а одна и та же фраза
 * про бесплатную доставку и программу лояльности. В логлайне ей не место.
 */
const BOILERPLATE_MARKERS = [
  'интернет-магазин',
  'бесплатная доставка',
  'программа лояльности',
  'заказать книгу',
  'закажите книгу',
  'читай-город',
  'самовывоз',
  'скидк'
];

/** Пустой текст тоже считаем непригодным — логлайну он не нужен. */
function isBoilerplate(text) {
  const lower = String(text || '').toLowerCase();
  if (!lower) return true;

  return BOILERPLATE_MARKERS.some(function (marker) {
    return lower.indexOf(marker) !== -1;
  });
}

function firstMatch(text, regex) {
  const m = String(text || '').match(regex);
  return m ? m[1] : '';
}

/** Достаёт правдоподобный год: книжных изданий раньше 1500-го у нас не будет. */
function yearOf(value) {
  return firstMatch(String(value || ''), /(1[5-9]\d{2}|20\d{2})/);
}

/**
 * Ищет значение в таблице характеристик магазина: «Издательство: Эксмо».
 * Работает по тексту без разметки, поэтому переживает смену вёрстки.
 */
function specValue(plainText, label, pattern) {
  const re = new RegExp(label + '[^\\wа-яА-Я0-9]{0,10}(' + pattern + ')', 'i');
  return firstMatch(plainText, re).trim();
}

/** Совпал ли ISBN на карточке со сканированным — защита от увода поиска. */
function isbnMatches(found, wanted) {
  if (!found) return false;
  return toIsbn13(normalizeIsbn(found)) === normalizeIsbn(wanted);
}

/**
 * Опрашивает все источники из SOURCES (объявлен в Sources.gs).
 * Каждый изолирован: сбой одного попадает в его поле error и не мешает прочим.
 */
function fetchAllSources(isbn13) {
  return SOURCES.map(function (src) {
    try {
      return src.fn(isbn13);
    } catch (e) {
      const failed = emptyResult(src.name);
      failed.error = String(e && e.message ? e.message : e);
      return failed;
    }
  });
}

/** Поля, которые интересно видеть в диагностике сверх названия и автора. */
const PROBE_FIELDS = [
  ['год', 'year'], ['стр', 'pages'], ['изд-во', 'publisher'], ['серия', 'series'],
  ['ориг', 'origTitle'], ['написан', 'yearWritten'], ['пер', 'translator'],
  ['переплёт', 'binding'], ['ценз', 'ageLimit'], ['тираж', 'circulation'],
  ['оценка', 'extRating']
];

function describeResult(r) {
  const filled = PROBE_FIELDS
    .filter(function (f) { return r[f[1]]; })
    .map(function (f) { return f[0] + '=' + r[f[1]]; });

  if (r.genres && r.genres.length) filled.push('жанры=' + r.genres.join('/'));
  if (r.contents && r.contents.length) filled.push('состав=' + r.contents.length + ' произв.');
  if (r.cover) filled.push('обложка есть');

  return filled.join(', ') || 'дополнительных полей нет';
}

/**
 * Диагностика. Запускать из редактора скриптов ДО остальной работы и смотреть
 * «Выполнения»: она показывает, какие источники переживают запрос с IP
 * дата-центра Google — с домашнего IP результаты другие.
 */
function probeSources() {
  const samples = [
    { isbn: '9785171008574', note: 'Ремарк, художественная' },
    { isbn: '9785961464801', note: 'Альпина, нон-фикшн' },
    { isbn: '9780692586532', note: 'NASA Graphics Standards, англ.' }
  ];

  samples.forEach(function (sample) {
    Logger.log('=== %s (%s)', sample.isbn, sample.note);

    fetchAllSources(sample.isbn).forEach(function (r) {
      if (r.error) {
        Logger.log('  ✕ %s — ошибка: %s', r.source, r.error);
        return;
      }
      if (!r.ok) {
        Logger.log('  · %s — не нашёл', r.source);
        return;
      }
      Logger.log('  ✓ %s — «%s» / %s', r.source, r.title, r.author || 'автор не найден');
      Logger.log('      %s', describeResult(r));
    });
  });
}
