import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initParts, type PartsGL } from './gl';
import { makeKit, buildForm, assembly2D, hash } from './parts';

const $ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => c.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => [...c.querySelectorAll<T>(s)];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const pad = (n: number) => String(n).padStart(2, '0');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const root = document.documentElement;
const coarse = matchMedia('(hover: none) and (pointer: coarse)').matches;
// touch: mobile URL bars resize the viewport while scrolling, so pinned heights are fixed in px from innerHeight
// (set at load and on width change only), never in vh. See pudding.cool/process/responsive-scrollytelling.
let lhW = 0;
const setLh = () => {
  if (coarse && Math.abs(innerWidth - lhW) > 2) {
    lhW = innerWidth;
    root.style.setProperty('--lh', innerHeight + 'px');
  }
};
setLh();

gsap.registerPlugin(ScrollTrigger);

/* ───────── relative time (client-side so it never goes stale between weekly builds) ───────── */
const lang = document.documentElement.lang === 'it' ? 'it' : 'en';
const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
$$<HTMLTimeElement>('time[data-rel]').forEach((el) => {
  const days = Math.round((new Date(el.dateTime).getTime() - Date.now()) / 864e5);
  el.textContent =
    Math.abs(days) < 1
      ? lang === 'it'
        ? 'oggi'
        : 'today'
      : Math.abs(days) < 14
        ? rtf.format(days, 'day')
        : Math.abs(days) < 60
          ? rtf.format(Math.round(days / 7), 'week')
          : Math.abs(days) < 540
            ? rtf.format(Math.round(days / 30), 'month')
            : rtf.format(Math.round(days / 365), 'year');
});

/* ───────── the kit ───────── */
const main = $('#main')!;
const capForms: string[] = JSON.parse(main.dataset.forms ?? '[]');
const formNames: string[] = JSON.parse(main.dataset.names ?? '[]');
const word = ($('.hero__word')?.textContent ?? 'errusso').trim();
const kit = makeKit(innerWidth < 600 ? 1300 : innerWidth < 1000 ? 1800 : 2300);
const canvas = $<HTMLCanvasElement>('#parts')!;
const heroStage = $('.hero__stage')!,
  makeStage = $('.make__stage')!;
const gl: PartsGL | null = initParts(canvas, kit);
root.classList.add(gl ? 'gl' : 'no-gl');

const FORMS = [
  { name: 'tray', el: heroStage, text: '' },
  { name: 'word', el: heroStage, text: word },
  ...capForms.map((f) => ({ name: f, el: makeStage, text: '' })),
  { name: 'tray', el: makeStage, text: '' },
];
const LAST = FORMS.length - 1;
let built = { w: 0, h: 0 };
const formReady: boolean[] = FORMS.map(() => false);
let buildGen = 0;
function buildOne(i: number) {
  const f = FORMS[i],
    r = f.el.getBoundingClientRect();
  gl!.setForm(i, buildForm(kit, f.name, r.width, r.height, { text: f.text }));
  formReady[i] = true;
}
/** Builds the forms one per frame so the main thread never blocks for long. */
function buildAll(): Promise<void> {
  if (!gl) return Promise.resolve();
  const gen = ++buildGen;
  built = { w: innerWidth, h: innerHeight };
  return new Promise((resolve) => {
    let i = 0;
    const step = () => {
      if (gen !== buildGen) return resolve();
      buildOne(i++);
      if (i < FORMS.length) requestAnimationFrame(step);
      else resolve();
    };
    step();
  });
}
const fontsReady = (document.fonts?.load(`800 100px "Fraunces Variable"`, word) ?? Promise.resolve())
  .catch(() => {})
  .then(() => buildAll());

/* 2D fallbacks: capability art (static / no-WebGL) */
const drawCapArt = () =>
  $$<HTMLCanvasElement>('.cap__art').forEach((c) => {
    if (!c.clientWidth) return;
    assembly2D(c, c.dataset.form!, { n: 520, seed: hash(c.dataset.form!) }).draw(1);
  });

