# Сборка three.js для 3D-медали

Медаль за все звёзды (`js/fx/medal.js`) берёт из three.js только нужные классы (`entry.js`).
Готовый файл — `js/vendor/three-medal.js` (MIT, © three.js authors), грузится лениво, только когда открывается экран награды.

Пересобрать (например, на новую версию three):

```sh
cd scripts/medal
npm i --no-save three@0.187.0 esbuild
npx esbuild entry.js --bundle --format=esm --minify --legal-comments=inline --outfile=../../js/vendor/three-medal.js
```
