/**
 * Адаптеры источников метаданных.
 *
 * Каждый возвращает объект формы emptyResult() из Fetch.gs. Ни один не обязан
 * заполнить всё: непокрытые поля остаются пустыми, слияние соберёт итог.
 *
 * ВАЖНО: состав и селекторы проверены с домашнего IP. Apps Script ходит с
 * адресов дата-центров Google, которые антибот режет заметно чаще — именно так
 * отвалились Лабиринт, Ozon, book24 и Wildberries. Перед доработками запускать
 * probeSources() и сверяться с «Выполнениями», а не с этим комментарием.
 */

/**
 * Автор со страницы магазина.
 *
 * Привязка к имени CSS-класса оказалась ненадёжной — на живой странице она
 * промахнулась, и книга записалась без автора. Поэтому пробуем несколько
 * способов подряд, начиная с самых устойчивых: JSON-LD и микроразметка
 * переживают редизайн, имена классов — нет.
 */
function parseAuthor(page) {
  const attempts = [
    /"author"\s*:\s*\{[^}]*?"name"\s*:\s*"([^"]+)"/,
    /"author"\s*:\s*"([^"]+)"/,
    /itemprop="author"[^>]*content="([^"]+)"/,
    /itemprop="author"[^>]*>([\s\S]{0,120}?)</,
    /href="\/author\/[^"]*"[^>]*>([\s\S]{0,120}?)</,
    /product-detail-author[^>]*>([\s\S]{0,200}?)<\//
  ];

  for (let i = 0; i < attempts.length; i++) {
    const found = stripHtml(firstMatch(page, attempts[i]));
    if (found && found.length < 120) return found;
  }

  return '';
}

/**
 * Аннотация книги со страницы магазина.
 *
 * og:description намеренно последний: у Читай-города там не аннотация, а
 * рекламная подпись про доставку и программу лояльности, одинаковая для всех
 * книг. Любой кандидат с признаками рекламы отбрасывается.
 */
function parseAnnotation(page) {
  const attempts = [
    /"description"\s*:\s*"((?:[^"\\]|\\.){40,})"/,
    /<div[^>]+item-annotation[^>]*>([\s\S]{40,3000}?)<\/div>/i,
    /<div[^>]+product-annotation[^>]*>([\s\S]{40,3000}?)<\/div>/i,
    /<div[^>]+book-description[^>]*>([\s\S]{40,3000}?)<\/div>/i,
    /itemprop="description"[^>]*>([\s\S]{40,3000}?)</,
    /<meta[^>]+property="og:description"[^>]+content="([^"]+)"/,
    /<meta[^>]+name="description"[^>]+content="([^"]+)"/
  ];

  for (let i = 0; i < attempts.length; i++) {
    const found = stripHtml(firstMatch(page, attempts[i]).replace(/\\n/g, ' '));
    if (found && !isBoilerplate(found)) return found;
  }

  return '';
}

// ---------------------------------------------------------------- FantLab

/**
 * Единственный настоящий JSON API среди российских источников: стабильный
 * контракт, никакого парсинга. Силён в художественной литературе, нон-фикшн
 * почти не покрывает.
 *
 * Только он знает год написания произведения отдельно от года издания и
 * оригинальное название — для переводной классики это главная ценность.
 */
function sourceFantlab(isbn13) {
  const result = emptyResult('FantLab');

  const search = JSON.parse(fetchText(
    'https://api.fantlab.ru/search-editions?q=' + encodeURIComponent(isbn13) + '&page=1'
  ));
  if (!search || !search.length) return result;

  const hit = search[0];
  if (!isbnMatches(hit.isbn, isbn13)) return result;

  result.ok = true;
  result.isbn = normalizeIsbn(hit.isbn);
  result.title = String(hit.name || '').trim();
  result.author = String(hit.autors || '').trim();
  result.publisher = String(hit.publisher || '').trim();
  result.year = hit.year ? String(hit.year) : '';

  const editionId = hit['edition_id'];
  if (!editionId) return result;

  result.link = 'https://fantlab.ru/edition' + editionId;
  applyFantlabEdition(result, editionId);
  return result;
}

/** Расширенная карточка издания. Необязательна: без неё базовые поля уже есть. */
function applyFantlabEdition(result, editionId) {
  const raw = tryFetchText('https://api.fantlab.ru/edition/' + editionId + '/extended');
  if (!raw) return;

  let ext;
  try {
    ext = JSON.parse(raw);
  } catch (e) {
    return;
  }

  result.pages = ext.pages ? String(ext.pages) : result.pages;
  result.year = ext.year ? String(ext.year) : result.year;
  result.lang = String(ext['lang_code'] || '').toLowerCase() || result.lang;
  result.logline = trimLogline(ext.description || '');
  result.binding = String(ext['cover_type'] || '').trim();
  result.circulation = ext.copies ? String(ext.copies) : '';
  result.series = String(ext['series_name'] || ext.series || '').trim();
  result.publisher = String(ext.publisher || '').trim() || result.publisher;
  result.cover = ext.image ? ('https://fantlab.ru' + ext.image) : '';

  const content = ext.content || ext['content_arr'] || [];
  if (content.length) {
    result.contents = content
      .map(function (item) { return String(item.name || '').trim(); })
      .filter(Boolean);
    applyFantlabWork(result, content[0]);
  }
}

