// medal.js — 3D-награда за все звёзды: серебряная монета, на обеих сторонах выпуклая звезда Кирилла с глазом (assets/star.svg).
// three.js грузится только здесь и только когда открыт экран награды (js/vendor/three-medal.js, сборка — scripts/medal/).
// Медаль влетает с оборотами, потом покачивается; её можно крутить пальцем или мышью, после броска она докручивается сама.
// mountMedal(canvas) → функция, которая останавливает анимацию и освобождает видеокарту. Без WebGL — null (покажут SVG).
import { reduce } from '../core/env.js';

// звезда Кирилла (assets/star.svg, 2885×2885): восемь лучей — четыре длинных, четыре коротких; центр в нуле, радиус 1
const STAR = [[1764.78, 1577.4], [2010.41, 2016.99], [1576.24, 1774.4], [1442.5, 2885], [1308.33, 1770.81], [867.739, 2016.99], [1113.8, 1576.63], [0, 1442.5], [1110.49, 1308.77], [867.739, 874.325], [1307.61, 1120.11], [1442.5, 0], [1576.96, 1116.52], [2010.41, 874.325], [1768.09, 1308], [2885, 1442.5]];
const u = (v) => (v - 1442.5) / 1442.5;
const starShape = (T) => { const s = new T.Shape(); STAR.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](u(x), -u(y))); s.closePath(); return s; };
// глаз в центре: миндалина от 1187 до 1691 по ширине, кривые через верх 1284 и низ 1605 (как в svg)
const eyeShape = (T) => {
  const s = new T.Shape();
  s.moveTo(u(1186.98), -u(1445.66));
  s.bezierCurveTo(u(1186.98), -u(1445.66), u(1301.93), -u(1284.32), u(1440.14), -u(1284.32));
  s.bezierCurveTo(u(1578.35), -u(1284.32), u(1691.17), -u(1445.66), u(1691.17), -u(1445.66));
  s.bezierCurveTo(u(1691.17), -u(1445.66), u(1578.35), -u(1605.4), u(1440.14), -u(1605.4));
  s.bezierCurveTo(u(1301.93), -u(1605.4), u(1186.98), -u(1445.66), u(1186.98), -u(1445.66));
  return s;
};

export async function mountMedal(canvas) {
  let T;
  try { T = await import('../vendor/three-medal.js'); } catch { return null; }
  let renderer;
  try { renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  const size = () => canvas.clientWidth || 240;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(size(), size(), false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;

  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 1; // синему ниже ставим envMapIntensity 0.55, иначе комната засвечивает его до пастели
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 0, 6.2);
  const key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(3, 4, 5); scene.add(key);

  // серебряная монета с ободком, на обеих сторонах выпуклая синяя звезда Кирилла с глазом (выбрал Кирилл из трёх видов: серебро, эмаль, стекло)
  const M = (o) => new T.MeshPhysicalMaterial(o);
  const mats = {
    silver: M({ color: 0xf2f4f8, metalness: 1, roughness: 0.16, clearcoat: 0.6, envMapIntensity: 1.3 }),
    blue: M({ color: 0x0d6cf2, metalness: 0.15, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.3 }),
    white: M({ color: 0xffffff, metalness: 0, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    iris: M({ color: 0x0a5fd6, metalness: 0.2, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02 }),
  };
  const R = 1.3, H = 0.2, K = 0.84; // радиус и толщина монеты, размер звезды на ней
  const geos = [];
  const g = (x) => (geos.push(x), x);
  const medal = new T.Group();
  const coin = new T.Mesh(g(new T.CylinderGeometry(R, R, H, 96)), mats.silver); coin.rotation.x = Math.PI / 2; medal.add(coin);
  const D = 0.04, B = 0.03; // высота звезды над монетой и скос
  const starGeo = g(new T.ExtrudeGeometry(starShape(T), { depth: D, bevelEnabled: true, bevelThickness: B, bevelSize: 0.02, bevelSegments: 6 }));
  const eyeGeo = g(new T.ExtrudeGeometry(eyeShape(T), { depth: 0.01, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.01, bevelSegments: 5, curveSegments: 32 }));
  const irisGeo = g(new T.SphereGeometry(1, 40, 24));
  const rimGeo = g(new T.TorusGeometry(R - 0.05, 0.05, 16, 120));
  for (const side of [1, -1]) {
    const st = new T.Mesh(starGeo, mats.blue);
    st.scale.set(K, K, 1);
    st.position.z = side * (H / 2);
    if (side < 0) st.rotation.y = Math.PI;
    medal.add(st);
  }
  for (const side of [1, -1]) {
    const top = H / 2 + D + B;
    const eye = new T.Group();
    eye.add(new T.Mesh(eyeGeo, mats.white));
    const ir = new T.Mesh(irisGeo, mats.iris);
    ir.scale.set(u(1525.13) - u(1440.14), u(1567.63) - u(1444.86), 0.035);
    ir.position.z = 0.035;
    eye.add(ir);
    eye.scale.set(K, K, 1);
    eye.position.z = side * top;
    if (side < 0) eye.rotation.y = Math.PI;
    medal.add(eye);
    const ring = new T.Mesh(rimGeo, mats.silver); ring.position.z = side * H / 2; medal.add(ring);
  }
  scene.add(medal);
  // свет: мягкий сверху, ключевой справа-сверху и контровой сзади — чтобы грани и толщина читались
  scene.add(new T.HemisphereLight(0xffffff, 0x223355, 0.6));
  const rim = new T.DirectionalLight(0xbfe0ff, 2.2); rim.position.set(-3, 2, -4); scene.add(rim);

  // движение: влёт с тремя оборотами (без него при reduce), затем покачивание; перетаскивание крутит монету, бросок — по инерции
  const t0 = performance.now();
  let spin = reduce ? 0 : -Math.PI * 6, vel = 0, drag = null, extra = 0, raf = 0, alive = true;
  const onDown = (e) => { drag = { x: e.clientX, t: performance.now() }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); };
  const onMove = (e) => {
    if (!drag) return;
    const now = performance.now(), dx = e.clientX - drag.x;
    extra += dx * 0.012; vel = (dx * 0.012) / Math.max(8, now - drag.t) * 16;
    drag = { x: e.clientX, t: now };
  };
  const onUp = () => { drag = null; canvas.classList.remove('grab'); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  const frame = (now) => {
    if (!alive) return;
    const t = (now - t0) / 1000;
    spin *= 0.93; // влёт гаснет за ~1,5 с
    if (!drag) { extra += vel; vel *= 0.95; extra *= 0.97; } // бросок докручивается и возвращается к покачиванию
    const sway = reduce ? -0.35 : Math.sin(t * 0.8) * 0.55; // крупное покачивание: видно толщину и блики на гранях
    medal.rotation.y = spin + extra + sway;
    medal.rotation.x = reduce ? 0.15 : 0.12 + Math.sin(t * 0.6) * 0.12;
    medal.position.y = reduce ? 0 : Math.sin(t * 1.3) * 0.05;
    medal.scale.setScalar(reduce ? 1 : Math.min(1, 0.6 + t * 0.8));
    renderer.render(scene, cam);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    alive = false; cancelAnimationFrame(raf);
    canvas.removeEventListener('pointerdown', onDown);
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerup', onUp);
    canvas.removeEventListener('pointercancel', onUp);
    [...geos, ...Object.values(mats), env].forEach((x) => x.dispose());
    pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
  };
}
