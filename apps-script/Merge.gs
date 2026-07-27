/**
 * Слияние ответов источников в одну строку таблицы.
 *
 * Берём не первого ответившего, а лучшее значение по каждому полю отдельно:
 * у Читай-города точная кириллица, у FantLab структурные год и страницы,
 * у LiveLib жанры. Расхождения не прячем — показываем в превью.
 */

/** Есть ли кириллица: главный признак того, что автор не в транслите. */
function hasCyrillic(value) {
  return /[а-яё]/i.test(String(value || ''));
}

/**
 * Выбирает значение поля среди источников.
 *
 * Порядок источников в SOURCES уже задаёт приоритет. Опция preferCyrillic
 * поднимает кириллическое значение над латинским независимо от порядка:
 * Google Books у старых записей отдаёт «Andreĭ Butorin» вместо «Андрей
 * Буторин», и такой ответ проигрывает любому русскому.
 */
function pickField(results, field, preferCyrillic) {
  const candidates = results.filter(function (r) {
    return r.ok && String(r[field] || '').trim();
  });
  if (!candidates.length) return { value: '', from: '', others: [] };

  const ranked = preferCyrillic
    ? candidates.slice().sort(function (a, b) {
        return (hasCyrillic(b[field]) ? 1 : 0) - (hasCyrillic(a[field]) ? 1 : 0);
      })
    : candidates;

  const winner = ranked[0];
  const value = String(winner[field]).trim();

  const others = candidates
    .filter(function (r) { return r.source !== winner.source; })
    .map(function (r) { return { source: r.source, value: String(r[field]).trim() }; });

  return { value: value, from: winner.source, others: others };
}

/** Сравнение «по сути»: регистр, ё и пунктуация расхождением не считаются. */
function sameMeaning(a, b) {
  return normalizeText(a) === normalizeText(b);
}

/** Собирает уникальные значения из массивов всех источников (жанры, состав). */
function mergeLists(results, field, limit) {
  const seen = {};
  const out = [];

  results.forEach(function (r) {
    (r[field] || []).forEach(function (item) {
      const key = normalizeText(item);
      if (!key || seen[key]) return;
      seen[key] = true;
      out.push(String(item).trim());
    });
  });

  return limit ? out.slice(0, limit) : out;
}

/** Поля, где важна кириллица, а не просто порядок источников. */
const CYRILLIC_FIELDS = ['title', 'author', 'publisher', 'series', 'translator', 'binding'];

/** Все поля, которые собираем из источников поштучно. */
const MERGED_FIELDS = [
  'title', 'author', 'year', 'pages', 'lang', 'logline', 'cover', 'link',
  'publisher', 'series', 'origTitle', 'yearWritten', 'translator',
  'binding', 'ageLimit', 'circulation', 'extRating'
];

/**
 * Сливает результаты в объект метаданных.
 *
 * conflicts — поля, где источники разошлись по сути. Их показываем в превью
 * и даём выбрать: молчаливое «побеждает первый» на чужих данных опаснее
 * лишнего клика.
 */
function mergeResults(results, isbn13) {
  const meta = { isbn: isbn13, contents: [], genres: [] };
  const conflicts = [];

  MERGED_FIELDS.forEach(function (field) {
    const preferCyrillic = CYRILLIC_FIELDS.indexOf(field) !== -1;
    const picked = pickField(results, field, preferCyrillic);

    meta[field] = picked.value;
    meta[field + 'From'] = picked.from;

    const disagreeing = picked.others.filter(function (o) {
      return !sameMeaning(o.value, picked.value);
    });
    if (disagreeing.length) {
      conflicts.push({ field: field, chosen: picked, options: disagreeing });
    }
  });

  meta.contents = mergeLists(results, 'contents');
  meta.genres = mergeLists(results, 'genres', 8);

  // Язык: русские магазины его не публикуют, но сам факт нахождения книги
  // в них — достаточное свидетельство. Явное значение источника важнее.
  if (!meta.lang) {
    const foundInRu = results.some(function (r) {
      return r.ok && (r.source === 'Читай-город' || r.source === 'LiveLib');
    });
    meta.lang = foundInRu ? 'ru' : '';
  }

  meta.sources = results
    .filter(function (r) { return r.ok; })
    .map(function (r) { return r.source; });

  return { meta: meta, conflicts: conflicts, sources: meta.sources };
}

/** Ссылка на Читай-город — отдельная колонка, берём только у него. */
function chitaiGorodLink(results) {
  for (let i = 0; i < results.length; i++) {
    if (results[i].source === 'Читай-город' && results[i].ok) return results[i].link;
  }
  return '';
}

/**
 * Переводит метаданные в патч для fillBlanks: ключи — имена колонок листа.
 *
 * Колонки «Жанр» и «Метки» намеренно отсутствуют: там ваша собственная
 * таксономия, чужие ярлыки в неё не пишем. Жанры источников уходят в превью
 * подсказкой (meta.genres), а не в таблицу.
 */
function buildPatch(meta, results) {
  const patch = {};

  patch[COL.TITLE] = meta.title;
  patch[COL.AUTHOR] = meta.author;
  patch[COL.STATUS] = DEFAULT_STATUS;
  patch[COL.FORMAT] = DEFAULT_FORMAT;
  patch[COL.ADDED] = todayStamp();
  patch[COL.PAGES] = meta.pages;
  patch[COL.LANG] = meta.lang;
  patch[COL.LOGLINE] = meta.logline;
  patch[COL.YEAR_PUBLISHED] = meta.year;
  patch[COL.YEAR_WRITTEN] = meta.yearWritten;
  patch[COL.ISBN] = formatIsbn13(meta.isbn);
  patch[COL.LINK_CG] = chitaiGorodLink(results);

  // Колонки из setupColumns(). Если их ещё нет в шапке, fillBlanks просто
  // не найдёт такой заголовок и молча пропустит — падать тут нечему.
  patch['//Издательство'] = meta.publisher;
  patch['//Серия'] = meta.series;
  patch['//Оригинальное название'] = meta.origTitle;
  patch['//Переводчик'] = meta.translator;
  patch['//Переплёт'] = meta.binding;
  patch['//Возраст'] = meta.ageLimit;
  patch['//Тираж'] = meta.circulation;
  patch['//Состав'] = (meta.contents || []).join('; ');
  patch['//Оценка площадки'] = meta.extRating;
  patch['//Источник'] = (meta.sources || []).join(', ');

  return patch;
}
