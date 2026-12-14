// case.js — кейс: шапка из словаря (works.<id>), тело из content/<язык>/<id>.md, оглавление стоит слева от текста
import { icon } from '../icons.js';
import { workById, works } from '../data.js';
import { t, lang, page, locale } from '../i18n.js';
import { md } from '../md.js';
import { worksSection } from './home.js';
import { rows, mdOpts } from './parts.js';

const cache = {};
// строки с датами («Год», «Период») уходят из таблицы свойств наверх, к дате обновления кейса
const DATE = /^(Год|Период|Year|Period)$/;
const fmt = (d) => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d)).replace(' г.', '');
// период работы — под описанием; дата обновления кейса — в самом конце текста
const period = (w) => w.rows.find(([k]) => DATE.test(k))?.[1] || '';
const updated = (w) => w.updated ? `<p class="case-upd bf">${t('ui.caseUpdated', { date: fmt(w.updated) })}</p>` : '';
// живая версия — кнопкой справа от названия
const cta = (w) => w.href ? `<a class="btn sm case-cta" href="${w.href}" target="_blank" rel="noopener">${t('ui.open', { label: w.hrefLabel })} ${icon('arrow-up-right')}</a>` : '';
export async function html(id) {
  const w = workById(id);
  const key = `${lang}/${id}`;
  cache[key] ??= await page(id, true).then(({ src, ru }) => (src ? md(src, { ...mdOpts(ru), chapters: true }) : `<p>${t('ui.caseFail')}</p>`));
  return `
<div class="case">
  <header class="case-top" data-stagger>
    <a class="back bf" href="/works/">${icon('arrow-left')} ${t('ui.allWorks')}</a>
    <div class="case-id bf">${w.logo ? `<img class="case-logo" src="${w.logo}" alt="">` : ''}
      <div class="case-h"><h1 class="case-title">${w.title}</h1>${cta(w)}</div>
      <p class="sub">${w.lead}</p>
      ${period(w) ? `<p class="case-when">${period(w)}</p>` : ''}
    </div>
    ${rows(w.rows.filter(([k]) => !DATE.test(k)).slice(0, 4)).replace('<dl class="rows', '<dl class="rows bf')}
  </header>
  <div class="case-body">
    <div class="case-toc"></div>
    ${cache[key]}
    ${updated(w)}
  </div>
  ${w.blog ? `<section class="case-blog" data-stagger><h2 class="bf">${t('ui.inBlog')}</h2><div class="post-list" data-mentions="${w.blog.join(',')}"></div></section>` : ''}
  <section class="case-more" data-stagger>
${worksSection({ title: t('ui.otherWorks'), exclude: id })}
  </section>
  
</div>`;
}
