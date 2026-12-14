// cv.js — запуск resume.html: язык как у сайта (?lang=, затем выбор RU/EN), резюме из js/views/cv.js и кнопка PDF.
import { useLang, lang, t, switchLang } from './i18n.js';
import { cv } from './data.js';
import * as view from './views/cv.js';

await useLang();
const root = document.getElementById('cv');
root.innerHTML = view.html();
document.title = view.title();
// внутри страницы /cv/ сайта переключатель языка свой, второй не нужен
if (window.top !== window) document.documentElement.classList.add('embedded');

root.querySelector('[data-lang]')?.addEventListener('click', (e) => { e.preventDefault(); switchLang(); });

// PDF всегда одинаковый, десктопный: готовый файл на языке страницы, а не снимок экрана.
// На телефоне открывается меню «Поделиться» с файлом, где его нет — файл просто скачивается.
async function sharePdf() {
  const url = `/${cv.pdf[lang] || cv.pdf.ru}`, name = t('cv.pdfName');
  try {
    const blob = await fetch(url).then((r) => r.blob());
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: t('cv.shareTitle') }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
// «Поделиться PDF» на компьютере и «Поделиться CV» на телефоне отдают один и тот же файл
['download', 'share'].forEach((id) => document.getElementById(id)?.addEventListener('click', sharePdf));
