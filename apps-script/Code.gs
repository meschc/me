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
    .addItem('Проверить токен GitHub', 'checkGithubToken')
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

/**
 * Адреса обложек у источников — просто списком, текстом.
 *
 * Автоподбор обложки себя не оправдал, поэтому картинка не скачивается и
 * никуда не подставляется: это подсказка, откуда взять ссылку, если хочется
 * обработать обложку вручную полем ниже.
 */
function coverSources(results) {
  return results
    .filter(function (r) { return r.ok && r.cover; })
    .map(function (r) { return { source: r.source, url: String(r.cover) }; });
}

function sourceErrors(results) {
  return results
    .filter(function (r) { return r.error; })
    .map(function (r) { return { source: r.source, error: r.error }; });
}

/**
 * Данные, для которых в таблице нет колонки.
 *
 * Раньше они молча пропадали. Теперь сайдбар предлагает завести колонку
 * прямо на месте.
 */
function missingColumns(headers, patch) {
  return Object.keys(patch).filter(function (name) {
    return headers.indexOf(name) === -1 && !isBlank(patch[name]);
  }).map(function (name) {
    return { column: name, label: name.replace(/^\/\/\s*/, ''), value: String(patch[name]) };
  });
}

/** Кандидат на дубликат вместе с разбором, что в нём заполнится, а что заменится. */
function describeCandidate(entry, headers, patch) {
  const plan = planRow(headers, entry.book.values, patch);

  return {
    rowIndex: entry.book.rowIndex,
    matchedBy: entry.matchedBy,
    title: String(entry.book.get(COL.TITLE)),
    author: String(entry.book.get(COL.AUTHOR)),
    fills: plan.fills,
    replacements: plan.replacements
  };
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

  const results = fetchAllSources(isbn13);
  const merged = mergeResults(results, isbn13);
  const meta = merged.meta;

  const empty = !meta.title;
  const patch = empty ? manualPatch(isbn13) : buildPatch(meta);

  // Кандидаты ищутся уже по метаданным: совпадение по названию или автору
  // невозможно, пока книга не опознана.
  const candidates = findCandidates(state.books, isbn13, meta)
    .map(function (entry) { return describeCandidate(entry, state.headers, patch); });

  const fresh = planRow(state.headers, blankRow(state.headers), patch);

  return {
    ok: true,
    isbn13: isbn13,
    empty: empty,
    reason: empty ? 'Ни один источник не нашёл книгу — заполните поля вручную' : '',
    meta: meta,
    conflicts: merged.conflicts,
    sources: merged.sources,
    errors: sourceErrors(results),
    covers: coverSources(results),
    patch: patch,
    fresh: fresh.fills,
    candidates: candidates,
    missing: missingColumns(state.headers, patch)
  };
}

/**
 * Запись. fields приходит из превью уже отредактированным человеком — его
 * правки приоритетнее данных источников и пишутся как есть.
 *
 * overwrite — колонки, для которых человек явно разрешил замену непустого
 * значения галочкой. Без неё занятая ячейка остаётся нетронутой.
 * newColumns — колонки, которые он согласился завести.
 */
function addBook(payload) {
  if (!payload || !payload.fields) return fail('Нечего записывать');

  const created = payload.newColumns && payload.newColumns.length
    ? addColumns(payload.newColumns).added
    : [];

  const overwrite = payload.overwrite || [];

  if (payload.rowIndex) {
    const updated = updateRow(payload.rowIndex, payload.fields, overwrite);
    if (!updated.updated && !created.length) return fail('Менять нечего');
    focusRow(payload.rowIndex);
    return {
      ok: true, mode: 'update', rowIndex: payload.rowIndex,
      updated: updated.updated, created: created
    };
  }

  const state = readBooks();
  const withNum = {};
  Object.keys(payload.fields).forEach(function (k) { withNum[k] = payload.fields[k]; });
  withNum[COL.NUM] = String(nextNum(state.books));

  const added = appendBook(withNum);
  focusRow(added.rowIndex);
  return {
    ok: true, mode: 'append', rowIndex: added.rowIndex,
    num: withNum[COL.NUM], created: created
  };
}
