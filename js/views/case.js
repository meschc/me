// case.js — кейс: шапка из данных, тело из pages/<id>.html, оглавление стоит слева от текста
import { icon } from '../icons.js';
import { workById } from '../data.js';
import { rows } from './parts.js';

const cache = {};
export async function html(id) {
  const w = workById(id);
  cache[id] ??= await fetch(`pages/${id}.html`).then((r) => (r.ok ? r.text() : '<p>Не удалось загрузить кейс.</p>'));
  return `
<div class="case">
  <div class="case-toc"></div>
  <header class="case-top" data-stagger>
    <a class="back bf" href="#/">${icon('arrow-left')} Все работы</a>
    <h1 class="bf">${w.title}</h1>
    <p class="sub bf">${w.lead}</p>
    <div class="bf">${rows([...w.rows, ['Живая версия', `<a class="ln" href="${w.href}" target="_blank" rel="noopener">${w.hrefLabel}</a>`]])}</div>
  </header>
  ${cache[id]}
</div>`;
}
