/**
 * The holidays' moving parts. Base.astro has already set <html data-holiday> (and with it the palette) before the
 * first paint; this adds one canvas over the page (snow, hearts, confetti, balloons, bats, fireworks, smoke trails),
 * the drawings at the foot of the first screen (eggs, pumpkins, the sea), the greeting with the New Year countdown,
 * and the button that hides it all until the next holiday. No libraries.
 */
type Holiday =
  'christmas' | 'newyear' | 'easter' | 'halloween' | 'valentine' | 'carnival' | 'republic' | 'ferragosto' | 'birthday';

/** The copy Home.astro puts in the greeting's data-say, from i18n.ts. */
interface Say {
  hi: Record<Holiday, string>;
  soon: string;
  day: string;
}

/** One thing on the canvas. `a` is its angle or sway phase, `va` how fast that turns. */
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  va: number;
  c: string;
}
/** Draws one frame. `dt` is in 60 Hz frames, so speeds hold on any screen; `t` is ms since the start. */
type Paint = (g: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number) => void;

const root = document.documentElement;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
const color = (name: string) => getComputedStyle(root).getPropertyValue(`--${name}`).trim();

let sky: { paint: Paint; stop: () => void } | null = null;
let deco: HTMLElement | null = null;
let started = false;

/** Runs on every page (main.ts calls it again after the language switch); the effects start only once. */
export function holiday(signal: AbortSignal, reduce: boolean, lite: boolean) {
  const name = root.dataset.holiday as Holiday | undefined;
  if (!name) return;
  if (!started) {
    started = true;
    themeColor();
    deco = decorate(name);
    if (!reduce) startSky(effect(name, lite, false));
  }
  greet(name, signal, lite);
}

/* ───────── the greeting, the countdown and the hide button ───────── */
function greet(name: Holiday, signal: AbortSignal, lite: boolean) {
  const box = document.querySelector<HTMLElement>('.fest');
  const hi = box?.querySelector<HTMLElement>('.fest__hi');
  const time = box?.querySelector<HTMLElement>('.fest__time');
  const off = box?.querySelector<HTMLButtonElement>('.fest__off');
  if (!box || !hi || !time || !off) return;
  const say = JSON.parse(box.dataset.say ?? '{}') as Say;

  let tick = 0;
  const show = () => {
    const now = new Date();
    // in January it is already here; in December it is the next 1 January at midnight
    const year = now.getFullYear() + (now.getMonth() === 0 ? 0 : 1);
    const left = new Date(year, 0, 1).getTime() - now.getTime();
    if (name !== 'newyear' || left <= 0) {
      hi.textContent = say.hi[name].replace('{y}', String(now.getFullYear()));
      time.hidden = true;
      clearInterval(tick);
      // midnight: the glitter turns into fireworks
      if (name === 'newyear' && sky) sky.paint = effect(name, lite, true) ?? sky.paint;
      return;
    }
    hi.textContent = say.soon.replace('{y}', String(year));
    time.hidden = false;
    time.textContent = countdown(left, say.day);
  };
  show();
  if (!time.hidden) {
    tick = window.setInterval(show, 1000);
    signal.addEventListener('abort', () => clearInterval(tick));
  }
  box.hidden = false;

  off.addEventListener(
    'click',
    () => {
      try {
        localStorage.setItem('holiday-off', root.dataset.season ?? '');
      } catch {
        // storage blocked: it is hidden for this visit only
      }
      clearInterval(tick);
      box.hidden = true;
      deco?.remove();
      sky?.stop();
      sky = null;
      delete root.dataset.holiday;
      delete root.dataset.season;
      themeColor();
    },
    { signal },
  );
}

