/**
 * Разовая подготовка листа: добавление колонок под расширенные метаданные.
 *
 * Запускается человеком из редактора скриптов, из остального кода не зовётся.
 * Операция идемпотентна: существующие колонки не трогаются, повторный запуск
 * ничего не портит.
 */

/**
 * Колонки, которые умеют заполнять парсеры, но которых пока нет на листе.
 *
 * Префикс «//» — принятая в таблице пометка служебного поля. На сайте он
 * срезается при показе (library.html:1627), так что название читается
 * по-человечески.
 *
 * «//Год написания» и «//ISBN» в списке отсутствуют намеренно: они уже есть.
 */
const EXTRA_COLUMNS = [
  '//Издательство',
  '//Серия',
  '//Оригинальное название',
  '//Переводчик',
  '//Переплёт',
  '//Возраст',
  '//Тираж',
  '//Состав',
  '//Оценка площадки',
  '//Источник'
];

/**
 * Дописывает недостающие колонки в конец шапки.
 *
 * Именно в конец: порядок существующих колонок сохраняется, поэтому ничего
 * из уже работающего кода и формул не съезжает.
 */
function setupColumns() {
  const sheet = getSheet();
  const lastCol = sheet.getLastColumn();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0]
    .map(function (h) { return String(h).trim(); });

  const missing = EXTRA_COLUMNS.filter(function (name) {
    return headers.indexOf(name) === -1;
  });

  if (!missing.length) {
    Logger.log('Все колонки уже на месте, добавлять нечего.');
    return { added: [] };
  }

  sheet.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);

  Logger.log('Добавлено колонок: %s — %s', missing.length, missing.join(', '));
  return { added: missing };
}

/**
 * Показывает текущую шапку с номерами — удобно свериться до и после
 * setupColumns(), не открывая таблицу.
 */
function columnsReport() {
  const sheet = getSheet();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

  headers.forEach(function (h, i) {
    Logger.log('%s. %s', i + 1, String(h).trim() || '(без названия)');
  });

  return headers;
}
