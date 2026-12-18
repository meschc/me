# Небо по картине

`make-sky.mjs` — форк скрипта из github.com/unvalley/ascii-sky (MIT, `js/sky/LICENSE`). Пишет `assets/sky/<погода>/` и `assets/sky/sky.json`.

1. Картина: верх (небо) обрезать и растянуть в 1536 × 560, ниже добить до 1536 × 1024 чем угодно (скрипт берёт только верхние 560 px).
   Пурвиль: кадр 0,0–1480×462 из 1686 px по ширине; Сент-Адресс: 0,0–1686×520.
2. `npm i --no-save sharp`
3. `node scripts/sky/make-sky.mjs clear картина.png вырезки.png` — посмотреть, как вырезаны облака (прямоугольники — CUT_OUTS в скрипте).
4. `node scripts/sky/make-sky.mjs clear картина.png` и `… overcast картина.png`.
