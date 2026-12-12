/**
 * Pure maths for the pipeq drawing, shared by the page frontmatter (first render) and the hover script.
 * The x axis is 20 Hz to 20 kHz on a log scale over 300 units; y is 4 units per dB around 0 dB at y = 60.
 * Never import `config.ts` here: this file ships to the browser.
 */
export type Rand = () => number;

const RATE = 48000;
const ZERO = 60;
const PX_DB = 4;
const STEP = 3;

export const BANDS = 5;
export const clampY = (y: number) => Math.min(112, Math.max(8, y));

/** Seeded generator, so the first render is the same on every build. */
export function seeded(seed: number): Rand {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Time (0 to 1) at which the draw easing, cubic-bezier(.45, 0, .15, 1), has covered a share `p` of the line. */
export function drawTime(p: number) {
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 24; i++) {
    const t = (lo + hi) / 2;
    if (3 * (1 - t) * t * t + t * t * t < p) lo = t;
    else hi = t;
  }
  const t = (lo + hi) / 2;
  return 3 * (1 - t) ** 2 * t * 0.45 + 3 * (1 - t) * t * t * 0.15 + t * t * t;
}

const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y.toFixed(1)}`).join('');

/**
 * Picks random peaking EQ bands (RBJ biquads at 48 kHz) and sums their magnitude response in dB.
 * Each spot sits on the summed curve at its band's frequency; `share` is how far along the line it lies.
 */
export function tune(rand: Rand, count = BANDS) {
  const width = 300 / count;
  const bands = Array.from({ length: count }, (_, i) => {
    const x = (i + 0.12 + rand() * 0.76) * width;
    return { x, f0: 20 * 10 ** (x / 100), gain: (2.5 + rand() * 4) * (rand() < 0.5 ? -1 : 1), q: 0.8 + rand() * 1.4 };
  });
  const raw = (x: number) => {
    const w = (2 * Math.PI * 20 * 10 ** (x / 100)) / RATE;
    const [c1, c2, s1, s2] = [Math.cos(w), Math.cos(2 * w), Math.sin(w), Math.sin(2 * w)];
    const mag2 = (n: number[]) => (n[0] + n[1] * c1 + n[2] * c2) ** 2 + (n[1] * s1 + n[2] * s2) ** 2;
    let total = 0;
    for (const { f0, gain, q } of bands) {
      const w0 = (2 * Math.PI * f0) / RATE;
      const A = 10 ** (gain / 40);
      const alpha = Math.sin(w0) / (2 * q);
      const k = -2 * Math.cos(w0);
      total += 10 * Math.log10(mag2([1 + alpha * A, k, 1 - alpha * A]) / mag2([1 + alpha / A, k, 1 - alpha / A]));
    }
    return total;
  };
  // Fade to 0 dB over the first and last 20 units, so the ends of the line stay calm.
  const db = (x: number) => {
    const t = Math.min(1, Math.min(x, 300 - x) / 20);
    return raw(x) * t * t * (3 - 2 * t);
  };
  const y = (x: number) => clampY(ZERO - db(x) * PX_DB);
  const pts: [number, number][] = [];
  const along: number[] = [];
  let len = 0;
  for (let x = 0; x <= 300; x += STEP) {
    const py = y(x);
    if (pts.length) len += Math.hypot(STEP, py - pts[pts.length - 1][1]);
    pts.push([x, py]);
    along.push(len);
  }
  const order = bands.map((_, i) => i + 1);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const spots = bands.map(({ x }, i) => ({
    x,
    y: y(x),
    n: order[i],
    share: along[Math.round(x / STEP)] / len,
  }));
  return { d: path(pts), spots, db };
}
