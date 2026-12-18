// js/sky/index.js — вход в ASCII-небо. Движок — github.com/unvalley/ascii-sky (MIT, LICENSE рядом):
// engine/cells/shade/air.js — его код, переведённый из TypeScript в JS; наши правки помечены «kirmesch.ru».
// Этот файл свой: небо по картинам Моне из assets/sky/ (их делает scripts/sky/make-sky.mjs), две погоды:
//   clear    — «Прогулка по скалам в Пурвиле»: ясное небо, облака плывут слоями;
//   overcast — «Пляж в Сент-Адрессе»: серое небо, поверх плывут те же облака, только серые.
// Тема: light / dark (ночь со звёздами) / overcast / overcastNight.
import { skyCells } from './cells.js';
import { CONTROLS, measureShapes, startSky } from './engine.js';
import { NIGHT } from './shade.js';

const ROOT = '/assets/sky/';
let meta;
const getMeta = () => (meta ||= fetch(`${ROOT}sky.json`).then((r) => r.json()));

const fetched = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`sky: ${url} ${r.status}`);
  return r;
};
const pixelsOf = async (url) => {
  const bitmap = await createImageBitmap(await (await fetched(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const { width, height } = bitmap;
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(bitmap, 0, 0);
  bitmap.close();
  return { pixels: x.getImageData(0, 0, width, height).data, width, height };
};

// одна загрузка на погоду: ушли с ясного на пасмурное и обратно — ничего не качаем заново
const loaded = {};
const loadSky = (kind) => (loaded[kind] ||= (async () => {
  const m = await getMeta();
  const url = (k, f) => `${ROOT}${k}/${f}?v=${m.version[k]}`;
  const [text, light, dark, near, far] = await Promise.all([
    fetched(url(kind, 'sky.txt')).then((r) => r.text()),
    pixelsOf(url(kind, 'sky-light.webp')),
    pixelsOf(url(kind, 'sky-dark.webp')),
    // облака одни на обе погоды — вырезаны из ясной картины
    pixelsOf(url('clear', 'clouds-near.webp')),
    pixelsOf(url('clear', 'clouds-far.webp')),
  ]);
  const cells = skyCells({
    still: {
      columns: m.columns, rows: m.rows, cellWidth: m.cellWidth, cellHeight: m.cellHeight, text,
      rgb: { light: light.pixels, dark: dark.pixels, sunset: light.pixels, overcast: light.pixels, overcastNight: dark.pixels },
    },
    near, far,
    shapes: measureShapes(m.cellWidth, m.cellHeight),
  });
  return { cells, width: m.columns * m.cellWidth, cell: { width: m.cellWidth, height: m.cellHeight } };
})().catch((e) => { delete loaded[kind]; throw e; }));

// canvas — куда рисовать; kind — clear | overcast; theme — см. выше. Вернёт { ready, stop }.
export const mountSky = (canvas, { kind = 'clear', theme = 'light', faintFrom } = {}) => {
  const loading = new AbortController();
  let running;
  const ready = loadSky(kind).then(({ cells, width, cell }) => {
    if (loading.signal.aborted) return;
    running = startSky(canvas, cells, width, cell, { theme, faintFrom, ignore: CONTROLS, night: NIGHT });
  });
  return {
    ready,
    stop: () => { loading.abort(); running?.stop(); },
  };
};
