# Движок редактора кейсов
`js/vendor/editor.js` — Tiptap 3.35.3 (MIT) одним файлом; грузится только в режиме правки.
Пересборка: `npm i @tiptap/core @tiptap/pm @tiptap/starter-kit @tiptap/extension-placeholder esbuild` в пустой папке, рядом `entry.js` отсюда, затем
`npx esbuild entry.js --bundle --minify --format=esm --legal-comments=eof --outfile=<сайт>/js/vendor/editor.js`
