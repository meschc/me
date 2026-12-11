(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- ASCII sky: slow noise field of characters, brighter near the cursor ---------- */
  const sky = document.getElementById('sky');
  if (sky) {
    const ctx = sky.getContext('2d');
    const CH = ' .·:-~=+*';
    let W, H, cols, rows, cell = 16;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const mouse = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4 };
    const resize = () => {
      W = innerWidth; H = innerHeight;
      cell = W < 700 ? 13 : 16;
      sky.width = W * dpr; sky.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(W / (cell * 0.62)) + 1; rows = Math.ceil(H / cell) + 1;
      ctx.font = `${cell - 3}px "Medeo Mono", monospace`;
      ctx.textBaseline = 'top';
    };
    const P = new Uint8Array(512); for (let i = 0; i < 256; i++) P[i] = i;
    for (let i = 255; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [P[i], P[j]] = [P[j], P[i]]; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const fade = t => t * t * (3 - 2 * t);
    const h = (x, y) => P[P[x & 255] + (y & 255)] / 255;
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      const u = fade(xf), v = fade(yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    let t = Math.random() * 100, scrollY = 0;
    addEventListener('pointermove', e => { mouse.tx = e.clientX; mouse.ty = e.clientY; }, { passive: true });
    addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
    addEventListener('resize', resize);
    resize();
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12;
      const off = scrollY * 0.004, cw = cell * 0.62;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          let n = noise(x * 0.06 + t * 0.6, y * 0.11 + off - t * 0.15) * 0.7 + noise(x * 0.17 - t, y * 0.23) * 0.3;
          n = (n - 0.46) * 2.4;
          const px = x * cw, py = y * cell;
          const dx = px - mouse.x, dy = py - mouse.y;
          const near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 170);
          n += near * 0.55;
          if (n <= 0.05) continue;
          const ch = CH[Math.min(CH.length - 1, Math.floor(n * CH.length))];
          if (ch === ' ') continue;
          ctx.fillStyle = near > 0.25 ? `rgba(31,107,255,${0.25 + near * 0.6})` : `rgba(20,20,20,${Math.min(0.22, 0.06 + n * 0.14)})`;
          ctx.fillText(ch, px, py);
        }
      }
      t += 0.0025;
      if (!reduce) requestAnimationFrame(draw);
    };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { resize(); draw(); });
  }

  /* ---------- scramble text (letters morph into place) ---------- */
  const GLYPHS = 'абвгдежзиклмнопрстуфхцчшщэюя#%&*+=<>/░▒▓';
  const scramble = (el, dur = 900) => {
    const nodes = [];
    const walk = n => n.childNodes.forEach(c => (c.nodeType === 3 ? nodes.push(c) : walk(c)));
    walk(el);
    const src = nodes.map(n => n.textContent);
    const total = src.reduce((s, x) => s + x.length, 0) || 1;
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / dur);
      let k = 0;
      nodes.forEach((n, i) => {
        n.textContent = [...src[i]].map(c => {
          const pos = k++ / total;
          if (c === ' ' || c === '\n' || p > pos * 0.7 + 0.3) return c;
          return GLYPHS[(Math.random() * GLYPHS.length) | 0];
        }).join('');
      });
      if (p < 1) requestAnimationFrame(tick);
      else nodes.forEach((n, i) => (n.textContent = src[i]));
    };
    requestAnimationFrame(tick);
  };
  if (!reduce) {
    document.querySelectorAll('[data-scramble]').forEach((el, i) => setTimeout(() => scramble(el, 1100), 150 + i * 120));
    document.querySelectorAll('[data-hover-scramble]').forEach(el => {
      let busy = false;
      el.addEventListener('mouseenter', () => { if (busy) return; busy = true; scramble(el, 420); setTimeout(() => (busy = false), 500); });
    });
  }

  /* ---------- reveal on scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));

  /* ---------- copy e-mail ---------- */
  const toast = document.querySelector('.toast');
  document.querySelectorAll('[data-copy]').forEach(a => a.addEventListener('click', e => {
    if (!navigator.clipboard) return;
    e.preventDefault();
    navigator.clipboard.writeText(a.dataset.copy).then(() => {
      if (!toast) return;
      toast.textContent = 'Скопировано: ' + a.dataset.copy;
      toast.classList.add('on'); setTimeout(() => toast.classList.remove('on'), 1800);
    }).catch(() => { location.href = a.href; });
  }));

  /* ---------- widgets card: ASCII ripple ---------- */
  document.querySelectorAll('.ascii-box canvas').forEach(cv => {
    const c = cv.getContext('2d'); let w = 0, hh = 0;
    const fit = () => {
      const r = cv.getBoundingClientRect(); w = r.width; hh = r.height;
      cv.width = w * 2; cv.height = hh * 2; c.setTransform(2, 0, 0, 2, 0, 0);
      c.font = '12px "Medeo Mono", monospace'; c.textBaseline = 'top';
    };
    fit(); addEventListener('resize', fit);
    const S = ' ·:+*#'; let t = 0;
    const loop = () => {
      c.clearRect(0, 0, w, hh);
      const cx = w / 2, cy = hh / 2;
      for (let y = 0; y < hh; y += 14) for (let x = 0; x < w; x += 8) {
        const d = Math.hypot(x - cx, (y - cy) * 1.2), a = Math.atan2(y - cy, x - cx);
        const v = Math.sin(d * 0.05 - t * 2 + Math.sin(a * 3 + t) * 0.8) * 0.5 + 0.5;
        const ch = S[Math.floor(v * v * S.length) % S.length]; if (ch === ' ') continue;
        c.fillStyle = `rgba(246,245,241,${0.12 + v * 0.35})`; c.fillText(ch, x, y);
      }
      t += 0.016; if (!reduce) requestAnimationFrame(loop);
    };
    loop();
  });

  document.querySelectorAll('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));
})();
