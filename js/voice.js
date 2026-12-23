// The playable vocal tract: larynx makes the tone, tongue and lips shape it.
// A simplified source and filter model for exploring, not a measurement tool.
{
  const canvas = document.getElementById('tract');
  if (canvas) {
    const el = id => document.getElementById(id);
    const VOWELS = { ee: [246, 304, .72], eh: [262, 330, .62], ah: [322, 366, .9], oh: [338, 330, .34], oo: [334, 304, .14] };
    const now = { x: 322, y: 366, lips: .9, hz: 118 }, aim = { ...now };
    let audio = null, playing = false, loud = 0, drag = false, view = { s: 1, ox: 0, oy: 0 };
    const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    /* sound */
    const formants = () => {
      const up = (now.y - 296) / 82, back = (now.x - 240) / 102, r = 1 - now.lips;
      return [lerp(280, 760, clamp(up, 0, 1)) - 40 * r, lerp(2350, 900, clamp(back, 0, 1)) * (1 - .22 * r), 2700 - 250 * r, 3500];
    };
    const build = () => {
      const a = new (window.AudioContext || window.webkitAudioContext)();
      const src = a.createOscillator(), amp = a.createGain(), out = a.createGain(), look = a.createAnalyser();
      const N = 40, re = new Float32Array(N), im = new Float32Array(N);
      for (let i = 1; i < N; i++) im[i] = 1 / Math.pow(i, 1.25);
      src.setPeriodicWave(a.createPeriodicWave(re, im));
      const vib = a.createOscillator(), depth = a.createGain();
      vib.frequency.value = 5.1; depth.gain.value = 1.6; vib.connect(depth).connect(src.frequency);
      const bands = [[1, 9], [.6, 12], [.22, 14], [.1, 14]].map(([g, q]) => {
        const f = a.createBiquadFilter(), v = a.createGain();
        f.type = 'bandpass'; f.Q.value = q; v.gain.value = g;
        src.connect(f); f.connect(v); v.connect(amp);
        return f;
      });
      amp.gain.value = 0; out.gain.value = .9; look.fftSize = 1024;
      const soft = a.createDynamicsCompressor();
      amp.connect(soft).connect(out).connect(look).connect(a.destination);
      src.start(); vib.start();
      return { a, src, amp, bands, look, data: new Uint8Array(1024) };
    };
    const tune = () => {
      if (!audio) return;
      const t = audio.a.currentTime;
      audio.src.frequency.setTargetAtTime(now.hz, t, .03);
      formants().forEach((f, i) => audio.bands[i].frequency.setTargetAtTime(f, t, .025));
      audio.amp.gain.setTargetAtTime(playing ? 2.1 : 0, t, playing ? .05 : .09);
    };
    const button = el('v-play');
    const play = on => {
      playing = on;
      if (on) try { audio = audio || build(); audio.a.resume(); } catch { audio = null; }
      button.textContent = on ? 'Stop the voice' : 'Hear the voice';
      button.setAttribute('aria-pressed', on);
      tune();
    };
    button.addEventListener('click', () => play(!playing));
    document.addEventListener('visibilitychange', () => document.hidden && playing && play(false));
    new IntersectionObserver(([e]) => !e.isIntersecting && playing && play(false)).observe(canvas);

    /* controls */
    const presets = [...document.querySelectorAll('[data-vowel]')];
    const mark = name => presets.forEach(b => b.setAttribute('aria-pressed', b.dataset.vowel === name));
    presets.forEach(b => b.addEventListener('click', () => {
      [aim.x, aim.y, aim.lips] = VOWELS[b.dataset.vowel];
      el('v-lips').value = aim.lips * 100; el('v-tongue').value = (aim.x - 240) / 1.04;
      mark(b.dataset.vowel);
    }));
    el('v-hz').addEventListener('input', e => { aim.hz = +e.target.value; });
    el('v-lips').addEventListener('input', e => { aim.lips = e.target.value / 100; mark(); });
    el('v-tongue').addEventListener('input', e => { aim.x = 240 + e.target.value * 1.04; mark(); });
    const move = e => {
      const r = canvas.getBoundingClientRect();
      aim.x = clamp((e.clientX - r.left - view.ox) / view.s, 240, 344);
      aim.y = clamp((e.clientY - r.top - view.oy) / view.s, 300, 380);
      el('v-tongue').value = (aim.x - 240) / 1.04;
      mark();
    };
    canvas.addEventListener('pointerdown', e => {
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left - view.ox) / view.s, y = (e.clientY - r.top - view.oy) / view.s;
      if (Math.hypot(x - now.x, y - now.y) > 70) return;
      drag = true; canvas.setPointerCapture(e.pointerId); move(e); e.preventDefault();
    });
    canvas.addEventListener('pointermove', e => drag && move(e));
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = false; });
    // a finger on the tongue drags it; anywhere else still scrolls the page
    canvas.addEventListener('touchstart', e => {
      const r = canvas.getBoundingClientRect(), q = e.touches[0];
      if (Math.hypot((q.clientX - r.left - view.ox) / view.s - now.x, (q.clientY - r.top - view.oy) / view.s - now.y) <= 70) e.preventDefault();
    }, { passive: false });

    /* drawing, in a 560 x 660 space */
    const curve = (c, p) => {
      c.moveTo(...p[0]);
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i - 1] || p[i], b = p[i], d = p[i + 1], e = p[i + 2] || d;
        c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d);
      }
    };
    const at = (p, u) => {
      const i = Math.min(p.length - 2, Math.floor(u * (p.length - 1))), f = u * (p.length - 1) - i;
      return [lerp(p[i][0], p[i + 1][0], f), lerp(p[i][1], p[i + 1][1], f)];
    };
    stage(canvas, (c, w, h, t) => {
      for (const k in now) now[k] += (aim[k] - now[k]) * .16;
      if (playing) tune();
      loud += ((playing ? 1 : 0) - loud) * .08;
      const s = Math.min(w / 520, h / 640), ox = (w - 500 * s) / 2 - 40 * s + 20 * s, oy = (h - 640 * s) / 2 + 4 * s;
      view = { s, ox, oy };
      c.save(); c.translate(ox, oy); c.scale(s, s);
      c.lineCap = c.lineJoin = 'round';
      const jaw = clamp((now.y - 300) / 80, 0, 1) * 13, gap = 3 + now.lips * 15, out = (1 - now.lips) * 13;
      const X = now.x, Y = now.y;

      // upper wall of the airway: lip, teeth, palate, velum, pharynx
      const roof = [[150 - out, 334 - gap / 2], [174, 322], [188, 302], [214, 281], [252, 268], [296, 266], [334, 276], [362, 296], [378, 326]];
      const back = [[404, 262], [411, 320], [414, 390], [412, 460], [406, 530]];
      const tongue = [[184, 352 + jaw * .8], [lerp(192, X, .3), lerp(344 + jaw * .6, Y, .5)], [lerp(200, X, .66), lerp(330, Y, .9)], [X, Y], [Math.min(376, X + 38), Y + 24], [Math.min(385, lerp(X + 58, 372, .5)), lerp(Y + 60, 420, .5)], [368, 452], [352, 478]];
      const floor = [[352, 478], [318, 474], [270, 452], [222, 424 + jaw * .5], [190, 392 + jaw], [184, 352 + jaw * .8]];

      // sound: arcs that leave the larynx, follow the airway and spread from the lips
      const path = [[366, 556], [376, 508], [388, 456], [396, 400], [391, 345]];
      for (const u of [.98, .84, .66, .45, .24, 0]) { const a = at(roof, u), b = at(tongue, clamp(u * .62, 0, 1)); path.push([lerp(a[0], b[0], .45), lerp(a[1], b[1], .45)]); }
      path.push([110, 338], [40, 340], [-40, 342]);
      const M = 46;
      for (let i = 0; i < M; i++) {
        const u = ((i / M + t * (.05 + .1 * loud)) % 1), p = at(path, u), q = at(path, Math.min(1, u + .012));
        const a = Math.atan2(q[1] - p[1], q[0] - p[0]), free = clamp((u - .76) / .24, 0, 1);
        const inside = 9 + 4 * Math.sin(i * 2.1), r = lerp(inside, 26 + 96 * now.lips, free);
        c.globalAlpha = (.16 + .84 * loud) * (free ? (1 - free) * .8 : .8);
        c.lineWidth = 1.5; c.strokeStyle = '#fff';
        c.beginPath();
        for (let k = -8; k <= 8; k++) {
          const v = k / 8, bend = (1 - v * v) * (free ? 26 * free + 4 : 4);
          const nx = Math.cos(a) * bend - Math.sin(a) * r * v, ny = Math.sin(a) * bend + Math.cos(a) * r * v;
          c.lineTo(p[0] + nx, p[1] + ny);
        }
        c.stroke();
      }
      c.globalAlpha = 1;

      // the head, as nested contour lines
      const face = [[330, 12], [262, 22], [206, 62], [176, 116], [169, 166], [172, 196], [148, 238], [124, 270], [130, 286], [151, 292], [153, 306], [142 - out, 318], [137 - out, 330 - gap / 2], [150 - out, 334 - gap / 2]];
      const chin = [[150 - out, 336 + gap / 2 + jaw * .4], [138 - out, 342 + gap / 2 + jaw * .5], [142 - out * .8, 360 + gap / 2 + jaw * .6], [156, 376 + jaw], [150, 398 + jaw], [156, 424 + jaw], [184, 444 + jaw], [236, 460 + jaw * .6], [282, 480], [304, 508], [298, 536], [306, 566], [312, 640]];
      c.strokeStyle = '#fff';
      for (let i = 0; i < 9; i++) {
        c.globalAlpha = i ? .34 * (1 - i / 10) : 1; c.lineWidth = i ? 1 : 2.6;
        c.beginPath(); curve(c, face.map(([x, y], k) => [x + i * 7 * (k > 9 ? .28 : 1), y + i * (k < 4 ? 6 : k > 9 ? -1.4 : 1)])); c.stroke();
        if (i < 6) { c.beginPath(); curve(c, chin.map(([x, y], k) => [x + i * (k < 3 ? 1.6 : k > 9 ? 0 : 5), y + (k < 3 ? i * 1.2 : k > 9 ? 0 : -i * 1.5)])); c.stroke(); }
      }
      c.globalAlpha = 1;

      // palate, velum, back wall
      c.lineWidth = 2.6;
      c.beginPath(); curve(c, roof.slice(1)); c.stroke();
      c.beginPath(); curve(c, [[378, 326], [388, 316], [382, 292], [366, 270], [338, 256], [296, 250], [250, 252], [212, 264], [184, 288]]); c.globalAlpha = .55; c.lineWidth = 1.4; c.stroke();
      c.globalAlpha = 1; c.lineWidth = 2.6;
      c.beginPath(); curve(c, back); c.stroke();
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(172, 318); c.lineTo(182, 306); c.lineTo(177, 334); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(170, 374 + jaw); c.lineTo(182, 380 + jaw); c.lineTo(176, 350 + jaw); c.closePath(); c.fill();

      // tongue: filled, with fibres
      c.beginPath(); curve(c, tongue); curve(c, floor);
      c.fillStyle = '#18453b'; c.beginPath();
      curve(c, [...tongue, ...floor.slice(1)]); c.fill(); c.lineWidth = 3; c.stroke();
      c.lineWidth = 1; c.globalAlpha = .6;
      for (let i = 1; i < 17; i++) {
        const a = at(tongue, i / 18);
        c.beginPath(); c.moveTo(lerp(a[0], 226, .06), lerp(a[1], 432, .06)); c.quadraticCurveTo(lerp(a[0], 214, .5) + 14, lerp(a[1], 420, .5) - 8, 216, 412 + jaw * .5); c.stroke();
      }
      c.globalAlpha = 1;

      // epiglottis, larynx, vocal folds, trachea
      c.lineWidth = 2.6;
      c.beginPath(); curve(c, [[350, 500], [352, 470], [366, 440], [376, 432], [373, 452], [362, 482], [358, 512]]); c.fillStyle = '#000'; c.fill(); c.stroke();
      c.beginPath(); curve(c, [[334, 508], [328, 534], [332, 566], [336, 580], [336, 640]]); c.stroke();
      c.beginPath(); curve(c, [[402, 520], [396, 548], [396, 580], [396, 640]]); c.stroke();
      const buzz = loud * 3.4 * Math.sin(t * now.hz * .28);
      for (let k = 0; k < 7; k++) {
        c.globalAlpha = 1 - k * .1; c.lineWidth = k ? 1.3 : 3.2;
        c.beginPath(); c.moveTo(333, 556 + k * 3); c.quadraticCurveTo(348, 553 + k * 3 + buzz, 363 - Math.abs(buzz) * .8, 556 + k * 3 + buzz); c.stroke();
        c.beginPath(); c.moveTo(397, 556 + k * 3); c.quadraticCurveTo(382, 553 + k * 3 + buzz, 367 + Math.abs(buzz) * .8, 556 + k * 3 + buzz); c.stroke();
      }
      c.globalAlpha = .5; c.lineWidth = 1.4;
      for (let y = 590; y < 640; y += 11) { c.beginPath(); c.moveTo(336, y); c.quadraticCurveTo(366, y + 5, 396, y); c.stroke(); }
      c.globalAlpha = 1;

      // tongue handle
      const pulse = drag ? 0 : (t * .55) % 1;
      c.fillStyle = '#fff'; c.beginPath(); c.arc(X, Y + 9, 8.5, 0, 7); c.fill();
      c.globalAlpha = .8 * (1 - pulse); c.lineWidth = 2; c.beginPath(); c.arc(X, Y + 9, 10 + pulse * 20, 0, 7); c.stroke();
      c.globalAlpha = 1;

      // names, each beside its part
      c.font = `600 ${Math.max(15, 13 / s)}px Archivo, sans-serif`; c.fillStyle = '#fff'; c.textAlign = 'left';
      c.fillText('Lips', 66, 392); c.fillText('Tongue', 226, 508 + jaw * .4); c.fillText('Larynx', 420, 563);
      c.globalAlpha = .6; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(100, 378); c.lineTo(128 - out, 352 + gap / 2); c.moveTo(250, 492 + jaw * .4); c.lineTo(252, 440); c.moveTo(414, 558); c.lineTo(402, 558); c.stroke();
      c.restore();
      c.globalAlpha = 1;
    });

    /* the sound itself, as a line */
    const scope = el('scope');
    stage(scope, (c, w, h, t) => {
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.lineJoin = 'round';
      if (audio) audio.look.getByteTimeDomainData(audio.data);
      const F = formants();
      for (let j = 0; j < 9; j++) {
        c.globalAlpha = j ? .42 * (1 - j / 9) : 1; c.lineWidth = j ? 1 : 2.2;
        c.beginPath();
        for (let i = 0; i <= 240; i++) {
          const u = i / 240, win = Math.sin(Math.PI * u) ** .6;
          let v;
          if (audio && loud > .02) v = (audio.data[Math.floor(u * 760) + j * 18] - 128) / 70;
          else { const q = u * 6.28 * 5; v = .32 * (Math.sin(q * now.hz / 118 + t) + .6 * Math.sin(q * F[0] / 170 + t * 1.3) + .3 * Math.sin(q * F[1] / 330)); }
          c.lineTo(u * w, h / 2 + clamp(v, -1.2, 1.2) * win * h * .38 * (1 - j * .1));
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    });
  }
}