/**
 * Произведение, а не издание: отсюда берутся год написания и оригинальное
 * название. Для сборника ориентируемся на первую вещь — она заглавная.
 */
function applyFantlabWork(result, item) {
  result.origTitle = String(item['name_orig'] || '').trim();
  result.yearWritten = item.year ? String(item.year) : '';

  const workId = item['work_id'] || item.id;
  if (!workId || (result.origTitle && result.yearWritten)) return;

  const raw = tryFetchText('https://api.fantlab.ru/work/' + workId);
  if (!raw) return;

  try {
    const work = JSON.parse(raw);
    result.origTitle = result.origTitle || String(work['work_name_orig'] || '').trim();
    result.yearWritten = result.yearWritten || (work['work_year'] ? String(work['work_year']) : '');
  } catch (e) {
    // Карточка произведения — приятное дополнение, не повод ронять результат.
  }
}

// ----------------------------------------------------------- Читай-город

/**
 * Единственный источник, нашедший все три тестовые русские книги, включая
 * нон-фикшн. На несуществующий, но валидный ISBN отдаёт пусто, а не соседний
 * товар — фаззи-подмены нет.
 *
 * Работаем по публичным страницам: web-gate.chitai-gorod.ru закрыт токеном.
 */
function sourceChitaiGorod(isbn13) {
  const result = emptyResult('Читай-город');

  const search = fetchText('https://www.chitai-gorod.ru/search?phrase=' + encodeURIComponent(isbn13));
  const path = firstMatch(search, /href="(\/product\/[^"]+)"/);
  if (!path) return result;

  const url = 'https://www.chitai-gorod.ru' + path.replace(/&amp;/g, '&');
  const page = fetchText(url);
  const text = stripHtml(page);

  const foundIsbn = firstMatch(text, /ISBN[^0-9]{0,20}([0-9][0-9\-]{10,20}[0-9Xx])/);
  if (!isbnMatches(foundIsbn, isbn13)) return result;

  result.ok = true;
  result.link = url;
  result.isbn = normalizeIsbn(foundIsbn);
  result.lang = 'ru';

  result.title = stripHtml(
    firstMatch(page, /<h1[^>]*>([\s\S]*?)<\/h1>/) ||
    firstMatch(page, /<meta[^>]+property="og:title"[^>]+content="([^"]+)"/)
  ).replace(/\s*\|\s*Читай-город.*$/i, '').trim();

  result.author = parseAuthor(page);
  result.logline = trimLogline(parseAnnotation(page));
  result.cover = firstMatch(page, /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);

  applyChitaiGorodSpecs(result, text);
  return result;
}

/** Таблица характеристик магазина: читаем по подписям, а не по вёрстке. */
function applyChitaiGorodSpecs(result, text) {
  result.pages = specValue(text, 'Кол-во стр\\.?', '\\d{1,4}');
  result.year = specValue(text, 'Год издания', '\\d{4}');
  result.publisher = specValue(text, 'Издательство', '[^,;]{2,60}');
  result.series = specValue(text, 'Серия', '[^,;]{2,60}');
  result.translator = specValue(text, 'Переводчик', '[^,;]{2,60}');
  result.binding = specValue(text, 'Тип обложки', '[^,;]{2,40}') ||
                   specValue(text, 'Переплёт', '[^,;]{2,40}');
  result.ageLimit = specValue(text, 'Возрастное ограничение', '\\d{1,2}\\+?');
  result.circulation = specValue(text, 'Тираж', '\\d{2,7}');
}

// ---------------------------------------------------------------- LiveLib

/**
 * Независимая платформа — настоящая диверсификация, а не второй фронт того же
 * кода: Буквоед отсеян именно потому, что это тот же холдинг и тот же Nuxt,
 * что у Читай-города, то есть одна точка отказа.
 *
 * Здесь же берутся жанры — но только как подсказка в превью: в колонках
 * «Жанр» и «Метки» живёт ваша собственная таксономия, чужую туда не пишем.
 */
