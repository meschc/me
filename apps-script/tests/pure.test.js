/**
 * Тесты чистых функций проекта.
 *
 * Запуск:  node apps-script/tests/pure.test.js
 *
 * Apps Script-файлы — обычный JavaScript без модулей: все функции живут в
 * общей глобальной области. Поэтому грузим их в vm-контекст как есть, ничего
 * не переписывая под require. Проверяются только функции без сети и без
 * обращения к таблице; сетевые адаптеры проверяются probeSources() уже внутри
 * Apps Script, потому что там важен исходящий IP.
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC_DIR = path.join(__dirname, '..');
const FILES = ['Config.gs', 'Isbn.gs', 'Sheet.gs', 'Merge.gs'];

const ctx = { Logger: { log() {} }, console };
vm.createContext(ctx);
FILES.forEach(function (name) {
  vm.runInContext(fs.readFileSync(path.join(SRC_DIR, name), 'utf8'), ctx, { filename: name });
});

let passed = 0;
let failed = 0;

function check(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed++;
    console.log('✓ ' + name);
    return;
  }
  failed++;
  console.log('✗ ' + name +
    '\n    получили ' + JSON.stringify(actual) +
    '\n    ждали    ' + JSON.stringify(expected));
}

// ----------------------------------------------------- Разбор скана

check('товарный штрихкод отсекается до запроса в сеть',
  ctx.parseScan('5056561800349').reason, 'Это штрихкод товара, а не книги');
check('мусор отсекается',
  ctx.parseScan('abcdefgh').reason, 'Не похоже на ISBN: нужно 10 или 13 символов');
check('короткий ввод отсекается',
  ctx.parseScan('123').reason, 'Не похоже на ISBN: нужно 10 или 13 символов');
check('битая контрольная цифра отсекается',
  ctx.parseScan('9785171008575').reason, 'Контрольная цифра не сходится — повторите скан');
check('пустой ввод', ctx.parseScan('  ').reason, 'Пустой ввод');

check('валидный ISBN-13 проходит',
  ctx.parseScan('9785171008574'), { ok: true, isbn13: '9785171008574' });
check('дефисы не мешают',
  ctx.parseScan('978-5-17-100857-4').isbn13, '9785171008574');
check('ISBN-10 конвертируется с пересчётом контрольной цифры',
  ctx.parseScan('0306406152').isbn13, '9780306406157');
check('ISBN-10 с X на конце', ctx.parseScan('080442957X').ok, true);
check('дефисы расставляются как в таблице',
  ctx.formatIsbn13('9785170703074'), '978-5-17-070307-4');

// -------------------------------- Инвариант: непустое не перезаписывается

const HEADERS = ['Название', 'Автор', '//ISBN', 'Оценка'];
const ROW = ['Триумфальная арка', 'Ремарк', '-', '5'];
const PATCH = {
  'Название': 'ДРУГОЕ', 'Автор': 'ДРУГОЙ',
  '//ISBN': '978-5-17-100857-4', 'Оценка': '1'
};

check('fillBlanks заполняет только пустые ячейки',
  ctx.fillBlanks(HEADERS, ROW, PATCH),
  ['Триумфальная арка', 'Ремарк', '978-5-17-100857-4', '5']);
check('fillBlanks не мутирует исходную строку',
  ROW, ['Триумфальная арка', 'Ремарк', '-', '5']);
check('«-» считается пустым', ctx.isBlank('-'), true);
check('пробелы считаются пустым', ctx.isBlank('   '), true);
check('ноль пустым не считается', ctx.isBlank('0'), false);
check('пустое значение в патче ничего не затирает',
  ctx.fillBlanks(HEADERS, ROW, { 'Название': '-' }), ROW);
check('diffBlanks показывает ровно то, что изменится',
  ctx.diffBlanks(HEADERS, ROW, PATCH).map(function (c) { return c.column; }), ['//ISBN']);

// ------------------------------------------------------ Дубликаты

function fakeBook(values, rowIndex) {
  return {
    rowIndex: rowIndex,
    values: values,
    get: function (col) {
      const i = HEADERS.indexOf(col);
      return i === -1 ? '' : values[i];
    }
  };
}

const BOOKS = [
  fakeBook(['Триумфальная арка', 'Эрих Мария Ремарк', '978-5-17-070307-4', '5'], 2),
  fakeBook(['Пиши, сокращай', 'Максим Ильяхов, Людмила Сарычева', '-', '4'], 3)
];

check('дубликат находится по ISBN',
  ctx.findDuplicate(BOOKS, '9785170703074', null).level, 'isbn');
check('ISBN с дефисами приводится к общему виду при сравнении',
  ctx.findDuplicate(BOOKS, '978-5-17-070307-4', null).level, 'isbn');
check('без метаданных незнакомый ISBN дубликатом не считается',
  ctx.findDuplicate(BOOKS, '9785041690236', null), null);
check('второй уровень ловит книгу, у которой в таблице нет ISBN',
  ctx.findDuplicate(BOOKS, '9785041690236', {
    title: 'пиши сокращай',
    author: 'Ильяхов Сарычева Людмила Максим'
  }).level, 'fuzzy');
check('чужая книга дубликатом не считается',
  ctx.findDuplicate(BOOKS, '9785041690236', { title: 'Совсем другая', author: 'Кто-то' }), null);
check('ё и е не считаются расхождением',
  ctx.normalizeText('Ёжик'), ctx.normalizeText('ежик'));

check('следующий номер — максимум плюс один',
  ctx.nextNum([
    { get: function () { return '55'; } },
    { get: function () { return '12'; } }
  ]), 56);

// -------------------------------------------------------- Слияние

function fakeResult(source, fields) {
  return Object.assign({ source: source, ok: true, contents: [], genres: [] }, fields);
}

const MERGED = ctx.mergeResults([
  fakeResult('Читай-город', { title: 'Триумфальная арка', author: 'Эрих Мария Ремарк', year: '2023' }),
  fakeResult('Google Books', { title: 'Triumfalnaia arka', author: 'Andrei Butorin', year: '2019' })
], '9785170703074');

check('кириллица побеждает транслит', MERGED.meta.author, 'Эрих Мария Ремарк');
check('расхождения источников попадают в конфликты',
  MERGED.conflicts.map(function (c) { return c.field; }).sort(), ['author', 'title', 'year']);
check('перечислены все ответившие источники',
  MERGED.meta.sources, ['Читай-город', 'Google Books']);
check('язык ru выводится из самого факта находки в русском магазине',
  MERGED.meta.lang, 'ru');

console.log('\nПройдено ' + passed + ', провалено ' + failed);
process.exit(failed ? 1 : 0);
