// homepage.mjs — комнаты «Домашней страницы» по своим адресам: homepage/index.html → homepage/<комната>/index.html.
// Страница одна и та же (комнату открывает по адресу её скрипт), отличаются название, описание, адрес и превью ссылки.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOMS = { photos: 'Фотографии', movies: 'Кино', games: 'Игры', music: 'Музыка' };

export function buildHomepage({ ROOT, SITE }) {
  const src = readFileSync(join(ROOT, 'homepage/index.html'), 'utf8');
  for (const [id, name] of Object.entries(ROOMS)) {
    let s = src;
    const put = (a, b) => { if (!s.includes(a)) throw new Error(`homepage: нет «${a}»`); s = s.replaceAll(a, b); };
    put('<title>Домашняя страница</title>', `<title>${name}</title>`);
    put('content="Домашняя страница - Кирилл Мещеряков"', `content="${name} - Кирилл Мещеряков"`);
    put('content="Домашняя страница Кирилла Мещерякова: фотографии, кино, музыка, игры и книги."', `content="${name} на домашней странице Кирилла Мещерякова."`);
    put('content="Фотографии, кино, музыка, игры и книги."', 'content="Домашняя страница"');
    // в поиске только сама домашняя страница: у комнат тот же текст
    put('<meta name="description"', '<meta name="robots" content="noindex">\n<meta name="description"');
    put(`href="${SITE}/homepage/"`, `href="${SITE}/homepage/${id}/"`);
    put(`content="${SITE}/homepage/"`, `content="${SITE}/homepage/${id}/"`);
    put(`${SITE}/homepage/og.jpg`, `${SITE}/homepage/${id}/og.jpg`);
    put(`"name":"Домашняя страница","url":"${SITE}/homepage/"`, `"name":"${name}","url":"${SITE}/homepage/${id}/"`);
    mkdirSync(join(ROOT, 'homepage', id), { recursive: true });
    writeFileSync(join(ROOT, 'homepage', id, 'index.html'), s);
  }
}
