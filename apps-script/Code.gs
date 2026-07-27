/**
 * Точка входа: меню таблицы, сайдбар и две операции для него —
 * поиск метаданных по ISBN и запись строки.
 *
 * Сайдбару не нужен деплой веб-приложения: достаточно сохранить проект и один
 * раз выдать разрешения при первом запуске.
 */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('📚 Библиотека')
    .addItem('Сканировать ISBN', 'showSidebar')
    .addSeparator()
    .addItem('Проверить источники', 'probeSources')
    .addItem('Добавить колонки', 'setupColumns')
    .addToUi();
}

function showSidebar() {
  const html = HtmlService.createHtmlOutputFromFile('Sidebar')
    .setTitle('Сканирование ISBN');
  SpreadsheetApp.getUi().showSidebar(html);
}

/** Ошибка в форме, понятной сайдбару: он показывает reason как есть. */
function fail(reason) {
  return { ok: false, reason: reason };
}

function blankRow(headers) {
  return headers.map(function () { return ''; });
}

/** Минимальный патч, когда источники молчат: ISBN не теряем, дату ставим. */
function manualPatch(isbn13) {
  const patch = {};
  patch[COL.ISBN] = formatIsbn13(isbn13);
  patch[COL.ADDED] = todayStamp();
  patch[COL.STATUS] = DEFAULT_STATUS;
  patch[COL.FORMAT] = DEFAULT_FORMAT;
  return patch;
}

function sourceErrors(results) {
  return results
    .filter(function (r) { return r.error; })
    .map(function (r) { return { source: r.source, error: r.error }; });
}

/**
 * Что именно изменится, если применить патч.
 *
 * Считается тем же fillBlanks, что и запись, поэтому превью не может
 * разойтись с результатом: непустые ячейки в список не попадут.
 */
function previewChanges(headers, rowValues, patch) {
  return diffBlanks(headers, rowValues, patch).map(function (change) {
    return {
      column: change.column,
      label: change.column.replace(/^\/\/\s*/, ''),
      value: String(change.to)
    };
  });
}

/**
 * Главная операция: разобрать скан, найти метаданные, показать, что изменится.
 * Ничего не записывает — запись делает addBook после подтверждения человеком.
 */
function lookupIsbn(raw) {
  const parsed = parseScan(raw);
  if (!parsed.ok) return fail(parsed.reason);

  const isbn13 = parsed.isbn13;
  const state = readBooks();

  // Первый уровень дубликата — до сети: если ISBN уже в таблице, ясно, что
  // книга знакомая. Источники всё равно опрашиваем: они могут дозаполнить
  // пустые поля старой строки.
  const byIsbn = findDuplicate(state.books, isbn13, null);

  const results = fetchAllSources(isbn13);
  const merged = mergeResults(results, isbn13);
  const meta = merged.meta;

  if (!meta.title && !byIsbn) {
    const patch = manualPatch(isbn13);
    return {
      ok: true,
      isbn13: isbn13,
      empty: true,
      reason: 'Ни один источник не нашёл книгу — заполните поля вручную',
      errors: sourceErrors(results),
      meta: { isbn: isbn13 },
      conflicts: [],
      sources: [],
      patch: patch,
      changes: previewChanges(state.headers, blankRow(state.headers), patch),
      duplicate: null
    };
  }

  // Второй уровень — нечёткий по названию и автору, возможен только когда
  // метаданные уже получены.
  const duplicate = byIsbn || findDuplicate(state.books, isbn13, meta);
  const patch = buildPatch(meta, results);

  const baseRow = duplicate ? duplicate.book.values : blankRow(state.headers);
  const changes = previewChanges(state.headers, baseRow, patch);

  return {
    ok: true,
    isbn13: isbn13,
    empty: false,
    meta: meta,
    conflicts: merged.conflicts,
    sources: merged.sources,
    errors: sourceErrors(results),
    patch: patch,
    changes: changes,
    duplicate: duplicate ? {
      level: duplicate.level,
      title: String(duplicate.book.get(COL.TITLE)),
      author: String(duplicate.book.get(COL.AUTHOR)),
      rowIndex: duplicate.book.rowIndex,
      nothingToFill: changes.length === 0
    } : null
  };
}

/**
 * Запись. fields приходит из превью уже отредактированным человеком — его
 * правки приоритетнее данных источников и пишутся как есть.
 *
 * Задан rowIndex — дозаполняем существующую строку, иначе добавляем новую.
 * В обоих случаях непустые ячейки остаются нетронутыми.
 */
function addBook(payload) {
  if (!payload || !payload.fields) return fail('Нечего записывать');

  const fields = payload.fields;

  if (payload.rowIndex) {
    const updated = updateBlanks(payload.rowIndex, fields);
    if (!updated.updated) return fail('Все поля этой книги уже заполнены');
    return { ok: true, mode: 'update', rowIndex: payload.rowIndex, updated: updated.updated };
  }

  const state = readBooks();

  // Копия, а не мутация переданного объекта.
  const withNum = {};
  Object.keys(fields).forEach(function (k) { withNum[k] = fields[k]; });
  withNum[COL.NUM] = String(nextNum(state.books));

  const added = appendBook(withNum);
  return { ok: true, mode: 'append', rowIndex: added.rowIndex, num: withNum[COL.NUM] };
}

/** Шапка листа — сайдбар рисует поля превью в том же порядке, что в таблице. */
function getPreviewColumns() {
  return readBooks().headers.filter(function (h) {
    return h && !/^Column\s*\d+$/i.test(h);
  });
}
