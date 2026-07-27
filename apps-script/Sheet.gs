/**
 * Работа с листом «Книги».
 *
 * Сквозной инвариант всего файла: непустая ячейка неприкосновенна.
 * Код заполняет только пустые ячейки и те, где стоит «-». Ни одна функция
 * здесь не мутирует переданный массив — всегда возвращается новая строка.
 */

/** Пустое ли значение ячейки: и настоящая пустота, и принятый в таблице «-». */
function isBlank(value) {
  const s = String(value === null || value === undefined ? '' : value).trim();
  return s === '' || s === EMPTY;
}

function getSheet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('Лист «' + SHEET_NAME + '» не найден');
  return sheet;
}

/**
 * Читает лист целиком.
 *
 * Возвращает { headers, rows, books }, где books — объекты вида
 * { rowIndex, values, get(colName) }. rowIndex — номер строки на листе
 * (1-based, с учётом шапки), пригодный для setValues.
 */
function readBooks() {
  const sheet = getSheet();
  const data = sheet.getDataRange().getValues();
  if (!data.length) return { headers: [], rows: [], books: [] };

  const headers = data[0].map(function (h) { return String(h).trim(); });
  const rows = data.slice(1);

  const books = rows.map(function (values, i) {
    return {
      rowIndex: i + 2, // +1 за шапку, +1 за 1-based нумерацию строк листа
      values: values,
      get: function (colName) {
        const idx = headers.indexOf(colName);
        return idx === -1 ? '' : values[idx];
      }
    };
  }).filter(function (book) {
    return !isBlank(book.get(COL.TITLE));
  });

  return { headers: headers, rows: rows, books: books };
}

/** Нормализует текст для нечёткого сравнения: регистр, ё, пунктуация, пробелы. */
function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[^\wа-я0-9]+/gi, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Ниже этой длины совпадение начала слишком случайно. */
const TITLE_MIN_LENGTH = 4;

/**
 * Одна ли это книга по названию.
 *
 * Магазины дописывают подзаголовок: в таблице «Адаптируйся», на карточке
 * «Адаптируйся: Как неудачи приводят к успеху». Поэтому короткое название
 * ищется в начале длинного — именно в начале, а не где попало: иначе «1984»
 * совпало бы с «Дизайн 1984 года».
 *
 * Граница слова обязательна, чтобы «Лир» не цеплялся к «Лирика».
 */
function titleSimilar(a, b) {
  const x = normalizeText(a);
  const y = normalizeText(b);
  if (!x || !y) return false;
  if (x === y) return true;

  const short = x.length <= y.length ? x : y;
  const long = x.length <= y.length ? y : x;

  if (short.length < TITLE_MIN_LENGTH) return false;
  if (long.indexOf(short) !== 0) return false;

  return long.charAt(short.length) === ' ';
}

/** Значимые слова имени: инициалы и предлоги для сравнения бесполезны. */
function authorTokens(value) {
  return normalizeText(value).split(' ').filter(function (p) { return p.length > 2; });
}

/** Есть ли общий автор: «Ильяхов» найдётся и в паре «Ильяхов, Сарычева». */
function sharesAuthor(a, b) {
  const left = authorTokens(a);
  const right = authorTokens(b);
  if (!left.length || !right.length) return false;

  return left.some(function (token) { return right.indexOf(token) !== -1; });
}

/**
 * Все строки, похожие на сканируемую книгу.
 *
 * Совпадение по автору намеренно широкое: хватает одного общего слова.
 * Поэтому это именно кандидаты, а не вердикт — четыре книги одного автора
 * совпадут все, и выбирать нужную должен человек.
 *
 * matchedBy перечисляет, чем совпало: isbn, title, author.
 */
function findCandidates(books, isbn13, meta) {
  const target = normalizeIsbn(isbn13);
  const wantTitle = meta && meta.title ? meta.title : '';
  const wantAuthor = meta ? meta.author : '';

  const found = [];

  books.forEach(function (book) {
    const matchedBy = [];

    const cell = book.get(COL.ISBN);
    if (!isBlank(cell) && toIsbn13(normalizeIsbn(cell)) === target) matchedBy.push('isbn');
    if (wantTitle && titleSimilar(book.get(COL.TITLE), wantTitle)) matchedBy.push('title');
    if (wantAuthor && sharesAuthor(book.get(COL.AUTHOR), wantAuthor)) matchedBy.push('author');

    if (matchedBy.length) found.push({ book: book, matchedBy: matchedBy });
  });

  // Чем больше совпало, тем выше в списке: ISBN + название важнее одного автора.
  return found.sort(function (a, b) { return b.matchedBy.length - a.matchedBy.length; });
}

/**
 * Собирает новую строку из существующей и патча.
 *
 * Пустые ячейки заполняются всегда. Непустая заменяется только если её
 * колонка явно перечислена в overwrite — то есть человек поставил галочку.
 * Молча код не затирает ничего.
 *
 * Возвращает НОВЫЙ массив, исходный не мутируется.
 */
function mergeRow(headers, rowValues, patch, overwrite) {
  const allowed = overwrite || [];

  return headers.map(function (header, i) {
    const current = rowValues[i];
    const incoming = patch[header];

    if (incoming === undefined || isBlank(incoming)) return current;
    if (isBlank(current)) return incoming;

    return allowed.indexOf(header) === -1 ? current : incoming;
  });
}

/** Заполнение только пустых — режим по умолчанию для новой строки. */
function fillBlanks(headers, rowValues, patch) {
  return mergeRow(headers, rowValues, patch, []);
}

