/** Small behaviours: the hero name, the toolbox rows and the contact lettering. No libraries. */
const $ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => c.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => [...c.querySelectorAll<T>(s)];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
// must match the "touch and small screens" media query in global.css
const lite = matchMedia('(max-width: 1024px), (hover: none) and (pointer: coarse)').matches;

/** Runs `frame` every animation frame, only while `el` is on screen. */
function whileVisible(el: Element, frame: () => void) {
  let id = 0;
  const loop = () => {
    frame();
    id = requestAnimationFrame(loop);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(id);
    if (e.isIntersecting) loop();
  }).observe(el);
}

/* ───────── hero: the name responds to the cursor like the contact lettering (its entrance is plain CSS) ───────── */
const heroName = $('.hero__name');
if (heroName && !reduce && fine) {
  document.fonts.ready.then(() => {
    const chars = $$('.ch', heroName).map((el) => {
      // hold each letter's slot (in em, so it follows the font size) or the centred line jitters
      const style = getComputedStyle(el);
      el.style.width = `${parseFloat(style.width) / parseFloat(style.fontSize)}em`;
      return { el, base: 700 };
    });
    reactiveType(heroName, chars, 150, 48);
  });
}

/* ───────── toolbox: rows travel with the scroll and lean into its speed ───────── */
const band = $('.band');
if (band && !reduce && !lite) {
  const rows = $$('.band__row').map((row) => ({ row, track: $('.band__track', row)!, dir: Number(row.dataset.dir) }));
  let progress = -1,
    skew = 0,
    lastY = scrollY;
  whileVisible(band, () => {
    const r = band.getBoundingClientRect();
    const target = clamp((innerHeight - r.top) / (innerHeight + r.height));
    progress = progress < 0 ? target : progress + (target - progress) * 0.12;
    skew += (clamp((scrollY - lastY) / 30, -1, 1) * -7 - skew) * 0.1;
    lastY = scrollY;
    for (const { row, track, dir } of rows) {
      const x = dir < 0 ? -2 - 28 * progress : -30 + 28 * progress;
      track.style.transform = `translateX(${x.toFixed(2)}%)`;
      row.style.transform = `skewX(${skew.toFixed(2)}deg)`;
    }
  });
}

/* ───────── contact: letters rise in, then respond to the cursor through Fraunces' weight + SOFT axes ───────── */
const cta = $('#cta');
if (cta && !reduce) {
  const chars = $$('.cta__line', cta).flatMap((line, li) =>
    splitChars(line).map((el) => ({ el, base: li === 0 ? 700 : 400 })),
  );
  chars.forEach((c, i) => c.el.style.setProperty('--i', String(i)));
  cta.classList.add('is-waiting');
  const enter = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      cta.classList.remove('is-waiting');
      enter.disconnect();
    },
    { rootMargin: '0px 0px -20% 0px' },
  );
  enter.observe(cta);
  if (fine) reactiveType(cta, chars);
}

function splitChars(el: HTMLElement) {
  const text = el.textContent ?? '';
  el.textContent = '';
  return [...text].map((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = c === ' ' ? '\u00a0' : c;
    el.appendChild(s);
    return s;
  });
}

/** Letters near the pointer get lighter and softer, then settle back. */
function reactiveType(host: HTMLElement, chars: { el: HTMLElement; base: number }[], reach = 240, opsz?: number) {
  // setting variation settings replaces the inherited ones, so the optical size has to be repeated
  const size = opsz ? `'opsz' ${opsz}, ` : '';
  const cur = chars.map((c) => ({ w: c.base, s: 0 }));
  let px = -1e4,
    py = -1e4;
  addEventListener(
    'pointermove',
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  whileVisible(host, () => {
    chars.forEach((c, i) => {
      const r = c.el.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2),
        dy = py - (r.top + r.height / 2);
      const k = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      cur[i].w += (c.base + (200 - c.base) * k - cur[i].w) * 0.14;
      cur[i].s += (100 * k - cur[i].s) * 0.14;
      c.el.style.fontVariationSettings = `${size}'wght' ${cur[i].w.toFixed(1)}, 'SOFT' ${cur[i].s.toFixed(1)}, 'WONK' ${k > 0.3 ? 1 : 0}`;
    });
  });
}