/** "4d 03:12:09", or "03:12:09" on the last day. */
function countdown(ms: number, day: string) {
  const s = Math.ceil(ms / 1000);
  const two = (n: number) => String(n).padStart(2, '0');
  const clock = `${two(Math.floor(s / 3600) % 24)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  const days = Math.floor(s / 86400);
  return days > 0 ? `${days}${day} ${clock}` : clock;
}

/** The browser bar follows the page background. */
function themeColor() {
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color('bone'));
}

/* ───────── the canvas ───────── */
function startSky(paint: Paint | null) {
  if (!paint) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'fest-sky';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  if (!g) return canvas.remove();
  let w = 0,
    h = 0;
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  addEventListener('resize', size);
  let frame = 0,
    start = 0,
    last = 0;
  const state = {
    paint,
    stop: () => {
      cancelAnimationFrame(frame);
      removeEventListener('resize', size);
      canvas.remove();
    },
  };
  sky = state;
  // the browser pauses this in a hidden tab
  const loop = (now: number) => {
    start ||= now;
    const dt = last ? Math.min(3, (now - last) / (1000 / 60)) : 1;
    last = now;
    g.clearRect(0, 0, w, h);
    state.paint(g, w, h, dt, now - start);
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
}

/** What moves for each holiday; `null` where the drawings are enough. */
function effect(name: Holiday, lite: boolean, midnight: boolean): Paint | null {
  const n = (count: number) => (lite ? Math.round(count / 2) : count);
  const palette = ['cobalt', 'orange', 'sky'].map(color);
  switch (name) {
    case 'christmas':
      return snow(n(80));
    case 'newyear':
      return midnight
        ? fireworks(n(48), [...palette, '#f5c24a', '#ff5a1f'])
        : confetti(n(40), ['#f5c24a', '#e9d9a6', '#c9c4b8'], 5);
    case 'valentine':
      return hearts(n(18), palette);
    case 'carnival':
      return confetti(n(90), [...palette, '#ff5a1f', '#2a9d8f', '#e63946'], 8);
    case 'republic':
      return trails(['#00703a', '#ffffff', '#ce2b37']);
    case 'birthday':
      return layers(balloons(n(10), palette), confetti(n(30), palette, 7));
    case 'halloween':
      return bats(n(7), color('navy'));
    default:
      return null;
  }
}

const layers =
  (...paints: Paint[]): Paint =>
  (...args) =>
    paints.forEach((p) => p(...args));

/** A steady stream: a bit that leaves the screen is made again where the stream starts. */
function stream(
  count: number,
  make: (w: number, h: number, first: boolean) => Bit,
  draw: (g: CanvasRenderingContext2D, b: Bit, t: number) => void,
): Paint {
  let bits: Bit[] = [];
  return (g, w, h, dt, t) => {
    if (!bits.length) bits = Array.from({ length: count }, () => make(w, h, true));
    bits.forEach((b, i) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.va * dt;
      if (b.y > h + 60 || b.y < -100 || b.x < -100 || b.x > w + 100) bits[i] = make(w, h, false);
      else draw(g, b, t);
    });
  };
}

/** Falls from the top, or rises from the bottom when `up`; the first ones start anywhere on screen. */
const drift = (w: number, h: number, first: boolean, up = false) => ({
  x: rand(0, w),
  y: first ? rand(0, h) : up ? h + 50 : -40,
});

function snow(count: number): Paint {
  return stream(
    count,
    (w, h, first) => ({
      ...drift(w, h, first),
      vx: 0,
      vy: rand(0.35, 1.1),
      r: rand(1.4, 3.6),
      a: rand(0, 7),
      va: rand(0.01, 0.03),
      c: '',
    }),
    (g, b) => {
      // white flakes with a faint edge, so they also show on the light background
      g.beginPath();
      g.arc(b.x + Math.sin(b.a) * 14, b.y, b.r, 0, Math.PI * 2);
      g.fillStyle = '#ffffff';
      g.strokeStyle = 'rgba(18, 21, 58, 0.22)';
      g.lineWidth = 1;
      g.fill();
      g.stroke();
    },
  );
}

function confetti(count: number, colors: string[], size: number): Paint {
  return stream(
    count,
    (w, h, first) => ({
      ...drift(w, h, first),
      vx: rand(-0.3, 0.3),
      vy: rand(0.6, 1.6),
      r: rand(size * 0.6, size),
      a: rand(0, 7),
      va: rand(0.03, 0.09),
      c: pick(colors),
    }),
    (g, b) => {
      g.save();
      g.translate(b.x + Math.sin(b.a) * 6, b.y);
      g.rotate(b.a);
      g.scale(1, Math.cos(b.a * 1.7)); // the paper flips as it falls
      g.fillStyle = b.c;
      g.fillRect(-b.r / 2, -b.r / 4, b.r, b.r / 2);
      g.restore();
    },
  );
}

function hearts(count: number, colors: string[]): Paint {
  return stream(
    count,
    (w, h, first) => ({
      ...drift(w, h, first, true),
      vx: 0,
      vy: -rand(0.3, 0.8),
      r: rand(6, 14),
      a: rand(0, 7),
      va: rand(0.01, 0.025),
      c: pick(colors),
    }),
    (g, b) => {
      const x = b.x + Math.sin(b.a) * 18,
        y = b.y,
        s = b.r;
      g.beginPath();
      g.moveTo(x, y + s);
      g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.3, x, y - s * 0.35);
      g.bezierCurveTo(x + s * 0.6, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s);
      g.fillStyle = b.c;
      g.globalAlpha = 0.85;
      g.fill();
      g.globalAlpha = 1;
    },
  );
}

function balloons(count: number, colors: string[]): Paint {
  return stream(
    count,
    (w, h, first) => ({
      ...drift(w, h, first, true),
      vx: 0,
      vy: -rand(0.4, 0.9),
      r: rand(18, 30),
      a: rand(0, 7),
      va: rand(0.008, 0.016),
      c: pick(colors),
    }),
    (g, b) => {
      const x = b.x + Math.sin(b.a) * 20,
        y = b.y,
        r = b.r;
      // the string trails behind the sway
      g.beginPath();
      g.moveTo(x, y + r);
      g.quadraticCurveTo(x - Math.cos(b.a) * 12, y + r * 2, x, y + r * 3);
      g.strokeStyle = 'rgba(18, 21, 58, 0.45)';
      g.lineWidth = 1.2;
      g.stroke();
      g.fillStyle = b.c;
      g.beginPath();
      g.ellipse(x, y, r * 0.8, r, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(x, y + r - 2);
      g.lineTo(x - 4, y + r + 5);
      g.lineTo(x + 4, y + r + 5);
      g.fill();
      // a soft highlight
      g.fillStyle = 'rgba(255, 255, 255, 0.35)';
      g.beginPath();
      g.ellipse(x - r * 0.3, y - r * 0.4, r * 0.15, r * 0.28, -0.5, 0, Math.PI * 2);
      g.fill();
    },
  );
}

function bats(count: number, ink: string): Paint {
  return stream(
    count,
    (w, h, first) => {
      const dir = Math.random() < 0.5 ? 1 : -1;
      return {
        x: first ? rand(0, w) : dir > 0 ? -80 : w + 80,
        y: rand(h * 0.08, h * 0.6),
        vx: dir * rand(0.7, 1.5),
        vy: rand(-0.1, 0.1),
        r: rand(16, 28),
        a: rand(0, 7),
        va: 0.02,
        c: ink,
      };
    },
    (g, b, t) => {
      const f = Math.sin(t / 80 + b.a * 9); // wing beat
      g.save();
      g.translate(b.x, b.y + Math.sin(b.a) * 16);
      g.scale(b.r / 26, b.r / 26);
      g.fillStyle = b.c;
      g.beginPath();
      for (const s of [-1, 1]) {
        g.moveTo(0, 0);
        g.quadraticCurveTo(10 * s, -14 * f, 26 * s, -6 * f);
        g.quadraticCurveTo(21 * s, 0, 17 * s, 5);
        g.quadraticCurveTo(12 * s, 2, 9 * s, 7);
        g.quadraticCurveTo(5 * s, 3, 0, 5);
      }
      g.fill();
      g.beginPath();
      g.ellipse(0, 1, 3.5, 6, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    },
  );
}

/** Bursts in the upper half of the screen, about once a second. */
function fireworks(sparksPerBurst: number, colors: string[]): Paint {
  const sparks: (Bit & { life: number })[] = [];
  let next = 0;
  return (g, w, h, dt, t) => {
    if (t >= next) {
      next = t + rand(500, 1100);
      const x = rand(w * 0.15, w * 0.85),
        y = rand(h * 0.12, h * 0.5),
        c = pick(colors);
      for (let i = 0; i < sparksPerBurst; i++) {
        const angle = (i / sparksPerBurst) * Math.PI * 2,
          speed = rand(1.5, 3.6);
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: 3, a: 0, va: 0, c, life: 1 });
      }
    }
    const drag = Math.pow(0.985, dt);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.vx *= drag;
      s.vy = s.vy * drag + 0.045 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= 0.011 * dt;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      g.globalAlpha = s.life;
      g.fillStyle = s.c;
      g.fillRect(s.x - s.r / 2, s.y - s.r / 2, s.r, s.r);
    }
    g.globalAlpha = 1;
  };
}

/** Frecce Tricolori: three smoke trails cross the screen in formation, then fade; again every 22 s. */
function trails(colors: string[]): Paint {
  const period = 22000,
    fly = 5000,
    fade = 3000;
  return (g, w, h, _dt, t) => {
    const k = t % period;
    if (k > fly + fade) return;
    const head = Math.min(k / fly, 1);
    const alpha = k < fly ? 0.8 : 0.8 * (1 - (k - fly) / fade);
    g.lineCap = 'round';
    colors.forEach((c, i) => {
      g.beginPath();
      for (let p = 0; p <= head; p += 0.01) {
        const x = -40 + p * (w + 80),
          y = h * 0.24 + (i - 1) * 14 + Math.sin(p * 3.2) * h * 0.06;
        if (p === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      // a faint dark edge under each trail, so the white one shows on the light background
      g.globalAlpha = alpha * 0.25;
      g.strokeStyle = '#12153a';
      g.lineWidth = 13;
      g.stroke();
      g.globalAlpha = alpha;
      g.strokeStyle = c;
      g.lineWidth = 10;
      g.stroke();
    });
    g.globalAlpha = 1;
  };
}

/* ───────── drawings at the foot of the first screen ───────── */
const svg = (cls: string, box: string, place: string, body: string) =>
  `<svg class="${cls}" viewBox="${box}" style="${place}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

function egg(place: string, body: string, a: string, b: string) {
  const line = `fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round`;
  return svg(
    'egg',
    '0 0 60 78',
    place,
    `<path d="M30 2C14 2 2 30 2 48a28 28 0 0 0 56 0C58 30 46 2 30 2Z" style="fill:${body};stroke:rgba(18,21,58,.18);stroke-width:1.5"/>` +
      `<path d="M7 40l6-6 6 6 6-6 6 6 6-6 6 6 6-6 4 4" style="${line};stroke:${a}"/>` +
      `<path d="M6 57h48" style="${line};stroke:${b}"/>` +
      [22, 30, 38].map((x) => `<circle cx="${x}" cy="24" r="2.6" style="fill:${b}"/>`).join(''),
  );
}

function pumpkin(place: string) {
  return svg(
    'pumpkin',
    '0 0 100 86',
    place,
    `<path d="M50 20c0-8 3-14 9-17" style="fill:none;stroke:#3f6b2a;stroke-width:6;stroke-linecap:round"/>` +
      [
        [28, 24],
        [72, 24],
        [50, 27],
      ]
        .map(
          ([cx, rx]) =>
            `<ellipse cx="${cx}" cy="54" rx="${rx}" ry="31" style="fill:var(--orange);stroke:rgba(18,21,58,.25);stroke-width:1.5"/>`,
        )
        .join('') +
      `<path class="pumpkin__face" d="M30 46l9-11 9 11zM52 46l9-11 9 11zM28 60q22 16 44 0l-7 1-4 5-5-4-6 5-6-5-5 4-4-5z" style="fill:#ffd36b"/>`,
  );
}

function sea(fill: string, opacity: number) {
  let d = 'M0 30';
  for (let x = 0; x < 1200; x += 100) d += `Q${x + 25} 12 ${x + 50} 30T${x + 100} 30`;
  return `<svg class="sea" viewBox="0 0 1200 60" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><path d="${d}V60H0Z" style="fill:${fill};opacity:${opacity}"/></svg>`;
}

/** Static markup only: nothing here comes from the visitor or the network. */
function decorate(name: Holiday) {
  const pos = (x: string, s: string, r = 0, d = 0) => `--x:${x};--s:${s};--r:${r}deg;--d:${d}s`;
  let html = '';
  if (name === 'easter')
    html = [
      egg(pos('2%', '58px', -8), 'var(--orange)', 'var(--cobalt)', '#ffffff'),
      egg(pos('calc(2% + 46px)', '46px', 9, 1.6), 'var(--sky)', 'var(--orange)', 'var(--cobalt)'),
      egg(pos('calc(98% - 112px)', '50px', -5, 0.8), '#fff3b0', 'var(--cobalt)', 'var(--orange)'),
      egg(pos('calc(98% - 62px)', '62px', 7, 2.4), 'var(--cobalt)', 'var(--sky)', '#fff3b0'),
    ].join('');
  if (name === 'halloween')
    html = [
      pumpkin(pos('1%', '110px', -4)),
      pumpkin(pos('calc(1% + 92px)', '72px', 6, 1.1)),
      pumpkin(pos('calc(99% - 96px)', '96px', 3, 0.5)),
    ].join('');
  if (name === 'ferragosto') html = sea('var(--sky)', 0.9) + sea('var(--cobalt)', 0.35);
  if (!html) return null;
  const layer = document.createElement('div');
  layer.className = 'fest-deco';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = html;
  document.body.append(layer);
  return layer;
}