/* project figures: each repo's initial, built from parts */
type Fig = ReturnType<typeof assembly2D>;
const figs = $$<HTMLCanvasElement>('.card__art').map((c) => {
  let a: Fig | null = null;
  return {
    c,
    // built lazily (first time the figure nears the viewport) so page load stays light
    get: (): Fig =>
      (a ??= c.hasAttribute('data-tray')
        ? assembly2D(c, 'tray', { n: 260, seed: 5 })
        : assembly2D(c, 'glyph', { n: 460, text: c.dataset.glyph || '·', seed: hash(c.dataset.seed ?? 'x') })),
    built: () => a,
  };
});

if (reduce) {
  root.classList.add('static');
  const pc = $('#partCount');
  if (pc) pc.textContent = kit.n.toLocaleString(lang === 'it' ? 'it-IT' : 'en-US');
  fontsReady.then(() => {
    drawCapArt();
    figs.forEach((f) => {
      const a = f.get();
      a.rebuild();
      a.draw(1);
    });
    const still = () => {
      if (!gl) return;
      gl.resize();
      const r = heroStage.getBoundingClientRect();
      gl.render({
        a: 1,
        b: 1,
        mix: 1,
        offA: [r.left, r.top + scrollY],
        offB: [r.left, r.top + scrollY],
        t: 0,
        mouse: [-1e4, -1e4, 0],
        kick: 0,
        appear: 1,
        alpha: 1,
      });
    };
    still();
    addEventListener('resize', () => {
      buildAll().then(still);
    });
  });
} else {
  boot();
}

