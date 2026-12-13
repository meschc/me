// paper.js — постер как лист бумаги: сетка в WebGL прогибается под курсором и тянется за движением.
// Холст включается при первом наведении; без WebGL и при reduced-motion остаётся обычная картинка.
const VS = `attribute vec2 a;uniform vec2 m;uniform vec2 v;uniform float s;uniform float k;varying vec2 uv;varying float sh;
float h(vec2 p){vec2 d=(p-m)*vec2(k,1.);float g=exp(-dot(d,d)/.06);float w=dot(p-m,v);return s*g*(1.+w*3.)+(abs(v.x)+abs(v.y))*.9*sin((p.x+p.y)*3.14)*g;}
void main(){uv=a;float z=h(a);float e=.01;vec3 n=normalize(vec3(h(a-vec2(e,0.))-h(a+vec2(e,0.)),h(a+vec2(0.,e))-h(a-vec2(0.,e)),2.*e));
sh=.78+.4*dot(n,normalize(vec3(-.4,.5,.8)));vec2 p=(a-.5)*vec2(2.,-2.)*.86;gl_Position=vec4(p/(1.-z*.9),0.,1.);}`;
const FS = `precision mediump float;uniform sampler2D t;varying vec2 uv;varying float sh;void main(){vec4 c=texture2D(t,uv);gl_FragColor=vec4(c.rgb*sh,1.);}`;
const N = 40;

function mount(el) {
  const img = el.querySelector('img');
  const cv = document.createElement('canvas'); cv.className = 'paper-gl';
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
  if (!gl || !img.complete) return null;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  const pts = [], idx = [];
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) pts.push(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * (N + 1) + x; idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  // текстура в квадрат 1024 (степень двойки), чтобы были мип-уровни и мелкий текст не рябил
  const tc = document.createElement('canvas'); tc.width = tc.height = 1024; tc.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = (n) => gl.getUniformLocation(pr, n);
  el.append(cv);
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio, 2);
  cv.width = r.width * dpr; cv.height = r.height * dpr; gl.viewport(0, 0, cv.width, cv.height);
  gl.uniform1f(u('k'), r.width / r.height);
  // m — точка прогиба (догоняет курсор с запаздыванием), v — скорость, s — сила
  const st = { tx: -1, ty: -1, mx: .5, my: .5, vx: 0, vy: 0, s: 0, ts: 0, raf: 0 };
  const draw = () => {
    const px = st.mx, py = st.my;
    st.mx += (st.tx - st.mx) * .12; st.my += (st.ty - st.my) * .12;
    st.vx = st.vx * .8 + (st.mx - px) * 1.2; st.vy = st.vy * .8 + (st.my - py) * 1.2;
    st.ts *= .95; st.s += (st.ts - st.s) * .12;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u('m'), st.mx, st.my); gl.uniform2f(u('v'), st.vx, st.vy); gl.uniform1f(u('s'), st.s);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    const idle = st.s < .001 && st.ts < .001 && Math.abs(st.vx) + Math.abs(st.vy) < .0005 && Math.abs(st.tx - st.mx) + Math.abs(st.ty - st.my) < .001;
    st.raf = idle ? 0 : requestAnimationFrame(draw);
  };
  draw(); el.classList.add('gl');
  return {
    move(x, y) { if (st.tx < 0) { st.mx = st.tx = x; st.my = st.ty = y; } st.ts = Math.min(.26, st.ts + Math.hypot(x - st.tx, y - st.ty) * 1.4); st.tx = x; st.ty = y; if (!st.raf) st.raf = requestAnimationFrame(draw); },
    leave() { st.ts = 0; if (!st.raf) st.raf = requestAnimationFrame(draw); },
  };
}

export function initPaper() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const live = new WeakMap();
  let cur = null;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest?.('.paper');
    if (cur && cur !== el) { live.get(cur)?.leave(); cur = null; }
    if (!el) return;
    if (!live.has(el)) live.set(el, mount(el));
    const p = live.get(el); if (!p) return;
    const r = el.getBoundingClientRect();
    p.move((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); cur = el;
  }, { passive: true });
}
