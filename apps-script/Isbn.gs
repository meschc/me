/**
 * Нормализация и валидация ISBN.
 *
 * Чистые функции без сети и без обращения к таблице — их можно прогнать
 * первыми, до всей остальной работы.
 */

/** Убирает дефисы и пробелы, приводит X к верхнему регистру. */
function normalizeIsbn(raw) {
  return String(raw || '').replace(/[\s-]/g, '').toUpperCase();
}

/** Контрольная цифра ISBN-13 (веса 1/3). */
function isbn13CheckDigit(first12) {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(first12[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10;
}

/** Контрольный символ ISBN-10 (веса 10..2, остаток 10 даёт X). */
function isbn10CheckDigit(first9) {
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(first9[i]) * (10 - i);
  }
  const rest = (11 - (sum % 11)) % 11;
  return rest === 10 ? 'X' : String(rest);
}

/** Преобразует ISBN-10 в ISBN-13: префикс 978 и пересчёт контрольной цифры. */
function toIsbn13(isbn) {
  const clean = normalizeIsbn(isbn);
  if (clean.length === 13) return clean;
  if (clean.length !== 10) return '';
  const body = '978' + clean.slice(0, 9);
  return body + isbn13CheckDigit(body);
}

function hasValidCheckDigit(clean) {
  if (clean.length === 13) {
    return String(isbn13CheckDigit(clean.slice(0, 12))) === clean[12];
  }
  return isbn10CheckDigit(clean.slice(0, 9)) === clean[9];
}

/**
 * Разбирает отсканированный код.
 *
 * Возвращает { ok: true, isbn13 } либо { ok: false, reason }, где reason —
 * готовое сообщение для пользователя.
 */
function parseScan(raw) {
  const clean = normalizeIsbn(raw);

  if (!clean) return { ok: false, reason: 'Пустой ввод' };

  if (!/^\d{9}[\dX]$|^\d{13}$/.test(clean)) {
    return { ok: false, reason: 'Не похоже на ISBN: нужно 10 или 13 символов' };
  }

  // Книжный EAN-13 начинается с 978/979. Всё прочее — товарный штрихкод:
  // в книжных базах он не ищется, сеть дёргать незачем.
  if (clean.length === 13 && !/^97[89]/.test(clean)) {
    return { ok: false, reason: 'Это штрихкод товара, а не книги' };
  }

  if (!hasValidCheckDigit(clean)) {
    return { ok: false, reason: 'Контрольная цифра не сходится — повторите скан' };
  }

  return { ok: true, isbn13: toIsbn13(clean) };
}

/** Ставит дефисы как у существующих строк таблицы: 978-5-17-070307-4. */
function formatIsbn13(isbn13) {
  const c = normalizeIsbn(isbn13);
  if (c.length !== 13) return c;
  return [c.slice(0, 3), c.slice(3, 4), c.slice(4, 6), c.slice(6, 12), c.slice(12)].join('-');
}
