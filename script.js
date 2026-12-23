// LiTL Lab site: menu, airway drawing, publication filter, contact form
{
  /* ---------- mobile menu ---------- */
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.nav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));

  /* ---------- hero: a rotating larynx, trachea and bronchial tree ---------- */
  const canvas = document.getElementById('airway');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const pts = []; // x, y, z, brightness
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const add = (x, y, z, b) => pts.push(x, y, z, b);
    const norm = v => { const l = Math.hypot(...v) || 1; return v.map(c => c / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

    const tube = (from, dir, len, r0, r1, bend, step, around) => {
      let p = [...from], d = norm(dir);
      const n = Math.max(3, Math.round(len / step));
      for (let i = 0; i <= n; i++) {
        const t = i / n, r = (r0 + (r1 - r0) * t) * (1 + .07 * Math.sin(i * 1.55));
        const u = norm(cross(d, [.13, .2, 1])), v = cross(d, u);
        for (let k = 0; k < around; k++) {
          const a = (k + (i % 2) / 2) / around * 6.2832, c = Math.cos(a) * r, s = Math.sin(a) * r;
          add(p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s, i % 4 ? .5 : .95);
        }
        d = norm(d.map((c, j) => c + bend[j] / n));
        p = p.map((c, j) => c + d[j] * len / n);
      }
      return [p, d];
    };

    const branch = (from, dir, len, r, depth) => {
      const side = Math.sign(dir[0]) || 1;
      const bend = [(rnd() - .4) * .5 * side, rnd() * .45, (rnd() - .5) * .6];
      const [end, d] = tube(from, dir, len, r, r * .7, bend, depth > 2 ? .016 : .013, Math.max(4, Math.round(r * 330)));
      if (!depth) return;
      const spread = .5 + rnd() * .3, z = (rnd() - .5) * 1.1;
      branch(end, [d[0] + spread * side, d[1] - .25, d[2] + z], len * (.62 + rnd() * .2), r * .62, depth - 1);
      branch(end, [d[0] - spread * .55 * side, d[1] + .3, d[2] - z], len * (.68 + rnd() * .22), r * .68, depth - 1);
    };

    // trachea with its cartilage rings, open at the back
    for (let i = 0; i <= 52; i++) for (let k = 0; k < 40; k++) {
      const a = k / 40 * 6.2832, ring = i % 4 < 2, back = Math.sin(a) < -.8;
      const r = .088 * (ring && !back ? 1.09 : .98);
      add(Math.cos(a) * r, -.5 + i * .0128, Math.sin(a) * r * (back ? .8 : 1), ring && !back ? .95 : .38);
    }
    // cricoid: a signet ring, taller at the back
    for (let k = 0; k < 64; k++) {
      const a = k / 64 * 6.2832, h = .045 + .055 * (1 - Math.sin(a)) / 2;
      for (let y = 0; y <= h; y += .011) add(Math.cos(a) * .105, -.515 - y, Math.sin(a) * .105, .75);
    }
    // thyroid cartilage: two plates meeting at the front, notch above, horns behind
    for (let s = -1; s <= 1; s += 2) for (let i = 0; i <= 26; i++) {
      const t = i / 26, x = s * (.012 + .15 * Math.pow(t, .8)), z = .17 - .29 * t;
      const top = -.79 - .05 * Math.sin(Math.min(1, t * 2.2) * 1.57) + (t < .1 ? .035 : 0), low = -.585 - .03 * Math.sin(t * 3.14);
      for (let j = 0; j <= 17; j++) add(x, top + (low - top) * j / 17, z, j === 0 || j === 17 || i === 0 || i === 26 ? 1 : .42);
      if (i === 26) for (let j = 0; j < 13; j++) for (let q = -1; q < 2; q++) { add(x + q * .006, top - j * .009, z, .85); add(x + q * .006, low + j * .006, z, .7); }
    }
    // hyoid
    for (let k = 0; k <= 60; k++) {
      const a = -.35 + k / 60 * 3.84;
      for (let q = 0; q < 5; q++) add(Math.cos(a) * .165, -.985 + q * .008, -.02 + Math.sin(a) * .17, .8);
    }
    // epiglottis
    for (let i = 0; i <= 20; i++) for (let k = -8; k <= 8; k++) {
      const t = i / 20, w = .085 * Math.sin(Math.PI * Math.pow(t, .75) * .86 + .12), x = k / 8 * w;
      add(x, -.76 - t * .27, .1 - t * .06 - x * x * 5, Math.abs(k) === 8 ? .95 : .4);
    }
    branch([-.045, .16, 0], [-.78, .72, .04], .34, .064, 5);
    branch([.045, .16, 0], [.86, .62, -.04], .37, .06, 5);

    const N = pts.length / 4, still = matchMedia('(prefers-reduced-motion: reduce)');
    let W = 0, H = 0, dpr = 1, seen = true, last = 0, raf = 0;
    const draw = now => {
      const wide = W > 860, scale = wide ? Math.min(H * .43, W * .32) : Math.min(W * .47, H * .27);
      const cx = wide ? W * .73 : W * .5, cy = wide ? H * .535 : H * .285;
      const a = still.matches ? .35 : Math.sin(now / 5200) * .62, ca = Math.cos(a), sa = Math.sin(a);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#d5efe5';
      for (let i = 0; i < N; i++) {
        const o = i * 4, x = pts[o] * ca + pts[o + 2] * sa, z = pts[o + 2] * ca - pts[o] * sa, f = 2.6 / (2.6 - z);
        ctx.globalAlpha = Math.max(.06, Math.min(1, pts[o + 3] * (.82 + z * .9)));
        const size = wide ? 1.6 * f : 1.15 * f;
        ctx.fillRect(cx + x * scale * f, cy + pts[o + 1] * scale * f, size, size);
      }
      ctx.globalAlpha = 1;
    };
    const loop = now => {
      raf = 0;
      if (now - last > 32) { last = now; draw(now); }
      if (seen && !still.matches) raf = requestAnimationFrame(loop);
    };
    const start = () => { if (!raf) raf = requestAnimationFrame(loop); };
    new ResizeObserver(() => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = W * dpr; canvas.height = H * dpr;
      draw(last); start();
    }).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) start(); }).observe(canvas);
  }

  /* ---------- publications: search and topic filter ---------- */
  const search = document.getElementById('pub-search');
  if (search) {
    const chips = [...document.querySelectorAll('.chips button')];
    const years = [...document.querySelectorAll('.year')];
    const count = document.querySelector('.count');
    let topic = 'all';
    const apply = () => {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const y of years) {
        let any = 0;
        for (const li of y.querySelectorAll('li')) {
          const text = (y.dataset.year + ' ' + li.textContent).toLowerCase();
          const ok = (topic === 'all' || li.dataset.topics.split(' ').includes(topic)) && words.every(w => text.includes(w));
          li.hidden = !ok;
          any += ok;
        }
        y.hidden = !any;
        shown += any;
      }
      count.textContent = shown ? `${shown} publication${shown === 1 ? '' : 's'}` : 'No publications match. Try another word or choose All.';
    };
    search.addEventListener('input', apply);
    chips.forEach(b => b.addEventListener('click', () => {
      topic = b.dataset.topic;
      chips.forEach(c => c.setAttribute('aria-pressed', c === b));
      apply();
    }));
  }

  /* ---------- contact: opens the visitor's email app with the message filled in ---------- */
  const form = document.getElementById('contact-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    const body = `${v('c-message')}\n\n${v('c-name')}\n${v('c-email')}`;
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('LiTL Lab website: message from ' + v('c-name'))}&body=${encodeURIComponent(body)}`;
  });
}
