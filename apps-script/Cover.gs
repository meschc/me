/**
 * Обложка: скачать по ссылке, наложить мокап, залить на сайт.
 *
 * Ссылку даёт человек — автоподбор обложек не используется, он ошибался
 * слишком часто.
 *
 * Разделение труда вынужденное: скачивание и заливка идут сервером
 * (UrlFetchApp, без CORS), а наложение мокапа — в сайдбаре на canvas,
 * потому что в Apps Script canvas нет. Картинки уезжают в браузер как
 * data-URI: они, в отличие от чужого URL, не портят canvas, и toBlob
 * не падает.
 */

// Репозиторий переименован: прежнее имя create.kirmesch.ru работает только
// через редирект GitHub, а он перестанет действовать, если кто-нибудь заведёт
// новый репозиторий с таким названием. Обращаемся по настоящему имени.
const COVER_REPO = 'meschc/lab';
const COVER_DIR = 'assets/covers';
const COVER_BRANCH = 'main';
const COVER_SITE = 'https://create.kirmesch.ru';
const COVER_MOCKUP_URL = COVER_SITE + '/assets/img/coverMockup.svg';

/** Имя свойства скрипта с токеном GitHub. */
const GITHUB_TOKEN_PROPERTY = 'GITHUB_TOKEN';

/**
 * Токен берётся из свойств скрипта, а не из адресной строки.
 *
 * В cover.html он приходил параметром ?token= и оседал в истории браузера,
 * заголовке Referer и логах. Здесь он не покидает проект.
 */
function getGithubToken() {
  const raw = PropertiesService.getScriptProperties().getProperty(GITHUB_TOKEN_PROPERTY);
  if (!raw) {
    throw new Error(
      'Нет токена GitHub. Настройки проекта → Свойства скрипта → добавить ' +
      GITHUB_TOKEN_PROPERTY
    );
  }

  // Пробелы и перевод строки цепляются при вставке и дают 401 на ровном месте.
  return raw.trim();
}

/**
 * Заголовки для GitHub.
 *
 * Схема Bearer, а не token: она работает и с классическими токенами,
 * и с fine-grained, которым «token» уже не подходит.
 */
function githubHeaders(token) {
  return {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

/**
 * Диагностика токена. Запускать из меню и смотреть «Выполнения».
 *
 * Проверяет три вещи по отдельности, чтобы не гадать: виден ли токен вообще,
 * узнаёт ли его GitHub и есть ли доступ на запись в нужный репозиторий.
 * Сам токен не печатается.
 */
function checkGithubToken() {
  let token;
  try {
    token = getGithubToken();
  } catch (e) {
    Logger.log('✕ %s', e.message);
    return { ok: false };
  }

  Logger.log('Токен найден: %s символов, начинается на «%s»',
    token.length, token.slice(0, 4));

  const who = UrlFetchApp.fetch('https://api.github.com/user', {
    method: 'get', headers: githubHeaders(token), muteHttpExceptions: true
  });

  if (who.getResponseCode() !== 200) {
    Logger.log('✕ GitHub не узнал токен: %s. Скорее всего он истёк или отозван — ' +
      'выпустите новый.', who.getResponseCode());
    return { ok: false };
  }

  Logger.log('✓ Аккаунт: %s', JSON.parse(who.getContentText()).login);

  const repo = UrlFetchApp.fetch('https://api.github.com/repos/' + COVER_REPO, {
    method: 'get', headers: githubHeaders(token), muteHttpExceptions: true
  });

  if (repo.getResponseCode() !== 200) {
    Logger.log('✕ Репозиторий %s недоступен: %s. Токену не хватает прав на него.',
      COVER_REPO, repo.getResponseCode());
    return { ok: false };
  }

  const canPush = JSON.parse(repo.getContentText()).permissions || {};
  Logger.log(canPush.push
    ? '✓ Запись в ' + COVER_REPO + ' разрешена — всё готово'
    : '✕ Доступ к ' + COVER_REPO + ' только на чтение, нужны права на запись');

  return { ok: !!canPush.push };
}

/** Скачивает картинку и отдаёт data-URI. */
function fetchAsDataUri(url) {
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('Ссылка должна начинаться с http:// или https://');
  }

  const response = UrlFetchApp.fetch(url, {
    method: 'get',
    headers: { 'User-Agent': BROWSER_UA },
    muteHttpExceptions: true,
    followRedirects: true
  });

  const code = response.getResponseCode();
  if (code !== 200) throw new Error('Картинка не скачалась: HTTP ' + code);

  const blob = response.getBlob();
  const type = blob.getContentType() || '';
  if (type.indexOf('image/') !== 0) {
    throw new Error('По ссылке не картинка, а ' + (type || 'неизвестный тип'));
  }

  return 'data:' + type + ';base64,' + Utilities.base64Encode(blob.getBytes());
}

/**
 * Готовит обе картинки для сайдбара: саму обложку и шаблон мокапа.
 *
 * Мокап тоже тянем сервером — иначе он приедет с чужого домена и испортит
 * canvas ровно так же, как обложка.
 */
function prepareCover(url) {
  try {
    return {
      ok: true,
      cover: fetchAsDataUri(String(url || '').trim()),
      mockup: fetchAsDataUri(COVER_MOCKUP_URL)
    };
  } catch (e) {
    return { ok: false, reason: String(e && e.message ? e.message : e) };
  }
}

/** SHA нужен, чтобы перезаписать существующий файл, а не получить отказ. */
function existingFileSha(path, token) {
  const response = UrlFetchApp.fetch(
    'https://api.github.com/repos/' + COVER_REPO + '/contents/' + path,
    {
      method: 'get',
      headers: githubHeaders(token),
      muteHttpExceptions: true
    }
  );

  if (response.getResponseCode() !== 200) return '';
  return JSON.parse(response.getContentText()).sha || '';
}

/**
 * Заливает обработанную обложку в репозиторий сайта.
 *
 * Возвращается адрес на домене сайта, а не raw.githubusercontent: сайт отдаёт
 * файл через свой CDN, и грузится он заметно быстрее — ради этого всё и
 * затевалось.
 */
function uploadCover(payload) {
  try {
    if (!payload || !payload.base64) return { ok: false, reason: 'Нечего заливать' };

    const token = getGithubToken();
    const stamp = normalizeIsbn(payload.isbn13 || '') || String(Date.now());
    const path = COVER_DIR + '/processed_' + stamp + '.webp';
    const sha = existingFileSha(path, token);

    const body = {
      message: 'Обложка: ' + stamp,
      content: payload.base64,
      branch: COVER_BRANCH
    };
    if (sha) body.sha = sha;

    const response = UrlFetchApp.fetch(
      'https://api.github.com/repos/' + COVER_REPO + '/contents/' + path,
      {
        method: 'put',
        contentType: 'application/json',
        headers: githubHeaders(token),
        payload: JSON.stringify(body),
        muteHttpExceptions: true
      }
    );

    const code = response.getResponseCode();
    if (code !== 200 && code !== 201) {
      return {
        ok: false,
        reason: 'GitHub ответил ' + code + ': ' + response.getContentText().slice(0, 200)
      };
    }

    return { ok: true, url: COVER_SITE + '/' + path };
  } catch (e) {
    return { ok: false, reason: String(e && e.message ? e.message : e) };
  }
}
