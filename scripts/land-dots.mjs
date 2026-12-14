// land-dots.mjs — точки суши для глобуса на странице «Кто я» (js/fx/globe.js).
// Берёт контуры суши Natural Earth 110m (world-atlas/land-110m.json, TopoJSON) и раскладывает
// равномерную сетку точек: шаг 2.4° по широте, по долготе — с поправкой на косинус широты.
// Запуск: node scripts/land-dots.mjs путь/к/land-110m.json → assets/land-dots.json
import { readFileSync, writeFileSync } from 'node:fs';
const topo = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { scale: [kx, ky], translate: [dx, dy] } = topo.transform;
const arcs = topo.arcs.map((a) => { let x = 0, y = 0; return a.map(([qx, qy]) => [(x += qx) * kx + dx, (y += qy) * ky + dy]); });
const arc = (i) => (i < 0 ? arcs[~i].slice().reverse() : arcs[i]);
const ring = (ids) => ids.flatMap((i, n) => (n ? arc(i).slice(1) : arc(i)));
const rings = [];
for (const g of topo.objects.land.geometries) {
  const polys = g.type === 'Polygon' ? [g.arcs] : g.arcs;
  for (const p of polys) for (const r of p) rings.push(ring(r));
}
const inside = (lon, lat) => {
  let c = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i], [xj, yj] = r[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const pts = [];
const STEP = 2.4;
for (let lat = -84; lat <= 84; lat += STEP) {
  const n = Math.max(1, Math.round((360 * Math.cos((lat * Math.PI) / 180)) / STEP));
  for (let k = 0; k < n; k++) { const lon = -180 + (k + 0.5) * (360 / n); if (inside(lon, lat)) pts.push(+lat.toFixed(1), +lon.toFixed(1)); }
}
writeFileSync(new URL('../assets/land-dots.json', import.meta.url), JSON.stringify(pts));
console.log('точек:', pts.length / 2);
