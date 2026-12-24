// The logo in parts: it comes together when the home page opens, speaks, and is explained further down.
{
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const out = 'cubic-bezier(.16, 1, .3, 1)', back = 'cubic-bezier(.3, 1.5, .5, 1)';

  // Brings the parts of one logo together. Returns its animations.
  const assemble = (svg, from = 0) => {
    const run = [], $ = s => [...svg.querySelectorAll(s)];
    const go = (el, frames, duration, delay, easing = out) => run.push(el.animate(frames, { duration, delay: from + delay, easing, fill: 'backwards' }));
    const fly = (el, x, y, turn, duration, delay, ease) => go(el, [{ opacity: 0, transform: `translate(${x}px, ${y}px) rotate(${turn}deg)` }, { opacity: 1, offset: .35 }, { opacity: 1, transform: 'none' }], duration, delay, ease);
    $('.p-base').forEach(e => { e.style.strokeDasharray = 'none'; go(e, [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'none' }], 700, 0); });
    $('.p-trachea .ln').forEach(e => go(e, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], 800, 200, 'ease-out'));
    const rings = $('.p-trachea .gr2');
    rings.forEach((e, i) => fly(e, (i % 2 ? 1 : -1) * 190, 0, 0, 620, 340 + (rings.length - i) * 32));
    $('.p-larynx').forEach(e => fly(e, 0, -220, -20, 850, 700, back));
    $('.p-jaw').forEach(e => { e.style.strokeDasharray = 1; go(e, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], 950, 900, 'ease-in-out'); setTimeout(() => { e.style.strokeDasharray = ''; }, from + 1900); });
    $('.p-lips .upper').forEach(e => fly(e, -260, -60, -24, 850, 1250));
    $('.p-lips .lower').forEach(e => fly(e, 260, 80, 24, 850, 1330));
    const bars = $('.p-wave rect');
    bars.forEach((e, i) => go(e, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1.7)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 520, 1650 + Math.abs(i - bars.length / 2) * 16));
    $('.p-dome').forEach(e => fly(e, 0, -240, 8, 850, 1750, back));
    $('.p-name path').forEach((e, i) => fly(e, (i - 8) * 26, -130, (i - 8) * 14, 780, 2050 + i * 38));
    $('.p-tag').forEach(e => go(e, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], 700, 2700));
    return run;
  };

  /* opening of the home page: once per visit, never when a link points further down */
  const hero = document.querySelector('.hero'), intro = document.querySelector('.intro');
  let seen = false;
  try { seen = sessionStorage.getItem('litl-intro') === '1'; } catch { /* storage may be off */ }
  if (intro && !still && !seen && !location.hash && scrollY < 40) {
    const svg = intro.querySelector('svg'), words = [...intro.querySelectorAll('span')], timers = [], q = s => svg.querySelector(s);
    window.introOn = true; intro.hidden = false; hero.classList.add('introing');
    try { sessionStorage.setItem('litl-intro', '1'); } catch { /* fine */ }
    const T = 900, SPEAK = T + 3150;
    const run = assemble(svg, T);
    const say = (el, frames, duration, delay, more = {}) => run.push(el.animate(frames, { duration, delay, easing: 'ease-in-out', ...more }));
    // each syllable opens the mouth a different amount: wel, come, to, li, tl, lab
    const open = [0, .75, 0, .5, .15, .95, .1, .6, .1, .35, .1, 1, 0], wide = [1, 1.03, 1, .93, 1, .82, 1, 1.07, 1, 1.03, 1, 1.02, 1];
    say(q('.upper'), open.map((o, i) => ({ transform: `translateY(${-15 * o}px) scaleX(${wide[i]})` })), 1900, SPEAK);
    say(q('.lower'), open.map((o, i) => ({ transform: `translateY(${17 * o}px) scaleX(${wide[i]})` })), 1900, SPEAK);
    svg.querySelectorAll('.p-wave rect').forEach((e, i) => say(e, open.map((o, k) => ({ transform: `scaleY(${.35 + o * (.8 + .9 * Math.abs(Math.sin(i * 2.3 + k)))})` })), 1900, SPEAK));
    words.forEach((e, i) => say(e, [{ opacity: 0, transform: 'translateY(.5em)', fontStretch: '75%' }, { opacity: 1, transform: 'none', fontStretch: '118%' }], 520, SPEAK + [60, 640, 860][i], { easing: out, fill: 'backwards' }));
    timers.push(setTimeout(() => { window.introSpeak = 1.5; }, SPEAK), setTimeout(() => { window.introSpeak = 0; }, SPEAK + 1900));
    let done = false;
    const end = quick => {
      if (done) return; done = true; timers.forEach(clearTimeout); window.introSpeak = 0;
      const last = intro.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.86)' }], { duration: quick ? 220 : 620, easing: 'ease-in', fill: 'forwards' });
      last.onfinish = () => { intro.hidden = true; run.forEach(a => a.cancel()); hero.classList.remove('introing'); window.introOn = false; window.introEnd = performance.now() / 1000; };
    };
    timers.push(setTimeout(end, SPEAK + 2700));
    intro.querySelector('button').addEventListener('click', () => end(true));
    for (const n of ['wheel', 'touchmove', 'keydown']) addEventListener(n, () => end(true), { once: true, passive: true });
  }

  /* the story: the part being read about stays bright and moves */
  const story = document.querySelector('.story');
  if (story) {
    const svg = story.querySelector('svg');
    let busy = 0;
    const seenSteps = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting && performance.now() > busy) svg.dataset.on = e.target.dataset.step; }), { rootMargin: innerWidth > 900 ? '-49% 0px -49% 0px' : '-84% 0px -14% 0px' });
    story.querySelectorAll('[data-step]').forEach(e => seenSteps.observe(e));
    svg.dataset.on = 'all';
    document.getElementById('rebuild').addEventListener('click', () => { if (performance.now() < busy) return; busy = performance.now() + 3600; svg.dataset.on = 'all'; if (!still) assemble(svg); setTimeout(() => { svg.dataset.on = 'mic'; }, 3600); });
  }
}