function sourceLivelib(isbn13) {
  const result = emptyResult('LiveLib');

  const search = fetchText('https://www.livelib.ru/find/' + encodeURIComponent(isbn13));
  const path = firstMatch(search, /href="(\/book\/\d+[^"]*)"/);
  if (!path) return result;

  const url = 'https://www.livelib.ru' + path;
  const page = fetchText(url);
  const text = stripHtml(page);

  const foundIsbn = firstMatch(text, /ISBN[^0-9]{0,20}([0-9][0-9\-]{10,20}[0-9Xx])/);
  // ISBN на странице есть не всегда, но если есть и не совпал — это чужая книга.
  if (foundIsbn && !isbnMatches(foundIsbn, isbn13)) return result;

  result.ok = true;
  result.link = url;
  result.isbn = foundIsbn ? normalizeIsbn(foundIsbn) : '';
  result.title = stripHtml(firstMatch(page, /<h1[^>]*>([\s\S]*?)<\/h1>/));
  result.author = parseAuthor(page);
  result.logline = trimLogline(parseAnnotation(page));
  result.cover = firstMatch(page, /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);

  result.pages = specValue(text, 'Страниц', '\\d{1,4}');
  result.year = specValue(text, 'Год издания', '\\d{4}');
  result.publisher = specValue(text, 'Издательство', '[^,;]{2,60}');
  result.series = specValue(text, 'Серия', '[^,;]{2,60}');
  result.translator = specValue(text, 'Перевод(?:чик)?', '[^,;]{2,60}');
  result.ageLimit = specValue(text, 'Возрастные ограничения', '\\d{1,2}\\+?');
  result.extRating = firstMatch(text, /Рейтинг[^0-9]{0,15}(\d[.,]\d{1,2})/).replace(',', '.');

  result.genres = (page.match(/href="\/genres\/[^"]*"[^>]*>([^<]{2,40})</g) || [])
    .map(function (chunk) { return stripHtml(firstMatch(chunk, />([^<]+)$/)); })
    .filter(Boolean)
    .slice(0, 5);

  return result;
}

// ---------------------------------------------------- Google Books (JSONP)

/**
 * Официальный v1 мёртв: без ключа отдаёт 429 с quota_limit_value = 0, а с
 * вашим ключом — 503, потому что Books API не включён в Cloud-проекте.
 * Живым остался старый Dynamic Links: он отдаёт id тома, дальше читаем
 * страницу тома. Без браузерного User-Agent она приходит пустой.
 *
 * У старых библиотечных записей автор бывает в транслите («Andreĭ Butorin»),
 * поэтому в слиянии этот источник идёт после кириллических.
 */
function sourceGoogleBooks(isbn13) {
  const result = emptyResult('Google Books');

  const jsonp = fetchText(
    'https://books.google.com/books?bibkeys=ISBN:' + encodeURIComponent(isbn13) +
    '&jscmd=viewapi&callback=cb'
  );
  const volumeId = firstMatch(jsonp, /books\.google\.[a-z.]+\/books\?id=([A-Za-z0-9_\-]+)/);
  if (!volumeId) return result;

  const page = fetchText('https://books.google.com/books?id=' + volumeId + '&hl=ru');
  const text = stripHtml(page);

  result.ok = true;
  result.isbn = isbn13;
  result.link = 'https://books.google.com/books?id=' + volumeId;
  result.title = stripHtml(firstMatch(page, /<meta[^>]+property="og:title"[^>]+content="([^"]+)"/));
  result.author = stripHtml(firstMatch(page, /itemprop="author"[^>]*>([\s\S]{0,120}?)<\//));
  result.logline = trimLogline(parseAnnotation(page));

  result.pages = specValue(text, '(?:Всего страниц|Кол-во страниц|Length)', '\\d{1,4}') ||
                 firstMatch(text, /(\d{1,4})\s*(?:стр\.|pages)/i);
  result.year = yearOf(specValue(text, '(?:Дата публикации|Published)', '[^,;]{0,30}')) ||
                yearOf(text);
  result.publisher = specValue(text, '(?:Издатель|Publisher)', '[^,;]{2,60}');

  // zoom=2 даёт заметно более крупную обложку, чем thumbnail по умолчанию.
  result.cover = 'https://books.google.com/books/content?id=' + volumeId +
    '&printsec=frontcover&img=1&zoom=2';

  return result;
}

// ------------------------------------------------------------ Open Library

/** Русские ISBN здесь не находятся (проверено дважды) — держим ради англоязычных. */
function sourceOpenLibrary(isbn13) {
  const result = emptyResult('Open Library');

  const key = 'ISBN:' + isbn13;
  const data = JSON.parse(fetchText(
    'https://openlibrary.org/api/books?bibkeys=' + encodeURIComponent(key) +
    '&format=json&jscmd=data'
  ));

  const book = data[key];
  if (!book) return result;

  result.ok = true;
  result.isbn = isbn13;
  result.title = String(book.title || '').trim();
  result.author = (book.authors || []).map(function (a) { return a.name; }).join(', ');
  result.year = yearOf(book['publish_date']);
  result.pages = book['number_of_pages'] ? String(book['number_of_pages']) : '';
  result.lang = 'en';
  result.link = book.url || '';
  result.publisher = (book.publishers || []).map(function (p) { return p.name; }).join(', ');
  result.cover = book.cover ? (book.cover.large || book.cover.medium || '') : '';
  result.genres = (book.subjects || []).map(function (s) { return s.name; }).slice(0, 5);

  return result;
}

// ------------------------------------------------------------------- Пул

/**
 * Порядок здесь — это порядок приоритета при слиянии: первые три отдают
 * кириллицу, Google Books идёт после них, Open Library замыкает.
 */
const SOURCES = [
  { name: 'Читай-город', fn: sourceChitaiGorod },
  { name: 'FantLab', fn: sourceFantlab },
  { name: 'LiveLib', fn: sourceLivelib },
  { name: 'Google Books', fn: sourceGoogleBooks },
  { name: 'Open Library', fn: sourceOpenLibrary }
];
