{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- tiny spring engine: every motion has stiffness and damping ---------- */
  const springs = new Set();
  class Spring {
    constructor(v = 0, { k = 170, c = 26, onUpdate } = {}) {
      this.x = v; this.t = v; this.v = 0; this.k = k; this.c = c; this.onUpdate = onUpdate;
    }
    to(t) { this.t = t; if (reduce) { this.set(t); return; } springs.add(this); kick(); }
    set(v) { this.x = this.t = v; this.v = 0; springs.delete(this); this.onUpdate && this.onUpdate(v); }
    step(dt) {
      const a = this.k * (this.t - this.x) - this.c * this.v;
      this.v += a * dt; this.x += this.v * dt;
      if (Math.abs(this.v) < 0.01 && Math.abs(this.t - this.x) < 0.01) { this.x = this.t; this.v = 0; springs.delete(this); }
      this.onUpdate && this.onUpdate(this.x);
    }
  }
  let running = false, last = 0;
  const loop = now => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
    springs.forEach(s => { s.step(dt / 2); s.step(dt / 2); });
    if (springs.size) requestAnimationFrame(loop); else running = false;
  };
  const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };

  /* ---------- background: quiet dot field that gives way under the cursor ---------- */
  const cv = $('#field');
  if (cv) {
    const ctx = cv.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const G = 24; let W, H, pts = [];
    const m = { x: -999, y: -999, sx: -999, sy: -999, on: false };
    const build = () => {
      W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      for (let y = G / 2; y < H + G; y += G) for (let x = G / 2; x < W + G; x += G) pts.push({ x, y, ox: 0, oy: 0, vx: 0, vy: 0, h: 0 });
    };
    build(); addEventListener('resize', build);
    if (fine) addEventListener('pointermove', e => { m.x = e.clientX; m.y = e.clientY; if (!m.on) { m.sx = m.x; m.sy = m.y; } m.on = true; }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { m.on = false; });
    let t = 0;
    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      m.sx += (m.x - m.sx) * 0.18; m.sy += (m.y - m.sy) * 0.18;
      t += 0.004;
      for (const p of pts) {
        const dx = p.x - m.sx, dy = p.y - m.sy, d2 = dx * dx + dy * dy, R = 120;
        let fx = 0, fy = 0, near = 0;
        if (m.on && d2 < R * R) { const d = Math.sqrt(d2) || 1; near = 1 - d / R; const f = near * near * 9; fx = dx / d * f; fy = dy / d * f; }
        p.vx += (fx - p.ox) * 0.12; p.vy += (fy - p.oy) * 0.12; p.vx *= 0.72; p.vy *= 0.72;
        p.ox += p.vx; p.oy += p.vy; p.h += (near - p.h) * 0.12;
        const wave = (Math.sin(p.x * 0.012 + t * 3) + Math.sin(p.y * 0.017 - t * 2)) * 0.25 + 0.5;
        const r = 0.75 + p.h * 1.3;
        ctx.fillStyle = p.h > 0.04 ? `rgba(34,145,255,${0.18 + p.h * 0.6})` : `rgba(23,24,27,${0.07 + wave * 0.06})`;
        ctx.beginPath(); ctx.arc(p.x + p.ox, p.y + p.oy, r, 0, 6.283); ctx.fill();
      }
      if (!reduce) requestAnimationFrame(frame);
    };
    frame();
  }

  /* ---------- header: frosted once you scroll ---------- */
  const top = $('.top');
  const onScroll = () => top && top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- segmented nav: pill slides on a spring to hovered / current section ---------- */
  const seg = $('.seg');
  if (seg) {
    const pill = seg.querySelector('i'), links = $$('a', seg);
    const px = new Spring(0, { k: 260, c: 28, onUpdate: v => (pill.style.transform = `translateX(${v}px)`) });
    const pw = new Spring(0, { k: 260, c: 28, onUpdate: v => (pill.style.width = v + 'px') });
    let current = links[0];
    const moveTo = (a, instant) => { const x = a.offsetLeft, w = a.offsetWidth; instant ? (px.set(x), pw.set(w)) : (px.to(x), pw.to(w)); };
    const setOn = a => { current = a; links.forEach(l => l.classList.toggle('on', l === a)); moveTo(a); };
    links.forEach(a => { a.addEventListener('mouseenter', () => moveTo(a)); a.addEventListener('click', () => setOn(a)); });
    seg.addEventListener('mouseleave', () => moveTo(current));
    links[0].classList.add('on');
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => moveTo(current, true));
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const a = links.find(l => l.getAttribute('href') === '#' + e.target.id);
      if (a && !seg.matches(':hover')) setOn(a);
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.map(a => a.getAttribute('href')).filter(h => h.startsWith('#')).map(h => $(h)).filter(Boolean).forEach(s => so.observe(s));
  }

  /* ---------- Moscow clock: digits drop in when they change ---------- */
  const clock = $('.clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    let prev = '';
    const tickClock = () => {
      const s = fmt.format(new Date());
      if (prev.length !== s.length) clock.innerHTML = [...s].map(c => `<span>${c}</span>`).join('');
      else [...s].forEach((c, i) => {
        if (c === prev[i]) return;
        const sp = clock.children[i]; sp.textContent = c;
        if (!reduce) { sp.classList.remove('tick'); void sp.offsetWidth; sp.classList.add('tick'); }
      });
      prev = s;
    };
    tickClock(); setInterval(tickClock, 1000);
  }

  /* ---------- toast ---------- */
  const toast = $('.toast');
  let tt;
  const say = text => {
    if (!toast) return;
    toast.querySelector('span').textContent = text;
    toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1800);
  };

  /* ---------- copy: label morphs into a check, then back ---------- */
  $$('[data-copy]').forEach(b => b.addEventListener('click', e => {
    e.preventDefault();
    const v = b.dataset.copy;
    const ok = () => { b.classList.add('done'); say('Почта скопирована'); setTimeout(() => b.classList.remove('done'), 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(v).then(ok, () => (location.href = 'mailto:' + v));
    else location.href = 'mailto:' + v;
  }));

  /* ---------- keyboard: space / enter sinks the button too ---------- */
  $$('.btn').forEach(b => {
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') b.classList.add('press'); });
    b.addEventListener('keyup', () => b.classList.remove('press'));
    b.addEventListener('blur', () => b.classList.remove('press'));
  });

  /* ---------- work cards: tilt toward the cursor, glare follows, press sinks ---------- */
  if (fine) $$('.work').forEach(card => {
    const pic = card.querySelector('.pic');
    const st = { rx: 0, ry: 0, s: 1 };
    const apply = () => (card.style.transform = `perspective(900px) rotateX(${st.rx}deg) rotateY(${st.ry}deg) scale(${st.s})`);
    const rx = new Spring(0, { k: 180, c: 18, onUpdate: v => { st.rx = v; apply(); } });
    const ry = new Spring(0, { k: 180, c: 18, onUpdate: v => { st.ry = v; apply(); } });
    const sc = new Spring(1, { k: 380, c: 24, onUpdate: v => { st.s = v; apply(); } });
    const amp = card.classList.contains('big') ? 2 : 4;
    card.addEventListener('pointermove', e => {
      const r = pic.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      ry.to(nx * amp); rx.to(-ny * amp);
      pic.style.setProperty('--gx', (nx + 0.5) * 100 + '%'); pic.style.setProperty('--gy', (ny + 0.5) * 100 + '%');
    });
    card.addEventListener('pointerleave', () => { rx.to(0); ry.to(0); sc.to(1); });
    card.addEventListener('pointerdown', () => sc.to(0.975));
    card.addEventListener('pointerup', () => sc.to(1));
  });

  /* ---------- tags: magnetic pull ---------- */
  if (fine) $$('.tag').forEach(t => {
    const p = { x: 0, y: 0 };
    const ap = () => (t.style.transform = `translate(${p.x}px,${p.y}px)`);
    const sx = new Spring(0, { k: 220, c: 14, onUpdate: v => { p.x = v; ap(); } });
    const sy = new Spring(0, { k: 220, c: 14, onUpdate: v => { p.y = v; ap(); } });
    t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); sx.to((e.clientX - r.left - r.width / 2) * 0.35); sy.to((e.clientY - r.top - r.height / 2) * 0.45); });
    t.addEventListener('pointerleave', () => { sx.to(0); sy.to(0); });
  });

  /* ---------- peek: hover an inline link, a preview floats after the cursor ---------- */
  const peek = $('.peek');
  if (peek && fine) {
    const pos = { x: 0, y: 0, s: 0.9 };
    const ap = () => (peek.style.transform = `translate(${pos.x}px,${pos.y}px) scale(${pos.s})`);
    const sx = new Spring(0, { k: 200, c: 22, onUpdate: v => { pos.x = v; ap(); } });
    const sy = new Spring(0, { k: 200, c: 22, onUpdate: v => { pos.y = v; ap(); } });
    const ss = new Spring(0.9, { k: 300, c: 20, onUpdate: v => { pos.s = v; ap(); } });
    $$('[data-peek]').forEach(a => {
      a.addEventListener('pointerenter', e => {
        peek.querySelector('img').src = a.dataset.peek; peek.querySelector('div').textContent = a.dataset.note || '';
        sx.set(Math.min(e.clientX + 16, innerWidth - 256)); sy.set(e.clientY + 18); ss.set(0.9); ss.to(1); peek.classList.add('on');
      });
      a.addEventListener('pointermove', e => { sx.to(Math.min(e.clientX + 16, innerWidth - 256)); sy.to(e.clientY + 18); });
      a.addEventListener('pointerleave', () => { peek.classList.remove('on'); ss.to(0.9); });
    });
  }

  /* ---------- blur-fade on scroll, staggered inside groups ---------- */
  $$('[data-stagger]').forEach(g => $$('.bf', g).forEach((el, i) => el.style.setProperty('--d', i * 0.07 + 's')));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -6% 0px' });
  $$('.bf').forEach(el => io.observe(el));

  /* ---------- widgets placeholder: ASCII ripple centred on the cursor ---------- */
  $$('.pic.dark canvas').forEach(c => {
    const x = c.getContext('2d'); let w = 0, h = 0, mx = 0.5, my = 0.5, tmx = 0.5, tmy = 0.5, t = 0;
    const fit = () => { const r = c.getBoundingClientRect(); w = r.width; h = r.height; c.width = w * 2; c.height = h * 2; x.setTransform(2, 0, 0, 2, 0, 0); x.font = '11px "Medeo Mono", monospace'; x.textBaseline = 'top'; };
    fit(); addEventListener('resize', fit);
    c.parentElement.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width; tmy = (e.clientY - r.top) / r.height; });
    c.parentElement.addEventListener('pointerleave', () => { tmx = 0.5; tmy = 0.5; });
    const S = ' ·:+*#';
    const f = () => {
      mx += (tmx - mx) * 0.08; my += (tmy - my) * 0.08;
      x.clearRect(0, 0, w, h);
      const cx = mx * w, cy = my * h;
      for (let yy = 0; yy < h; yy += 13) for (let xx = 0; xx < w; xx += 8) {
        const d = Math.hypot(xx - cx, (yy - cy) * 1.15);
        const v = Math.sin(d * 0.06 - t * 2.4) * 0.5 + 0.5;
        const ch = S[Math.floor(v * v * S.length) % S.length]; if (ch === ' ') continue;
        x.fillStyle = `rgba(233,233,234,${0.1 + v * 0.3})`; x.fillText(ch, xx, yy);
      }
      t += 0.016; if (!reduce) requestAnimationFrame(f);
    };
    f();
  });

  /* ---------- case: contents bar slides on a spring ---------- */
  const toc = $('.toc nav');
  if (toc) {
    const bar = toc.querySelector('.bar'), links = $$('a', toc);
    const by = new Spring(0, { k: 200, c: 24, onUpdate: v => (bar.style.transform = `translateY(${v}px)`) });
    const bh = new Spring(20, { k: 200, c: 24, onUpdate: v => (bar.style.height = v + 'px') });
    const go = a => { links.forEach(l => l.classList.toggle('on', l === a)); by.to(a.offsetTop + 4); bh.to(a.offsetHeight - 8); };
    links[0].classList.add('on');
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { by.set(links[0].offsetTop + 4); bh.set(links[0].offsetHeight - 8); });
    const to = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const a = links.find(l => l.getAttribute('href') === '#' + e.target.id); a && go(a);
    }), { rootMargin: '-30% 0px -60% 0px' });
    links.forEach(a => { const s = $(a.getAttribute('href')); s && to.observe(s); });
  }

  /* ---------- zoom: image flies out of its place on a spring and back ---------- */
  $$('[data-zoom]').forEach(box => box.addEventListener('click', () => {
    const img = box.querySelector('img'); if (!img) return;
    const r = img.getBoundingClientRect();
    const ov = document.createElement('div'); ov.className = 'zoom';
    const cl = img.cloneNode(); ov.appendChild(cl); document.body.appendChild(ov);
    const ratio = img.naturalWidth / img.naturalHeight || r.width / r.height;
    let tw = Math.min(innerWidth * 0.92, 1400), th = tw / ratio;
    if (th > innerHeight * 0.88) { th = innerHeight * 0.88; tw = th * ratio; }
    const tx = (innerWidth - tw) / 2, ty = (innerHeight - th) / 2;
    cl.style.width = tw + 'px'; cl.style.height = th + 'px';
    const s0 = r.width / tw;
    const st = { p: 0 };
    const ap = () => {
      const p = st.p, s = s0 + (1 - s0) * p;
      cl.style.transform = `translate(${r.left + (tx - r.left) * p}px,${r.top + (ty - r.top) * p}px) scale(${s})`;
    };
    const sp = new Spring(0, { k: 210, c: 26, onUpdate: v => { st.p = v; ap(); } });
    ap(); img.style.visibility = 'hidden';
    requestAnimationFrame(() => { ov.classList.add('on'); sp.to(1); });
    const esc = e => { if (e.key === 'Escape') close(); };
    const close = () => {
      ov.classList.remove('on'); sp.to(0); removeEventListener('keydown', esc);
      const wait = setInterval(() => { if (st.p < 0.01) { clearInterval(wait); img.style.visibility = ''; ov.remove(); } }, 30);
    };
    ov.addEventListener('click', close); addEventListener('keydown', esc);
  }));

  $$('[data-year]').forEach(el => (el.textContent = new Date().getFullYear()));
}
