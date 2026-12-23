// One moving drawing per project, all made from the same white line.
{
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const rand = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const line = (c, pts) => { c.beginPath(); for (const p of pts) c.lineTo(p[0], p[1]); c.stroke(); };

  const draw = {
    // Two eyepieces, one virtual patient with a tracheostomy
    vr(c, w, h, t) {
      const R = Math.min(w * .235, h * .4), turn = Math.sin(t * .5) * .8;
      const wide = v => Math.max(v < .5 ? .47 * Math.sqrt(Math.max(0, 1 - Math.pow((v - .23) / .235, 2))) * (1 - .22 * clamp((v - .28) * 5)) : 0, v > .38 ? .2 : 0, v > .6 ? .2 + Math.pow((v - .6) / .4, .6) * 1 : 0);
      for (const e of [-1, 1]) {
        const cx = w / 2 + e * R * 1.07, cy = h / 2;
        c.save(); c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.clip();
        for (let i = 0; i < 44; i++) {
          const v = i / 43, r = wide(v) * R * .92, y = cy - R * .86 + v * R * 1.9, off = e * -R * .05;
          c.globalAlpha = .85 - Math.abs(v - .4) * .8; c.lineWidth = 1.1;
          c.beginPath();
          for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI; c.lineTo(cx + off + Math.cos(a) * r, y + Math.sin(a) * r * .24); }
          c.stroke();
        }
        c.globalAlpha = .5;
        for (let m = 0; m < 14; m++) {
          const a = (m / 14 * TAU + turn) % TAU; if (Math.sin(a) < 0) continue;
          c.beginPath();
          for (let i = 0; i < 44; i++) { const v = i / 43, r = wide(v) * R * .92; c.lineTo(cx - e * R * .05 + Math.cos(a) * r, cy - R * .86 + v * R * 1.9 + Math.sin(a) * r * .24); }
          c.stroke();
        }
        const sx = cx - e * R * .05 + Math.sin(turn) * R * .16, sy = cy + R * .27;
        c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(sx, sy, R * .055, 0, TAU); c.fill();
        const p = (t * .5) % 1; c.globalAlpha = 1 - p; c.lineWidth = 2; c.beginPath(); c.arc(sx, sy, R * (.06 + p * .3), 0, TAU); c.stroke();
        c.restore();
        c.globalAlpha = 1; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke();
      }
    },
    // A voice wave and a swallow, crossing and changing each other
    'voice-swallowing'(c, w, h, t) {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1) - .5; c.lineWidth = 1.2;
        c.globalAlpha = .95 - Math.abs(k) * 1.3;
        const a = [], b = [];
        for (let j = 0; j <= 130; j++) {
          const u = j / 130, x = u * w, cross = Math.exp(-Math.pow((u - .5) * 4.4, 2));
          const s = 1 / (1 + Math.exp((u - .5) * 9)), room = h * .2 * (1 - cross * .55);
          a.push([x, h * (.78 - .56 * s) + k * room + Math.sin(u * 58 - t * 6 + k * 3) * h * .032 * (1 - Math.abs(k)) * (.5 + .5 * Math.sin(u * 9 - t * 1.4))]);
          let bulge = 0;
          for (const o of [0, .5]) { const q = ((t * .13 + o) % 1) * 1.4 - .2; bulge += Math.exp(-Math.pow((u - q) * 9, 2)); }
          b.push([x, h * (.22 + .56 * s) + k * room * (.42 + 1.5 * bulge)]);
        }
        line(c, a); line(c, b);
      }
    },
    // A 62-point palate: how hard the tongue presses, sound by sound
    'speaking-effort'(c, w, h, t) {
      const shapes = [ // contact by row (front to back) and side distance
        (r, s) => r < 2 ? 1 : s > .8 ? .9 : .05,
        (r, s) => r < 3 ? (s > .3 ? .9 : .1) : s > .7 ? .8 : .04,
        (r, s) => r > 5 ? 1 - .25 * (7 - r) : s > .85 ? .5 : .03,
        (r, s) => r > 2 && s > .55 ? .85 : .05];
      const q = t * .55, i = Math.floor(q) % 4, f = clamp((q % 1) * 2.2), S = Math.min(w * .92, h * .95);
      for (let r = 0; r < 8; r++) {
        const m = r ? 8 : 6, half = S * (.17 + .25 * Math.sqrt(clamp(r / 7 + .04)));
        for (let k = 0; k < m; k++) {
          const u = (k / (m - 1)) * 2 - 1, x = w / 2 + u * half, y = h / 2 - S * .36 + r * S * .1 + Math.abs(u) ** 2 * S * .055;
          const p = lerp(shapes[i](r, Math.abs(u)), shapes[(i + 1) % 4](r, Math.abs(u)), f) * (.88 + .12 * Math.sin(t * 5 + r + k));
          c.globalAlpha = .3 + .7 * p; c.lineWidth = 1.2;
          c.beginPath(); c.arc(x, y, S * .036, 0, TAU); c.stroke();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, S * (.006 + .034 * p), 0, TAU); c.fill();
        }
      }
      c.globalAlpha = .8; c.lineWidth = 2.4; c.beginPath();
      for (let k = 0; k <= 60; k++) { const a = Math.PI + k / 60 * Math.PI; c.lineTo(w / 2 + Math.cos(a) * S * .49, h / 2 + S * .44 + Math.sin(a) * S * .92); }
      c.stroke();
    },
    // Where the eyes land while watching a swallow
    'eye-tracking'(c, w, h, t) {
      const S = Math.min(w / 1.25, h), ox = w / 2 - S * .5, oy = h / 2 - S * .5, P = (x, y) => [ox + x * S, oy + y * S];
      const throat = [[.1, .33], [.24, .27], [.42, .24], [.56, .29], [.62, .42], [.63, .6], [.61, .78], [.62, .98]];
      for (let i = 0; i < 13; i++) {
        c.globalAlpha = .5 - i * .032; c.lineWidth = 1.2;
        line(c, smooth(throat.map(([x, y]) => P(x + i * .013, y - i * .017))));
        line(c, smooth([[.12, .42], [.24, .4], [.38, .37], [.48, .42], [.51, .54], [.47, .64], [.5, .8], [.5, .98]].map(([x, y]) => P(x - i * .012, y + i * .013))));
      }
      const fix = [[.22, .345, .5], [.43, .31, .8], [.57, .39, .6], [.565, .55, 1], [.48, .62, .7], [.56, .72, 1.2], [.55, .57, .8], [.555, .88, .6], [.57, .74, .9]];
      const step = (t * 1.25) % (fix.length + 2), n = Math.min(fix.length, Math.floor(step) + 1);
      c.lineWidth = 1.8;
      for (let i = 0; i < n; i++) {
        const [x, y] = P(fix[i][0], fix[i][1]), g = clamp(step - i), r = S * .062 * fix[i][2] * Math.sqrt(g);
        if (i) { const [a, b] = P(fix[i - 1][0], fix[i - 1][1]), q = clamp(g * 6); c.globalAlpha = .9; line(c, [[a, b], [lerp(a, x, q), lerp(b, y, q)]]); }
        c.globalAlpha = i === n - 1 ? .95 : .4; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.globalAlpha = 1; c.beginPath(); c.arc(x, y, r + 3, 0, TAU); c.stroke();
      }
    },
    // Many papers in, few that answer the question
    'scoping-review'(c, w, h, t) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 420; i++) {
        const u = (rand(i) + t * .045) % 1, keep = rand(i + 900), v = rand(i + 400) * 2 - 1;
        const gone = clamp((u - lerp(.12, 1.15, Math.pow(keep, .32))) * 9);
        if (gone >= 1) continue;
        const throatY = lerp(.46, .07, clamp(u * 1.35) ** .8), x = w * (.04 + u * .92), y = h / 2 + v * h * throatY + gone * h * .1;
        c.globalAlpha = (1 - gone) * clamp(u * 12) * clamp((1 - u) * 14) * (.35 + .65 * u);
        c.beginPath(); c.arc(x, y, 1.6 + u * u * Math.min(w, h) * .013, 0, TAU); c.fill();
      }
      for (const u of [.3, .55, .8]) {
        const r = h * (lerp(.46, .07, clamp(u * 1.35) ** .8) + .05), x = w * (.04 + u * .92);
        c.globalAlpha = .75; c.lineWidth = 1.6; c.beginPath(); c.ellipse(x, h / 2, r * .16, r, 0, 0, TAU); c.stroke();
      }
    },
    // A quiet ring that finds its voice
    wellbeing(c, w, h, t) {
      const S = Math.min(w, h), life = .5 - .5 * Math.cos(t * .55);
      for (let i = 0; i < 34; i++) {
        const r = S * (.1 + i * .0105), a = life * S * .034 * Math.sin(Math.PI * i / 33);
        c.globalAlpha = .2 + .75 * Math.sin(Math.PI * (i + 1) / 35); c.lineWidth = 1.15;
        c.beginPath();
        for (let k = 0; k <= 170; k++) {
          const q = k / 170 * TAU, d = r + a * (Math.sin(q * 5 + t * 1.1 + i * .11) + .6 * Math.sin(q * 9 - t * 1.6 + i * .17) + .35 * Math.sin(q * 17 + t * 2.2));
          c.lineTo(w / 2 + Math.cos(q) * d, h / 2 + Math.sin(q) * d);
        }
        c.stroke();
      }
    }
  };
  function smooth(p) {
    const o = [];
    for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 8; k++) {
      const a = p[i - 1] || p[i], b = p[i], d = p[i + 1], e = p[i + 2] || d, u = k / 8;
      o.push([0, 1].map(j => .5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3)));
    }
    o.push(p[p.length - 1]);
    return o;
  }

  for (const canvas of document.querySelectorAll('canvas[data-project]')) {
    let name = canvas.dataset.project, fade = 1;
    const redraw = stage(canvas, (c, w, h, t) => {
      c.strokeStyle = '#fff'; c.lineJoin = 'round';
      fade = Math.min(1, fade + .07);
      canvas.style.opacity = fade;
      c.save(); draw[name](c, w, h, t); c.restore(); c.globalAlpha = 1;
    });
    // on the home page one drawing follows the list beside it
    const list = canvas.closest('.work')?.querySelectorAll('.index a');
    list?.forEach(a => ['pointerenter', 'focus'].forEach(n => a.addEventListener(n, () => {
      if (name === a.dataset.show) return;
      name = a.dataset.show; fade = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
      list.forEach(x => x.classList.toggle('on', x === a));
      redraw();
    })));
  }
}
