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

## Данные
- Работы, соцсети, версия, резюме — `js/data.js`; строки интерфейса — `i18n/ru.json`, `i18n/en.json`.
- Блог: `telegram.yml` раз в 3 часа запускает `scripts/tg_import.py` → `blog/posts.json` + `blog/media/`
  (новые посты дописываются, у старых обновляются реакции и текст). Скрыть пост — id в `blog/hidden.json`.
  На сайт не попадают репосты, `#личное` и однострочные посты (`js/views/blog.js`).
- Статьи на /blog/: посты канала с тегом `#статья` (своя страница /blog/id/, в «Постах» не повторяются)
  + внешние тексты из `blog/articles.json`; по дате, 3 штуки и «Показать ещё».
- Активность на главной: `github-stats.yml` → `assets/github.json`; токены Claude — ночной скрипт на маке → `assets/tokens.json`.

## Дизайн-система (писать только на ней)
- Токены — `css/tokens.css` (длительности `--t-*`, кривые `--ease/--spring`, блюр `--blur-s/m/l`, `--stagger`);
  в JS — `ms()` / `tok()` из `js/core/env.js`. Тёмная тема — `css/dark.css` на тех же токенах.
- Контролы и 4 правила наведения — `css/controls.css`; поповер один — `.pop` (`css/pop.css`);
  переход со стрелкой — `go()` в `js/views/parts.js` (→ внутри, ↗ наружу, ↑ наверх); сегменты — `js/ui/seg.js`.
- Появление из блюра — `js/fx/reveal.js` сам размечает блоки `#view`/`[data-stagger]`; для новых элементов — `revealNew()`.
- Звуки — таблица RULES в `js/fx/sound.js`; мобильное меню — `js/ui/mnav.js` (стопка пилюль, тяжёлых фильтров нет).
- Проверка: скриншоты 1440 и 390, обе темы (`python3 -m http.server 8765` + Playwright).
