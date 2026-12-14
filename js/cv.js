// cv.js — запуск resume.html: язык как у сайта (?lang=, затем выбор RU/EN), резюме из js/views/cv.js и кнопка PDF.
import { useLang, lang, t, switchLang } from './i18n.js';
import { cv } from './data.js';
import * as view from './views/cv.js';
import { typoDom } from './core/typo.js';

await useLang();
const root = document.getElementById('cv');
root.innerHTML = view.html();
// без висячих предлогов и союзов в конце строки, как на сайте
typoDom(root);
document.title = view.title();
// внутри страницы /cv/ сайта переключатель языка свой, второй не нужен
if (window.top !== window) document.documentElement.classList.add('embedded');

root.querySelector('[data-lang]')?.addEventListener('click', (e) => { e.preventDefault(); switchLang(); });

// PDF всегда одинаковый, десктопный: готовый файл на языке страницы. Кнопка его просто скачивает
function downloadPdf() {
  const a = document.createElement('a');
  a.href = `/${cv.pdf[lang] || cv.pdf.ru}`; a.download = t('cv.pdfName');
  document.body.appendChild(a); a.click(); a.remove();
}
['download', 'share'].forEach((id) => document.getElementById(id)?.addEventListener('click', downloadPdf));
