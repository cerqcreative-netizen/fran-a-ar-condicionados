/* França Ar Condicionado — topo cinematográfico
   Foto em camadas de profundidade (céu e cena), movimento de câmera com o mouse e a rolagem,
   brilho do sol, poeira dourada no ar e névoa fria saindo do aparelho de refrigeração da carreta. */
{
  const hero = document.getElementById('inicio');
  const plx = document.getElementById('plx');
  const cv = document.getElementById('heroFx');
  if (hero && plx && cv) start();

  function start() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const drive = (window.francaDrive ||= { kmh: 80, ac: true });
    const layers = [...plx.querySelectorAll('.plx__l')];
    const sceneEl = plx.querySelector('.plx__scene');
    const sunI = document.querySelector('#sun i');
    const ctx = cv.getContext('2d');
    const IMG_AR = 2400 / 1470;
    // pontos da foto (0–1): sol e aparelho de refrigeração na frente da carreta
    const SUN = { u: 0.3733, v: 0.4236 };
    const REEFER = { u: 0.653, v: 0.452 };

    // mesma conta do object-fit: cover para achar um ponto da foto na tela
    const mapPoint = (el, p) => {
      const r = el.getBoundingClientRect(), hr = hero.getBoundingClientRect();
      const cs = getComputedStyle(el.querySelector('img') || el);
      const ox = parseFloat(cs.objectPosition) / 100 || 0.72;
      const s = Math.max(r.width / IMG_AR, r.height);
      const rw = s * IMG_AR, rh = s;
      return { x: r.left - hr.left + (r.width - rw) * ox + p.u * rw, y: r.top - hr.top + (r.height - rh) + p.v * rh, scale: rw };
    };

    let W = 0, H = 0, dpr = 1;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const sky = layers[0], sp = mapPoint(sky, SUN), sr = sky.getBoundingClientRect(), hr = hero.getBoundingClientRect();
      sunI.style.left = `${sp.x - (sr.left - hr.left)}px`; sunI.style.top = `${sp.y - (sr.top - hr.top)}px`;
    };

    /* ---------- partículas ---------- */
    const small = matchMedia('(max-width: 760px)').matches;
    const rnd = (a, b) => a + Math.random() * (b - a);
    const dust = Array.from({ length: small ? 46 : 110 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 6.28 }));
    const bokeh = Array.from({ length: small ? 5 : 10 }, () => ({ x: Math.random(), y: rnd(0.15, 0.85), r: rnd(18, 60), p: Math.random() * 6.28 }));
    const mist = [];
    const emit = (src) => {
      if (mist.length > (small ? 70 : 140)) return;
      mist.push({ x: src.x + rnd(-6, 6), y: src.y + rnd(-10, 14), vx: rnd(10, 26), vy: rnd(-6, 4), r: rnd(2, 5) * (src.scale / 2400), a: 0, life: 0, max: rnd(2.2, 3.6) });
    };

    /* ---------- câmera: mouse, rolagem e respiração ---------- */
    const m = { x: 0, y: 0, tx: 0, ty: 0 };
    addEventListener('pointermove', e => { m.tx = e.clientX / innerWidth - 0.5; m.ty = e.clientY / innerHeight - 0.5; }, { passive: true });

    let t0 = performance.now(), last = t0, raf = 0, running = false;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const t = (now - t0) / 1000;
      m.x += (m.tx - m.x) * 0.05; m.y += (m.ty - m.y) * 0.05;
      const sy = Math.min(1.2, scrollY / Math.max(1, H));
      layers.forEach(el => {
        const d = +el.dataset.d || 1;
        const bx = Math.sin(t * 0.16) * 6 * d, by = Math.cos(t * 0.11) * 3 * d;
        el.style.transform = `translate3d(${(-m.x * 26 * d + bx).toFixed(2)}px, ${(-m.y * 14 * d + by + sy * H * 0.16 * d).toFixed(2)}px, 0)`;
      });

      ctx.clearRect(0, 0, W, H);
      const sun = mapPoint(layers[0], SUN);
      const speed = (drive.kmh || 80) / 80;
      // poeira dourada: mais forte perto do sol
      ctx.globalCompositeOperation = 'lighter';
      dust.forEach(p => {
        p.x -= dt * (0.004 + p.z * 0.012) * speed; p.y += Math.sin(t * 0.6 + p.p) * dt * 0.006;
        if (p.x < -0.02) { p.x = 1.02; p.y = Math.random(); }
        const x = p.x * W - m.x * 40 * p.z, y = p.y * H - m.y * 20 * p.z;
        const dsun = Math.hypot(x - sun.x, y - sun.y) / Math.max(W, H);
        const a = (0.12 + 0.5 * Math.max(0, 1 - dsun * 2.2)) * (0.5 + 0.5 * Math.sin(t * 1.3 + p.p));
        const r = 0.6 + p.z * 1.9;
        ctx.fillStyle = `rgba(255,${200 + p.z * 30 | 0},${140 + p.z * 40 | 0},${a.toFixed(3)})`;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      });
      bokeh.forEach(b => {
        const x = (b.x * W + Math.sin(t * 0.07 + b.p) * 40) - m.x * 70, y = b.y * H + Math.cos(t * 0.09 + b.p) * 20 - m.y * 35;
        const g = ctx.createRadialGradient(x, y, 0, x, y, b.r);
        g.addColorStop(0, 'rgba(255,190,120,.07)'); g.addColorStop(0.7, 'rgba(255,170,90,.04)'); g.addColorStop(1, 'rgba(255,160,80,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, b.r, 0, 6.283); ctx.fill();
      });
      // névoa fria do aparelho da carreta (liga e desliga com o botão A/C)
      ctx.globalCompositeOperation = 'source-over';
      if (drive.ac) { const src = mapPoint(sceneEl, REEFER); if (Math.random() < 0.7) emit(src); }
      for (let i = mist.length - 1; i >= 0; i--) {
        const q = mist[i]; q.life += dt;
        if (q.life > q.max) { mist.splice(i, 1); continue; }
        q.x += q.vx * dt * (1 + speed * 0.4); q.y += q.vy * dt; q.r += dt * 5;
        const k = q.life / q.max, a = Math.sin(Math.PI * k) * 0.06;
        const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, q.r);
        g.addColorStop(0, `rgba(226,238,255,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(226,238,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.fill();
      }
      if (running) raf = requestAnimationFrame(frame);
    };

    const run = on => {
      if (reduce) return;
      if (on && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
      if (!on && running) { running = false; cancelAnimationFrame(raf); }
    };
    size();
    addEventListener('resize', size);
    new ResizeObserver(size).observe(hero);
    let vis = true;
    new IntersectionObserver(([en]) => { vis = en.isIntersecting; run(vis && !document.hidden); }).observe(hero);
    document.addEventListener('visibilitychange', () => run(vis && !document.hidden));
    // reposiciona o sol depois que as fotos carregam
    layers.forEach(l => l.querySelector('img')?.addEventListener('load', size));
    if (reduce) { size(); }
  }
}
