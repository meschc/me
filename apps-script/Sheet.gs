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

/** Ключ автора: источники по-разному ставят инициалы и порядок слов. */
function authorKey(value) {
  const parts = normalizeText(value).split(' ').filter(function (p) {
    return p.length > 2; // инициалы и предлоги отбрасываем
  });
  return parts.sort().join(' ');
}

/**
 * Ищет книгу в таблице двумя уровнями.
 *
 * Первый — точное совпадение ISBN. Но ISBN заполнен лишь у трёх строк из 57,
 * поэтому есть второй — нечёткий по названию и автору; он срабатывает только
 * когда метаданные уже получены, и служит предупреждением, а не запретом.
 *
 * Возвращает { book, level: 'isbn'|'fuzzy' } либо null.
 */
function findDuplicate(books, isbn13, meta) {
  const target = normalizeIsbn(isbn13);

  for (let i = 0; i < books.length; i++) {
    const cell = books[i].get(COL.ISBN);
    if (isBlank(cell)) continue;
    if (toIsbn13(normalizeIsbn(cell)) === target) {
      return { book: books[i], level: 'isbn' };
    }
  }

  if (!meta || isBlank(meta.title)) return null;

  const titleKey = normalizeText(meta.title);
  const wantAuthor = authorKey(meta.author);

  for (let j = 0; j < books.length; j++) {
    if (normalizeText(books[j].get(COL.TITLE)) !== titleKey) continue;
    // Автор известен не всегда: при пустом авторе хватает совпадения названия.
    if (!wantAuthor || authorKey(books[j].get(COL.AUTHOR)) === wantAuthor) {
      return { book: books[j], level: 'fuzzy' };
    }
  }

  return null;
}

/**
 * Главная функция правила «код не перезаписывает заполненное».
 *
 * Возвращает НОВЫЙ массив: значения из rowValues сохраняются как есть,
 * значения из patch подставляются только туда, где ячейка пуста.
 * patch — объект { имя колонки: значение }.
 */
function fillBlanks(headers, rowValues, patch) {
  return headers.map(function (header, i) {
    const current = rowValues[i];
    if (!isBlank(current)) return current;

    const incoming = patch[header];
    if (incoming === undefined || isBlank(incoming)) return current;

    return incoming;
  });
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
 * Дописывает новую книгу.
 *
 * Стартуем с пустой строки, поэтому fillBlanks заполняет всё, что пришло,
 * а незаполненное остаётся маркером «-» — как в остальной таблице.
 */
function appendBook(patch) {
  const sheet = getSheet();
  const headers = readBooks().headers;
  const prevRow = sheet.getLastRow();

  const empty = headers.map(function () { return ''; });
  const filled = applySheetConventions(headers, fillBlanks(headers, empty, patch));
  const row = filled.map(function (v) { return isBlank(v) ? EMPTY : v; });

  sheet.appendRow(row);
  const newRow = sheet.getLastRow();

  // Форматирование новой строки подтягиваем с предыдущей, иначе книга
  // выпадает из оформления листа.
  if (prevRow >= 2) {
    sheet.getRange(prevRow, 1, 1, headers.length)
      .copyFormatToRange(sheet, 1, headers.length, newRow, newRow);
  }

  return { rowIndex: newRow };
}

/**
 * Дозаполняет существующую строку: только пустые ячейки, остальное не трогаем.
 * Нужно, когда книга уже есть в библиотеке, но без ISBN, года или страниц.
 */
function updateBlanks(rowIndex, patch) {
  const sheet = getSheet();
  const headers = readBooks().headers;

  const range = sheet.getRange(rowIndex, 1, 1, headers.length);
  const current = range.getValues()[0];
  const next = fillBlanks(headers, current, patch);

  const changedCount = next.filter(function (v, i) { return v !== current[i]; }).length;
  if (!changedCount) return { updated: 0 };

  range.setValues([next]);
  return { updated: changedCount };
}
