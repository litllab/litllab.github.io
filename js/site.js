// LiTL Lab: shared behaviour. Menu, the line field, reveal text, publications, contact.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = t => t * t * (3 - 2 * t);

  // Runs draw(ctx, w, h, seconds) on a canvas while it is on screen.
  window.stage = (canvas, draw, fps = 60) => {
    const c = canvas.getContext('2d');
    let w = 0, h = 0, on = false, raf = 0, last = 0;
    const paint = now => { if (w && h) { c.clearRect(0, 0, w, h); draw(c, w, h, now / 1000); } };
    const loop = now => {
      raf = 0;
      if (!on) return;
      if (now - last > 1000 / fps - 4) { last = now; paint(now); }
      raf = requestAnimationFrame(loop);
    };
    new ResizeObserver(() => {
      w = canvas.clientWidth; h = canvas.clientHeight;
      const d = Math.min(2, devicePixelRatio || 1);
      canvas.width = w * d; canvas.height = h * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      paint(still ? 2600 : performance.now());
    }).observe(canvas);
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting && !still;
      if (on && !raf) raf = requestAnimationFrame(loop);
    }).observe(canvas);
    return () => paint(still ? 2600 : performance.now());
  };

  /* menu */
  const menu = document.querySelector('.menu'), nav = document.querySelector('.nav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    menu.textContent = open ? 'Close' : 'Menu';
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

  /* The line field: a sheet of lines that parts like lips, or like the vocal folds.
     data-open is how far it parts (0 to 1). The home hero opens on load and again on scroll. */
  for (const canvas of document.querySelectorAll('canvas.lines')) {
    const hero = canvas.closest('.hero');
    const rest = +canvas.dataset.open;
    const born = performance.now() / 1000;
    let px = .5, energy = 0, seenX = null;
    (hero || canvas.parentElement).addEventListener('pointermove', e => {
      const x = (e.clientX - canvas.getBoundingClientRect().left) / canvas.clientWidth;
      if (seenX !== null) energy = clamp(energy + Math.abs(x - seenX) * 5);
      seenX = x; px = x;
    });
    const redraw = stage(canvas, (c, w, h, t) => {
      const gone = hero ? clamp(-hero.getBoundingClientRect().top / (hero.offsetHeight - h || 1)) : 0;
      const born01 = still ? 1 : ease(clamp((t - born - .25) / 1.9));
      const open = (rest * born01 + (1.75 - rest) * ease(clamp(gone * 1.25))) * h / 2;
      const phone = w < 700, cy = h * (+canvas.dataset.y || .5), n = phone ? 34 : 54;
      const reach = w * (hero ? (phone ? .86 : .56) : .5), step = phone ? 7 : 9;
      const sing = still ? .35 : (1 - born01) * 1.5 + .3 + energy + (window.introSpeak || 0);
      energy *= .955;
      const edge = (x, up) => {
        const u = (x - w / 2) / reach, k = Math.max(0, 1 - u * u);
        const bow = up ? 1 - .1 * Math.exp(-u * u * 90) : 1 + .05 * Math.exp(-u * u * 14);
        return open * Math.pow(k, 1.25) * bow;
      };
      const wave = (x, i) => {
        const u = x / w, near = Math.exp(-i / 13), d = u - px;
        return near * sing * (
          6 * Math.sin(u * 17 - t * 2.6 + i * .32) + 3.5 * Math.sin(u * 41 + t * 3.7 - i * .21)
        ) + energy * near * 20 * Math.exp(-d * d * 120) * Math.sin(t * 34 - i * .6);
      };
      // the opening
      c.beginPath();
      for (let x = 0; x <= w + step; x += step) c.lineTo(x, cy - edge(x, true) + wave(x, 0));
      for (let x = w + step; x > 0; x -= step) c.lineTo(x, cy + edge(x, false) - wave(x, 0));
      c.lineTo(0, cy + edge(0, false) - wave(0, 0));
      c.fillStyle = '#000'; c.fill();
      c.strokeStyle = '#fff'; c.lineJoin = 'round';
      for (let s = -1; s < 2; s += 2) {
        const room = s < 0 ? cy : h - cy;
        for (let i = 0; i < n; i++) {
          const d = Math.pow(i / n, 1.35) * room * 1.12;
          c.globalAlpha = .95 * Math.pow(1 - i / n, 1.7) + .05;
          c.lineWidth = i < 2 ? 1.8 : 1.05;
          c.beginPath();
          for (let x = 0; x <= w + step; x += step) {
            const a = edge(x, s < 0);
            c.lineTo(x, cy + s * (a + d * Math.max(.16, 1 - a / room * .8) - wave(x, i)));
          }
          c.stroke();
        }
      }
      c.globalAlpha = 1;
      if (hero) hero.style.setProperty('--say', still ? 1 : window.introOn ? 0 : clamp((t - Math.max(born + .95, window.introEnd || 0)) / .9) * (1 - clamp(gone * 2.4)));
    });
    if (hero && still) addEventListener('scroll', redraw, { passive: true });
  }

  /* header turns solid once the hero is behind it */
  const top = document.querySelector('.top'), opener = document.querySelector('.hero');
  if (opener) {
    const solid = () => top.classList.toggle('clear', opener.offsetHeight > 0 && scrollY < innerHeight * .5);
    addEventListener('scroll', solid, { passive: true });
    addEventListener('hashchange', solid);
    solid();
  }

  /* words that come up to full strength as they are read */
  for (const el of document.querySelectorAll('.speak')) {
    if (still) break;
    el.innerHTML = el.textContent.trim().split(/\s+/).map(x => `<span>${x.replace(/&/g, '&amp;')}</span>`).join(' ');
    const words = [...el.children];
    const light = () => {
      const r = el.getBoundingClientRect();
      const p = clamp((innerHeight * .86 - r.top) / (r.height + innerHeight * .34)) * (words.length + 4);
      words.forEach((s, i) => { s.style.opacity = .16 + .84 * clamp((p - i) / 4); });
    };
    addEventListener('scroll', light, { passive: true });
    addEventListener('resize', light);
    light();
  }

  /* publication waveform: names the line under the pointer or focus */
  for (const w of document.querySelectorAll('.wavebox')) {
    const say = w.querySelector('.wavesay'), base = say.textContent;
    const show = e => { const a = e.target.closest('a'); if (a) say.textContent = a.getAttribute('aria-label'); };
    w.addEventListener('pointerover', show);
    w.addEventListener('focusin', show);
    w.addEventListener('pointerleave', () => { say.textContent = base; });
  }

  /* publications: search and topic */
  const search = document.getElementById('pub-search');
  if (search) {
    const chips = [...document.querySelectorAll('.chips button')], years = [...document.querySelectorAll('.year')];
    const count = document.querySelector('.count');
    let topic = 'all';
    const apply = () => {
      const words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
      let shown = 0;
      for (const y of years) {
        let any = 0;
        for (const li of y.querySelectorAll('li')) {
          const text = (y.dataset.year + ' ' + li.textContent).toLowerCase();
          const ok = (topic === 'all' || li.dataset.topics.split(' ').includes(topic)) && words.every(q => text.includes(q));
          li.hidden = !ok; any += ok;
          document.querySelector(`.wavebox.nav-wave a[data-i="${li.dataset.i}"]`)?.classList.toggle('off', !ok);
        }
        y.hidden = !any; shown += any;
      }
      count.textContent = shown ? `${shown} publication${shown === 1 ? '' : 's'}` : 'No publications match. Try another word or choose All.';
    };
    search.addEventListener('input', apply);
    chips.forEach(b => b.addEventListener('click', () => {
      topic = b.dataset.topic;
      chips.forEach(x => x.setAttribute('aria-pressed', x === b));
      apply();
    }));
  }

  /* contact: opens the visitor's email app with the message filled in */
  const form = document.getElementById('contact-form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const v = id => document.getElementById(id).value.trim();
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('LiTL Lab website: message from ' + v('c-name'))}&body=${encodeURIComponent(`${v('c-message')}\n\n${v('c-name')}\n${v('c-email')}`)}`;
  });
}
