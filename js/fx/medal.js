// medal.js — 3D-медаль за все звёзды: серебряная монета со звездой-искрой (та же форма, что значок 'star').
// three.js грузится только здесь и только когда открыт экран награды (js/vendor/three-medal.js, сборка — scripts/medal/).
// Монета влетает с оборотами, потом покачивается; её можно крутить пальцем или мышью, после броска она докручивается сама.
// mountMedal(canvas) → функция, которая останавливает анимацию и освобождает видеокарту. Без WebGL — null (покажут SVG).
import { reduce } from '../core/env.js';

// искра из icons.js ('star'): четыре луча на квадратичных кривых, в координатах 24×24 → центр в нуле, радиус 1
const sparkle = (T, k = 1) => {
  const p = (x, y) => [((x - 12) / 10) * k, (-(y - 12) / 10) * k];
  const s = new T.Shape();
  s.moveTo(...p(12, 2));
  s.quadraticCurveTo(...p(13.2, 10.8), ...p(22, 12));
  s.quadraticCurveTo(...p(13.2, 13.2), ...p(12, 22));
  s.quadraticCurveTo(...p(10.8, 13.2), ...p(2, 12));
  s.quadraticCurveTo(...p(10.8, 10.8), ...p(12, 2));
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
  renderer.toneMappingExposure = 1.05;

  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
  cam.position.set(0, 0, 6.2);
  const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(2, 3, 4); scene.add(key);

  // монета: светлое серебро с мягким блеском; ободок — тонкие кольца с обеих сторон
  const silver = new T.MeshPhysicalMaterial({ color: 0xdfe5ee, metalness: 1, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const blue = new T.MeshPhysicalMaterial({ color: 0x0f6fe6, metalness: 0.35, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const medal = new T.Group();
  const coin = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 0.2, 96, 1), silver);
  coin.rotation.x = Math.PI / 2;
  medal.add(coin);
  const ringGeo = new T.TorusGeometry(1.2, 0.045, 16, 96);
  for (const z of [0.1, -0.1]) { const r = new T.Mesh(ringGeo, silver); r.position.z = z; medal.add(r); }
  // звезда выпуклая на обеих сторонах: так при повороте нет «пустой» изнанки
  const starGeo = new T.ExtrudeGeometry(sparkle(T, 0.92), { depth: 0.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 6, curveSegments: 32 });
  const front = new T.Mesh(starGeo, blue); front.position.z = 0.1; medal.add(front);
  const back = new T.Mesh(starGeo, blue); back.rotation.y = Math.PI; back.position.z = -0.1; medal.add(back);
  scene.add(medal);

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
    const sway = reduce ? 0 : Math.sin(t * 0.9) * 0.28;
    medal.rotation.y = spin + extra + sway;
    medal.rotation.x = reduce ? 0 : Math.sin(t * 0.7) * 0.08;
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
    [starGeo, ringGeo, coin.geometry, silver, blue, env].forEach((x) => x.dispose());
    pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
  };
}
