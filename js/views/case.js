// case.js — кейс: шапка из словаря (works.<id>), тело из content/<язык>/<id>.md, оглавление стоит слева от текста
import { icon } from '../icons.js';
import { workById, works } from '../data.js';
import { t, lang, page, locale } from '../i18n.js';
import { md } from '../md.js';
import { listRow } from './home.js';
import { rows, mdOpts } from './parts.js';

const cache = {};
export async function html(id) {
  const w = workById(id);
  const key = `${lang}/${id}`;
  cache[key] ??= await page(id, true).then(({ src, ru }) => (src ? md(src, { ...mdOpts(ru), chapters: true }) : `<p>${t('ui.caseFail')}</p>`));
  return `
<div class="case">
  <header class="case-top" data-stagger>
    <a class="back bf" href="/works/">${icon('arrow-left')} ${t('ui.allWorks')}</a>
    <div class="case-id bf">${w.logo ? `<img class="case-logo" src="${w.logo}" alt="">` : ''}
      <h1 class="case-title">${w.title}</h1>
      <p class="sub">${w.lead}</p>
    </div>
    <div class="bf">${rows([...w.rows, [t('ui.live'), `<a class="ln" href="${w.href}" target="_blank" rel="noopener">${w.hrefLabel}</a>`],
      ...(w.updated ? [[t('ui.case'), t('ui.caseStatus', { status: w.status, date: new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(w.updated)).replace(' г.', '') })]] : [])])}</div>
  </header>
  <div class="case-body">
    <div class="case-toc"></div>
    ${cache[key]}
  </div>
  <section class="case-more" data-stagger>
    <h2 class="bf">${t('ui.otherWorks')}</h2>
    <div class="work-rows">${works.filter((o) => o.id !== id && !o.archive).map(listRow).join('')}</div>
    <a class="back bf" href="/works/">${icon('arrow-left')} ${t('ui.toHome')}</a>
  </section>
</div>`;
}