/** Какие колонки реально изменятся — для показа в превью до записи. */
function diffBlanks(headers, rowValues, patch) {
  const next = fillBlanks(headers, rowValues, patch);
  const changes = [];
  for (let i = 0; i < headers.length; i++) {
    if (next[i] !== rowValues[i]) {
      changes.push({ column: headers[i], from: rowValues[i], to: next[i] });
    }
  }
  return changes;
}

/** Следующий номер: максимум по колонке «№» плюс один. */
function nextNum(books) {
  let max = 0;
  for (let i = 0; i < books.length; i++) {
    const n = parseInt(String(books[i].get(COL.NUM)).replace(/\D/g, ''), 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return max + 1;
}

/** Сегодняшняя дата в принятом на листе формате ДД.ММ.ГГГГ. */
function todayStamp() {
  const d = new Date();
  const pad = function (n) { return n < 10 ? '0' + n : String(n); };
  return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
}

/**
 * Правила самой таблицы, а не источников: миниатюра обложки хранится
 * формулой, а дата прочтения выводится из статуса. Так устроены все
 * существующие строки — новые не должны выбиваться.
 *
 * Возвращает новый массив.
 */
function applySheetConventions(headers, rowValues) {
  const next = rowValues.slice();
  const at = function (col) { return headers.indexOf(col); };

  const iCover = at(COL.COVER);
  const iImage = at(COL.COVER_IMG);
  if (iImage !== -1 && iCover !== -1 && !isBlank(next[iCover]) && isBlank(next[iImage])) {
    next[iImage] = '=IMAGE("' + next[iCover] + '",' + COVER_IMAGE_ARGS + ')';
  }

  const iStatus = at(COL.STATUS);
  const iRead = at(COL.READ);
  const isDone = iStatus !== -1 && STATUS_DONE.indexOf(String(next[iStatus]).trim()) !== -1;
  if (isDone && iRead !== -1 && isBlank(next[iRead])) {
    next[iRead] = todayStamp();
  }

  return next;
}

/**
 * Строка сразу под последней книгой.
 *
 * appendRow здесь не годится: он пишет после последней строки, где есть хоть
 * что-нибудь, а разметка листа тянется далеко за данные — книга уезжала на
 * сорок строк вниз, в пустоту.
 *
 * Если найденная строка внезапно занята, отступаем к appendRow: лучше строка
 * не на своём месте, чем затёртые данные.
 */
function firstFreeRow(sheet, state) {
  const books = state.books;
  if (!books.length) return 2;

  const candidate = books[books.length - 1].rowIndex + 1;
  if (candidate > sheet.getMaxRows()) return sheet.getLastRow() + 1;

  const values = sheet.getRange(candidate, 1, 1, state.headers.length).getValues()[0];
  const occupied = values.some(function (v) { return !isBlank(v); });

  return occupied ? sheet.getLastRow() + 1 : candidate;
}

/**
 * Дописывает новую книгу.
 *
 * Стартуем с пустой строки, поэтому fillBlanks заполняет всё, что пришло,
 * а незаполненное остаётся маркером «-» — как в остальной таблице.
 */
function appendBook(patch) {
  const sheet = getSheet();
  const state = readBooks();
  const headers = state.headers;

  const empty = headers.map(function () { return ''; });
  const filled = applySheetConventions(headers, fillBlanks(headers, empty, patch));
  const row = filled.map(function (v) { return isBlank(v) ? EMPTY : v; });

  const newRow = firstFreeRow(sheet, state);
  const prevRow = newRow - 1;

  sheet.getRange(newRow, 1, 1, headers.length).setValues([row]);

  // Форматирование новой строки подтягиваем с предыдущей, иначе книга
  // выпадает из оформления листа.
  if (prevRow >= 2) {
    sheet.getRange(prevRow, 1, 1, headers.length)
      .copyFormatToRange(sheet, 1, headers.length, newRow, newRow);
  }

  return { rowIndex: newRow };
}

/**
 * Выделяет строку в таблице и прокручивает к ней.
 *
 * Именно выделением, а не заливкой фона: заливка осталась бы в документе
 * навсегда и поехала бы поверх оформления листа.
 */
function focusRow(rowIndex) {
  const sheet = getSheet();
  SpreadsheetApp.setActiveSheet(sheet);
  sheet.setActiveRange(sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()));
  return { rowIndex: rowIndex };
}

/**
 * Делит предлагаемые изменения на две категории для превью.
 *
 * fills — пустые ячейки: их заполняем без вопросов.
 * replacements — занятые: показываем текущее значение рядом с новым, и без
 * галочки они не меняются.
 */
function planRow(headers, rowValues, patch) {
  const fills = [];
  const replacements = [];

  headers.forEach(function (header, i) {
    const incoming = patch[header];
    if (incoming === undefined || isBlank(incoming)) return;

    const current = rowValues[i];
    const item = {
      column: header,
      label: header.replace(/^\/\/\s*/, ''),
      value: String(incoming),
      current: String(current)
    };

    if (isBlank(current)) {
      fills.push(item);
    } else if (String(current) !== String(incoming)) {
      replacements.push(item);
    }
  });

  return { fills: fills, replacements: replacements };
}

/**
 * Обновляет существующую строку.
 *
 * Пустые ячейки заполняются, занятые — только те, что перечислены
 * в overwrite. Нужно, когда книга уже есть, но без ISBN, года или страниц.
 */
function updateRow(rowIndex, patch, overwrite) {
  const sheet = getSheet();
  const headers = readBooks().headers;

  const range = sheet.getRange(rowIndex, 1, 1, headers.length);
  const current = range.getValues()[0];
  const next = applySheetConventions(headers, mergeRow(headers, current, patch, overwrite));

  const changed = next.filter(function (v, i) { return v !== current[i]; }).length;
  if (!changed) return { updated: 0 };

  range.setValues([next]);
  return { updated: changed };
}