function boot() {
  root.classList.add('motion');
  if (!gl) fontsReady.then(drawCapArt);

  /* ── smooth scroll ── */
  const lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  /* ── snap: a partial scroll through the hero / "what I make" lands on the next finished form ── */
  let snapHold = 0,
    snapTimer = 0,
    lastY = scrollY,
    dir = 1,
    pointerDown = false;
  const holdSnap = (ms: number) => {
    snapHold = performance.now() + ms;
    // programmatic glides must not fight native snapping
    if (coarse) {
      root.classList.add('no-snap');
      clearTimeout(noSnapT);
      noSnapT = window.setTimeout(() => root.classList.remove('no-snap'), ms + 200);
    }
  };
  let noSnapT = 0;
  // progress points (0..1 through the pinned section) where a form sits fully built
  const SNAP_P = [0.035, 0.245, 0.465, 0.7, 0.96];
  const snapPoints = () => {
    const mk = $('.make')!;
    const top = mk.getBoundingClientRect().top + scrollY;
    const range = mk.offsetHeight - innerHeight;
    return [0, ...SNAP_P.map((p) => Math.round(top + p * range))];
  };
  const trySnap = () => {
    if (coarse) return; // touch uses native CSS scroll-snap (see markers below)
    if (performance.now() < snapHold || pointerDown || document.hidden) return;
    if (root.classList.contains('static') || root.classList.contains('no-gl')) return;
    const pts = snapPoints(),
      y = scrollY,
      mk = $('.make')!;
    const end = mk.getBoundingClientRect().bottom + scrollY - innerHeight;
    if (y > end || y < 1) return;
    const target = dir > 0 ? pts.find((p) => p >= y - 4) : [...pts].reverse().find((p) => p <= y + 4);
    if (target === undefined || Math.abs(target - y) < 3 || (dir > 0 && target > end + 2)) return;
    holdSnap(2200);
    // slow, gentle glide that eases in and out
    lenis.scrollTo(target, {
      duration: 1.9,
      easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
      lock: false,
    });
  };
  // touch: invisible snap markers at each finished form; the browser settles on them with native momentum
  const markers: HTMLElement[] = [];
  const placeMarkers = () => {
    if (!coarse || root.classList.contains('static') || root.classList.contains('no-gl')) return;
    const mk = $('.make')!;
    const pts = snapPoints().map((y) => y - (mk.getBoundingClientRect().top + scrollY));
    pts.forEach((y, i) => {
      const m =
        markers[i] ??
        (markers[i] = Object.assign(document.createElement('i'), { className: 'snap-pt', ariaHidden: 'true' }));
      m.style.top = Math.max(0, y) + 'px';
      if (!m.parentNode) mk.appendChild(m);
    });
  };
  placeMarkers();
  addEventListener('resize', () => {
    setLh();
    placeMarkers();
  });
  lenis.on('scroll', () => {
    const y = scrollY;
    const dy = y - lastY;
    if (Math.abs(dy) > 0.5) dir = dy > 0 ? 1 : -1;
    lastY = y;
    if (Math.abs(dy) < 2 && snapTimer) return; // the smoothing tail doesn't count as scrolling
    clearTimeout(snapTimer);
    snapTimer = window.setTimeout(() => {
      snapTimer = 0;
      trySnap();
    }, 140);
  });
  const release = () => {
    pointerDown = false;
    clearTimeout(snapTimer);
    snapTimer = window.setTimeout(trySnap, 220);
  };
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') pointerDown = true;
  });
  addEventListener('pointerup', (e) => {
    if (e.pointerType !== 'touch') release();
  });
  addEventListener('pointercancel', (e) => {
    if (e.pointerType !== 'touch') pointerDown = false;
  });
  // touch: the browser cancels pointer events once a drag becomes a scroll, so track the finger itself.
  // After lift-off, native momentum keeps firing scroll events, which re-arm the snap timer until it stops.
  addEventListener('touchstart', () => (pointerDown = true), { passive: true });
  addEventListener('touchend', release, { passive: true });
  addEventListener('touchcancel', release, { passive: true });
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab') holdSnap(600);
  });
  $$<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href')!;
      const target = id === '#top' ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
      holdSnap(2200);
      lenis.scrollTo(target as number | HTMLElement, { duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4) });
      if (target instanceof HTMLElement) {
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    }),
  );

  /* ── cursor: a part that becomes a circle on links ── */
  const pointer = { x: -1e4, y: -1e4, z: 0, last: 0 };
  if (fine) {
    root.classList.add('has-cursor');
    const cur = $('.cursor')!,
      dot = $('i', cur)!,
      label = $('b', cur)!;
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.28, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.28, ease: 'power3' });
    let rot = 0,
      px = 0,
      py = 0;
    addEventListener(
      'pointermove',
      (e) => {
        xTo(e.clientX);
        yTo(e.clientY);
        rot += Math.hypot(e.clientX - px, e.clientY - py) * 0.6;
        px = e.clientX;
        py = e.clientY;
        if (!cur.classList.contains('is-link')) gsap.set(dot, { rotation: rot });
      },
      { passive: true },
    );
    document.addEventListener('pointerover', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]');
      cur.classList.toggle('is-link', !!t);
      if (t) {
        label.textContent = t.dataset.cursor!;
        gsap.to(dot, { rotation: 0, duration: 0.4 });
      }
    });
  }
  addEventListener(
    'pointermove',
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.last = performance.now();
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => {
    pointer.x = pointer.y = -1e4;
  });

  /* ── progress, theme and section awareness ── */
  gsap.to('.progress i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });
  const meta = document.querySelector('meta[name=theme-color]');
  const themeColor: Record<string, string> = { blue: '#2A33D6', paper: '#F1EEE7', orange: '#FF5A1F' };
  const sections = $$('main > section[data-theme]');
  sections.forEach((s) => {
    ScrollTrigger.create({
      trigger: s,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (self) => {
        if (self.isActive) {
          root.dataset.theme = s.dataset.theme;
          meta?.setAttribute('content', themeColor[s.dataset.theme!]);
        }
      },
    });
  });

  // bar readout: the current form while the parts are on screen, then the section
  const formN = $('#formN')!,
    formName = $('#formName')!;
  let readout = '';
  const setReadout = (n: string, name: string) => {
    const k = n + name;
    if (k === readout) return;
    readout = k;
    formN.textContent = n;
    formName.textContent = name;
    gsap.fromTo(
      [formN, formName],
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out', stagger: 0.04 },
    );
  };
  const late: [string, string][] = [
    ['work', 'On the bench'],
    ['pulse', 'Pulse'],
    ['band', 'Toolbox'],
    ['contact', 'Contact'],
  ];
  let lateLabel: [string, string] | null = null;
  late.forEach(([sel, name], i) => {
    const el = $(`#${sel}`) ?? $(`.${sel}`);
    if (!el) return;
    ScrollTrigger.create({
      trigger: el,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (s) => {
        if (s.isActive) lateLabel = [pad(i + 2), name];
        else if (lateLabel?.[1] === name) lateLabel = null;
      },
    });
  });

  /* ── generic reveals ── */
  gsap.set('.rv:not(.hero .rv)', { y: 30 });
  ScrollTrigger.batch('.rv:not(.hero .rv)', {
    start: 'top 92%',
    once: true,
    onEnter: (els) =>
      gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true }),
  });
  $$('.mk > span').forEach((el) => {
    gsap.fromTo(
      el,
      { y: 0, yPercent: 110 },
      {
        y: 0,
        yPercent: 0,
        duration: 1.3,
        ease: 'expo.out',
        scrollTrigger: { trigger: el.parentElement, start: 'top 85%' },
      },
    );
  });
  gsap.fromTo(
    '.work__title, .pulse__title',
    { yPercent: 14 },
    {
      yPercent: -6,
      ease: 'none',
      scrollTrigger: { trigger: '.work__title', start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );

  /* ── HERO + WHAT I MAKE: one kit, scrubbed through every form ── */
  const st = { intro: 0, appear: 0, kick: 0, hero: 0, make: 0, out: 0 };
  ScrollTrigger.create({
    trigger: '.hero',
    start: 'top top',
    end: 'bottom top',
    onUpdate: (s) => (st.hero = s.progress),
  });
  // hero copy steps aside as the parts leave
  gsap.to('.hero__top, .hero__bottom', {
    opacity: 0,
    y: -40,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '35% top', scrub: true },
  });
  // make progress → form offset 0..4 with holds, so every form sits still for a while
  const K: [number, number][] = [
    [0, 0],
    [0.07, 0],
    [0.2, 1],
    [0.29, 1],
    [0.42, 2],
    [0.51, 2],
    [0.64, 3],
    [0.76, 3],
    [0.93, 4],
    [1, 4],
  ];
  const mapK = (p: number) => {
    for (let i = 1; i < K.length; i++)
      if (p <= K[i][0]) {
        const [a, va] = K[i - 1],
          [b, vb] = K[i];
        return va + (vb - va) * clamp((p - a) / (b - a || 1));
      }
    return K[K.length - 1][1];
  };
  ScrollTrigger.create({
    trigger: '.make',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (s) => (st.make = mapK(s.progress)),
  });
  ScrollTrigger.create({
    trigger: '.make',
    start: 'bottom bottom',
    end: 'bottom 35%',
    onUpdate: (s) => (st.out = s.progress),
  });

  const caps = $$('.cap'),
    ticks = $$('.make__rail i'),
    outro = $('.make__outro');
  const capQ = caps.map((c) => ({ o: gsap.quickSetter(c, 'opacity'), y: gsap.quickSetter(c, 'y', 'px') }));

  let visible = true;
  const vis = new Map<Element, boolean>();
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => vis.set(e.target, e.isIntersecting));
    visible = [...vis.values()].some(Boolean);
  });
  io.observe($('.hero')!);
  io.observe($('.make')!);

  // tinker: click / tap shakes the kit loose, it settles back with a spring
  addEventListener('pointerdown', (e) => {
    if (!visible || (e.target as HTMLElement).closest('a, button')) return;
    gsap.fromTo(st, { kick: 1 }, { kick: 0, duration: 1.6, ease: 'elastic.out(1, .4)', overwrite: true });
  });

  const count = $('#partCount');
  let introSkip = false;
  let clock = 0,
    slow = 0,
    scale = 1,
    lastS = -1;
  gsap.ticker.add((_, dt) => {
    // the hero intro is done for good once someone starts scrolling
    if (st.hero > 0.04 && st.intro < 1 && !introSkip) {
      introSkip = true;
      intro.pause();
      gsap.to(intro, { progress: 1, duration: 0.5, ease: 'power2.out', overwrite: true });
    }
    const s = clamp(st.intro + smooth(0, 1, st.hero) + st.make, 0, LAST);

    // panels + rail + readout are pure functions of s: perfectly reversible
    if (s !== lastS) {
      lastS = s;
      caps.forEach((_, k) => {
        const d = s - (2 + k);
        capQ[k].o(1 - smooth(0.28, 0.55, Math.abs(d)));
        capQ[k].y(-d * 60);
      });
      ticks.forEach((t, k) => t.style.setProperty('--p', String(clamp(s - (1 + k)))));
      if (outro) outro.style.opacity = String(smooth(5.45, 5.9, s) * (1 - st.out * 2));
    }
    if (lateLabel) setReadout(lateLabel[0], lateLabel[1]);
    else {
      const i = Math.round(s);
      setReadout(pad(i), formNames[i] ?? '');
    }

    if (!gl || !visible) return;
    clock += dt / 1000;
    const a = Math.min(Math.floor(s), LAST - 1),
      f = s - a;
    if (!formReady[a] || !formReady[a + 1]) return; // still building in the background
    const ra = FORMS[a].el.getBoundingClientRect(),
      rb = FORMS[a + 1].el.getBoundingClientRect();
    const idle = performance.now() - pointer.last;
    const strength = fine ? (pointer.x > -1e3 ? 1 : 0) : clamp(1 - (idle - 600) / 900);
    gl.render({
      a,
      b: a + 1,
      mix: f,
      offA: [ra.left, ra.top],
      offB: [rb.left, rb.top],
      t: clock,
      mouse: [pointer.x, pointer.y, strength],
      kick: st.kick,
      appear: st.appear,
      alpha: 1 - st.out,
    });

    // adaptive quality: if frames stay slow, quietly drop resolution
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40 && scale > 0.5) {
      scale = Math.max(0.5, scale * 0.8);
      slow = 0;
      gl.setScale(scale);
    }
  });

  let rt = 0;
  addEventListener('resize', () => {
    gl?.resize();
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      // mobile URL bars resize the viewport while scrolling; only rebuild on real changes
      if (Math.abs(innerWidth - built.w) > 2 || Math.abs(innerHeight - built.h) > 140) buildAll();
      figs.forEach((f) => f.built()?.rebuild());
    }, 180);
  });

  // intro: the tray fills, then the parts build the name
  const counter = { v: 0 };
  const intro = gsap.timeline({ paused: true });
  intro
    .to(st, { appear: 1, duration: 1.1, ease: 'power2.out' }, 0)
    .to(
      counter,
      {
        v: kit.n,
        duration: 1.1,
        ease: 'power2.out',
        onUpdate: () => {
          if (count) count.textContent = Math.round(counter.v).toLocaleString(lang === 'it' ? 'it-IT' : 'en-US');
        },
      },
      0,
    )
    .to(st, { intro: 1, duration: 2.1, ease: 'power1.inOut' }, 1.0)
    .to('.hero .rv', { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09 }, 2.0);
  gsap.set('.hero .rv', { y: 24 });
  fontsReady.then(() => {
    if (!gl || (formReady[0] && formReady[1])) intro.play();
  });
  if (!gl) intro.progress(1);

  /* ── WORK: figures assemble as they scroll in; the cursor nudges parts ── */
  figs.forEach((f) => {
    const { c } = f;
    let p = 0,
      on = false,
      t = 0;
    ScrollTrigger.create({
      trigger: c,
      start: 'top 95%',
      end: 'top 25%',
      scrub: true,
      onUpdate: (s) => (p = s.progress),
    });
    new IntersectionObserver(([e]) => (on = e.isIntersecting), { rootMargin: '200px 0px' }).observe(c);
    c.addEventListener('pointermove', (e) => {
      const a = f.built();
      if (!a) return;
      const r = c.getBoundingClientRect();
      a.mouse.x = e.clientX - r.left;
      a.mouse.y = e.clientY - r.top;
    });
    c.addEventListener('pointerleave', () => {
      const a = f.built();
      if (a) a.mouse.x = a.mouse.y = -1e4;
    });
    gsap.ticker.add((_, dt) => {
      if (!on) return;
      t += dt / 1000;
      f.get().draw(p, t);
    });
  });
  $$('.card__fig').forEach((f) =>
    gsap.fromTo(
      f,
      { clipPath: 'inset(10% 8% 10% 8% round 28px)' },
      {
        clipPath: 'inset(0% 0% 0% 0% round 20px)',
        ease: 'none',
        scrollTrigger: { trigger: f, start: 'top 100%', end: 'top 40%', scrub: true },
      },
    ),
  );

  /* ── PULSE: commits stack up part by part ── */
  if ($$('.stacks__parts .part').length)
    gsap.from('.stacks__parts .part', {
      scale: 0,
      y: -40,
      duration: 0.7,
      ease: 'back.out(2)',
      stagger: 0.012,
      scrollTrigger: { trigger: '.stacks', start: 'top 80%' },
    });
  if ($$('.strip .part').length)
    gsap.from('.strip .part', {
      scale: 0,
      rotation: 90,
      duration: 0.6,
      ease: 'back.out(2)',
      stagger: 0.03,
      scrollTrigger: { trigger: '.strip', start: 'top 90%' },
    });
  /* nav: mark the section in view */
  const links = $$<HTMLAnchorElement>('.bar__nav a[href^="#"]');
  const secs = links.map((a) => document.querySelector<HTMLElement>(a.getAttribute('href')!));
  const setCurrent = (i: number) =>
    links.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  secs.forEach(
    (sec, i) =>
      sec &&
      ScrollTrigger.create({
        trigger: sec,
        start: 'top 50%',
        end: 'bottom 50%',
        onToggle: (s) => {
          if (s.isActive) setCurrent(i);
          else if (links[i].getAttribute('aria-current')) links[i].removeAttribute('aria-current');
        },
      }),
  );

  $$('.num[data-count]').forEach((el) => {
    const end = +el.dataset.count!,
      o = { v: 0 };
    gsap.to(o, {
      v: end,
      duration: 1.8,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => (el.textContent = String(Math.round(o.v))),
    });
  });

  /* ── TOOLBOX: rows travel with scroll and lean into its velocity ── */
  $$('.band__row').forEach((row) => {
    const dir = +row.dataset.dir!;
    const tr = $('.band__track', row)!;
    gsap.fromTo(
      tr,
      { xPercent: dir < 0 ? -2 : -30 },
      {
        xPercent: dir < 0 ? -30 : -2,
        ease: 'none',
        scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: 0.5 },
      },
    );
  });
  const skewRows = gsap.quickSetter('.band__row', 'skewX', 'deg');
  let skew = 0;
  gsap.ticker.add(() => {
    skew += (clamp(lenis.velocity / 30, -1, 1) * -7 - skew) * 0.1;
    skewRows(skew);
  });

  /* ── CONTACT: letters respond to the cursor through Fraunces' weight + SOFT axes ── */
  const ctaChars = $$('.cta__line').flatMap((line, li) =>
    splitChars(line).map((el) => ({ el, base: li === 0 ? 700 : 400 })),
  );
  reactiveType($('#cta')!, ctaChars);
  gsap.from(
    ctaChars.map((c) => c.el),
    {
      yPercent: 70,
      opacity: 0,
      rotation: 8,
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.025,
      scrollTrigger: { trigger: '#cta', start: 'top 80%' },
    },
  );

  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

