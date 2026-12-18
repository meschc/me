# kirmesch.ru — как устроен сайт

Карта механизмов для любой сессии, которая правит сайт. Добавил новый механизм или поменял старый —
обнови этот файл в том же PR. Тексты сайта и Markdown — в `content/README.md`.

## Сборка и выкладка
- Сайт статический, без сборщика: `index.html` + ES-модули в `js/`, роутер `js/router.js`, экраны в `js/views/`.
- `scripts/build.mjs` пишет готовую страницу на каждый адрес (`/<адрес>/index.html`, `/en/…`, 404, sitemap).
  CI падает, если страницы устарели: после правок запусти `node scripts/build.mjs` и закоммить результат.
- `.github/workflows/ci.yml`: сборка, `node --check`, смоук всех страниц (`.github/ci/smoke.mjs`).
  PR с веток `claude/*` вливаются сами при зелёных проверках, Pages пересобирается от push в main.
- Версия сайта — `site` в `js/data.js`: +0.01 за каждый влитый PR, `updated` — дата.
- Превью ссылок — `scripts/og.mjs` (og/<адрес>.jpg, отпечатки og/index.json), workflow `og.yml`; там же PDF резюме (`scripts/cv-pdf.mjs`).
  Все надписи превью — с сайта (i18n, данные работ, посты), своих текстов в og.mjs нет: поменял текст — превью пересоберётся после вливания.
  Перенос строк в превью — по смыслу (`phrases()`: граница фразы, запятая в последнюю очередь), короткие слова склеены (`glue()`).
- llms.txt для языковых моделей — `scripts/llms.mjs` (зовёт build.mjs): `/llms.txt`, `/llms-full.txt`, `/en/llms*.txt`.
  Только данные сайта (i18n, data.js, content/*.md, статьи блога), своих текстов нет; новый раздел сайта — добавь и туда.
- Резюме — `/kirill-meshcheryakov/` (старый `/resume.html` переадресует), PDF `assets/Kirill-Meshcheryakov-CV(-RU).pdf`.

## Данные
- Работы, соцсети, версия, резюме — `js/data.js`; строки интерфейса — `i18n/ru.json`, `i18n/en.json`.
- Блог: `telegram.yml` раз в 3 часа запускает `scripts/tg_import.py` → `blog/posts.json` + `blog/media/`
  (новые посты дописываются, у старых обновляются реакции и текст). Скрыть пост — id в `blog/hidden.json`.
  На сайт не попадают репосты, `#личное` и однострочные посты (`js/views/blog.js`).
- Статьи на /blog/: посты канала с тегом `#статья` (своя страница /blog/id/, в «Постах» не повторяются)
  + внешние тексты из `blog/articles.json`; по дате, 3 штуки и «Показать ещё».
- Активность на главной: `github-stats.yml` → `assets/github.json`; токены Claude — ночной `scripts/mac/push-tokens.sh` на маке (launchd 03:00, копия в «Код/me/scripts/push-tokens.sh»;
  без git pull, по дню берёт большее из старого и нового) → `assets/tokens.json`. Облачные сессии ccusage не видит: добавляем вручную раз в месяц.

## Дизайн-система (писать только на ней)
- Токены — `css/tokens.css` (длительности `--t-*`, кривые `--ease/--spring`, блюр `--blur-s/m/l`, `--stagger`);
  в JS — `ms()` / `tok()` из `js/core/env.js`. Тёмная тема — `css/dark.css` на тех же токенах.
- Контролы и 4 правила наведения — `css/controls.css`; кнопка-значок поверх картинки или в оверлее — `.icon-btn.raised` (`.lg` — 40 px); поповер один — `.pop` (`css/pop.css`);
  переход со стрелкой — `go()` в `js/views/parts.js` (→ внутри, ↗ наружу, ↑ наверх); сегменты — `js/ui/seg.js`.
- Появление из блюра — `js/fx/reveal.js` сам размечает блоки `#view`/`[data-stagger]`; для новых элементов — `revealNew()`.
- ASCII-небо — `js/fx/sky.js` (полоса `.sky-foot` внизу каждой страницы и угол `.p-sky` за часами, стили `css/sky.css`): погода из `weather.js` (событие `weather`),
  ясно → картина Моне «Пурвиль», пасмурно/снег/дождь → «Сент-Адресс» (серая), снег и дождь только при пасмурном; тёмная тема — ночь. Проверка: `?weather=clear|overcast|snow|rain`.
  Движок — `js/sky/` (unvalley/ascii-sky, MIT, переведён в JS; наши правки помечены «kirmesch.ru»), картинки — `assets/sky/`, пересборка — `scripts/sky/README.md`. На телефоне плотность 2x.
- Звёзды-пасхалки — `js/fx/stars.js`: список STARS, условия в `initStars()`, найденные в localStorage `stars`,
  счётчик «★ n/10» в подвале (`footer()` в parts.js) с поповером на `.pop`, стили `css/stars.css`; тексты — `stars.*` в i18n (пишет Кирилл).
  Новая звезда: id в STARS + строки name/hint/msg в ru.json и en.json + условие (или `award(id)` из своего модуля).
- Звуки — таблица RULES в `js/fx/sound.js`; мобильное меню — `js/ui/mnav.js` (стопка пилюль, тяжёлых фильтров нет).
- Исключение: резюме `/kirill-meshcheryakov/` — отдельный документ со своим `<style>` (из него же печатается PDF), цвета в нём совпадают со значениями токенов.
- Проверка: скриншоты 1440 и 390, обе темы (`python3 -m http.server 8765` + Playwright).
