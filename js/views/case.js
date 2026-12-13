// case.js — кейс: шапка из данных, тело из pages/<id>.html, оглавление стоит слева от текста
import { icon } from '../icons.js';
import { workById, works } from '../data.js';
import { listRow } from './home.js';
import { rows } from './parts.js';

const cache = {};
export async function html(id) {
  const w = workById(id);
  cache[id] ??= await fetch(`pages/${id}.html`).then((r) => (r.ok ? r.text() : '<p>Не удалось загрузить кейс.</p>'));
  return `
<div class="case">
  <header class="case-top" data-stagger>
    <a class="back bf" href="#/">${icon('arrow-left')} Все работы</a>
    <div class="case-id bf">${w.logo ? `<img class="case-logo" src="${w.logo}" alt="">` : ''}
      <h1 class="case-title">${w.title}</h1>
      <p class="sub">${w.lead}</p>
    </div>
    <div class="bf">${rows([...w.rows, ['Живая версия', `<a class="ln" href="${w.href}" target="_blank" rel="noopener">${w.hrefLabel}</a>`],
      ...(w.updated ? [['Кейс', `${w.status}, обновлён ${new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(w.updated)).replace(' г.', '')}`]] : [])])}</div>
  </header>
  <div class="case-body">
    <div class="case-toc"></div>
    ${cache[id]}
  </div>
  <section class="case-more">
    <h2>Другие проекты</h2>
    <div class="work-rows">${works.filter((o) => o.id !== id).map(listRow).join('')}</div>
    <a class="back" href="#/">${icon('arrow-left')} На главную</a>
  </section>
</div>`;
}