function splitChars(el: HTMLElement) {
  const text = el.textContent ?? '';
  el.textContent = '';
  return [...text].map((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = c === ' ' ? ' ' : c;
    el.appendChild(s);
    return s;
  });
}

/** Letters near the pointer get lighter and softer, then settle back. */
function reactiveType(host: HTMLElement, chars: { el: HTMLElement; base: number }[], reach = 240) {
  if (!fine) return;
  const cur = chars.map((c) => ({ w: c.base, s: 0 }));
  let px = -1e4,
    py = -1e4,
    active = false;
  addEventListener(
    'pointermove',
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true },
  );
  new IntersectionObserver(([e]) => (active = e.isIntersecting)).observe(host);
  gsap.ticker.add(() => {
    if (!active) return;
    chars.forEach((c, i) => {
      const r = c.el.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2),
        dy = py - (r.top + r.height / 2);
      const k = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      cur[i].w += (c.base + (200 - c.base) * k - cur[i].w) * 0.14;
      cur[i].s += (100 * k - cur[i].s) * 0.14;
      c.el.style.fontVariationSettings = `'wght' ${cur[i].w.toFixed(1)}, 'SOFT' ${cur[i].s.toFixed(1)}, 'WONK' ${k > 0.3 ? 1 : 0}`;
    });
  });
}
