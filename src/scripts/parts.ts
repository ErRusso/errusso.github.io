/**
 * The kit: one fixed set of parts (shape + colour + random seeds) that gets
 * rebuilt into different "forms". A form is a lattice sampled from a 2D mask,
 * so every form is literally built out of the same pieces.
 *
 * Form data layout: Float32Array(n * 3) = x, y (CSS px, local to the anchor rect), size (CSS px; 0 = put away).
 */
export const SHAPES = 5; // 0 square · 1 circle · 2 triangle · 3 ring · 4 cross
export const COLORS = ['#F4F2EC', '#FF5A1F', '#AFC0FF'] as const;

export interface Kit {
  n: number;
  shape: Uint8Array;
  color: Uint8Array;
  seed: Float32Array; // 4 per part: delay, arc, spin, spare
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(str: string) {
  let h = 2166136261;
  for (const c of str) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function makeKit(n: number, seed = 7): Kit {
  const r = rng(seed);
  const shape = new Uint8Array(n),
    color = new Uint8Array(n),
    s = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    shape[i] = Math.floor(r() * SHAPES);
    const c = r();
    color[i] = c < 0.8 ? 0 : c < 0.92 ? 1 : 2;
    s[i * 4] = r();
    s[i * 4 + 1] = r();
    s[i * 4 + 2] = r();
    s[i * 4 + 3] = r();
  }
  return { n, shape, color, seed: s };
}

/* ───────── masks: white-on-transparent drawings, one per form ───────── */
type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number, text: string) => void;
const FAMILY = '"Fraunces Variable", Georgia, serif';

function fitBox(w: number, h: number, aspect: number, fill = 0.9) {
  // largest box with the given aspect (w/h) centred in w×h
  let bw = w * fill,
    bh = bw / aspect;
  if (bh > h * fill) {
    bh = h * fill;
    bw = bh * aspect;
  }
  return { x: (w - bw) / 2, y: (h - bh) / 2, w: bw, h: bh };
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const paint: Record<string, Paint> = {
  word(ctx, w, h, text) {
    const rows = [text];
    ctx.font = `800 100px ${FAMILY}`;
    const widest = Math.max(...rows.map((r) => ctx.measureText(r).width));
    const fs = Math.min(((w * 0.96) / widest) * 100, (h * 0.92) / (rows.length * 0.78));
    ctx.font = `800 ${fs}px ${FAMILY}`;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'center';
    const xh = fs * 0.56,
      lead = fs * 0.78;
    const top = (h - (rows.length - 1) * lead - xh) / 2;
    rows.forEach((r, i) => ctx.fillText(r, w / 2, top + xh + i * lead));
  },
  glyph(ctx, w, h, text) {
    // fit the glyph's real ink box (ascender to descender), then centre it
    ctx.font = `800 100px ${FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(text);
    const asc = m.actualBoundingBoxAscent || 70,
      desc = m.actualBoundingBoxDescent || 0;
    const fs = Math.min((w * 0.6) / Math.max(1, m.width), (h * 0.8) / Math.max(1, asc + desc)) * 100;
    ctx.font = `800 ${fs}px ${FAMILY}`;
    const k = fs / 100;
    ctx.fillText(text, w / 2, h / 2 + ((asc - desc) / 2) * k);
  },
  prompt(ctx, w, h) {
    const b = fitBox(w, h, 1.35, 0.92);
    const u = b.w / 20;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    // three lines of "output"
    [
      [0, 13],
      [0, 9],
      [0, 16],
    ].forEach(([x, len], i) => ctx.fillRect(b.x + x * u, b.y + i * 2.1 * u, len * u, u * 1.1));
    // chevron
    ctx.lineWidth = u * 1.9;
    ctx.beginPath();
    ctx.moveTo(b.x + u * 1.2, b.y + u * 7.4);
    ctx.lineTo(b.x + u * 6.2, b.y + u * 10.6);
    ctx.lineTo(b.x + u * 1.2, b.y + u * 13.8);
    ctx.stroke();
    // block cursor / underscore
    ctx.fillRect(b.x + u * 8.4, b.y + u * 12.2, u * 6.4, u * 1.9);
  },
  chip(ctx, w, h) {
    const b = fitBox(w, h, 1, 0.9);
    const u = b.w / 20;
    const x = b.x + 3 * u,
      y = b.y + 3 * u,
      s = 14 * u;
    rrect(ctx, x, y, s, s, u * 1.2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    rrect(ctx, x + 2.2 * u, y + 2.2 * u, s - 4.4 * u, s - 4.4 * u, u * 0.6);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    rrect(ctx, x + 4.4 * u, y + 4.4 * u, s - 8.8 * u, s - 8.8 * u, u * 0.4);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const o = x + 1.6 * u + i * 2.7 * u;
      ctx.fillRect(o, b.y, u * 1.2, 2.4 * u);
      ctx.fillRect(o, b.y + 17.6 * u, u * 1.2, 2.4 * u);
      ctx.fillRect(b.x, o, 2.4 * u, u * 1.2);
      ctx.fillRect(b.x + 17.6 * u, o, 2.4 * u, u * 1.2);
    }
  },
  window(ctx, w, h) {
    const b = fitBox(w, h, 1.3, 0.92);
    const u = b.w / 26;
    rrect(ctx, b.x, b.y, b.w, b.h, u * 1.4);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    rrect(ctx, b.x + u, b.y + 3.6 * u, b.w - 2 * u, b.h - 4.6 * u, u * 0.5);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(b.x + 2.4 * u + i * 2.2 * u, b.y + 1.8 * u, u * 0.72, 0, 7);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    const cx = b.x + 2.4 * u,
      cy = b.y + 5.4 * u;
    ctx.fillRect(cx, cy, 13 * u, 1.6 * u); // headline
    ctx.fillRect(cx, cy + 2.8 * u, 8 * u, 0.9 * u); // subline
    for (let i = 0; i < 3; i++) {
      // cards
      rrect(ctx, cx + i * 7.4 * u, cy + 5.2 * u, 6.4 * u, b.h - 12.4 * u, u * 0.5);
      ctx.fill();
    }
  },
  flow(ctx, w, h) {
    const b = fitBox(w, h, 1, 0.94);
    const cx = b.x + b.w / 2,
      cy = b.y + b.h / 2,
      R = b.w / 2;
    ctx.lineWidth = R * 0.085;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const turns = 3.1;
    for (let t = 0; t <= 1; t += 0.002) {
      const a = t * turns * Math.PI * 2,
        r = R * (0.1 + 0.78 * t);
      const x = cx + Math.cos(a) * r,
        y = cy + Math.sin(a) * r;
      if (t === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    [
      [0.86, -0.62, 0.08],
      [-0.8, 0.7, 0.06],
      [0.9, 0.74, 0.045],
    ].forEach(([dx, dy, rr]) => {
      ctx.beginPath();
      ctx.arc(cx + dx * R, cy + dy * R, rr * R, 0, 7);
      ctx.fill();
    });
  },
};

/** Sample a mask into lattice cells so that roughly `n` cells are filled. */
function lattice(mask: Uint8ClampedArray, mw: number, mh: number, k: number, n: number) {
  const filled = (gx: number, gy: number) => {
    const x = Math.floor(gx * k),
      y = Math.floor(gy * k);
    return x >= 0 && y >= 0 && x < mw && y < mh && mask[(y * mw + x) * 4 + 3] > 127;
  };
  const W = mw / k,
    H = mh / k;
  const sample = (g: number) => {
    const pts: number[] = [];
    const ox = (W % g) / 2,
      oy = (H % g) / 2;
    for (let y = oy + g / 2; y < H; y += g) for (let x = ox + g / 2; x < W; x += g) if (filled(x, y)) pts.push(x, y);
    return pts;
  };
  // binary-search the cell size: most cells filled, never more than n
  let lo = 2,
    hi = Math.max(W, H) / 4,
    best = sample(hi),
    bestG = hi;
  for (let it = 0; it < 14; it++) {
    const g = (lo + hi) / 2,
      pts = sample(g);
    if (pts.length / 2 > n) lo = g;
    else {
      hi = g;
      best = pts;
      bestG = g;
    }
  }
  return { pts: best, g: bestG };
}

export interface FormOpts {
  text?: string;
  jitter?: number;
  sizeK?: number;
  seed?: number;
}

/** Build a form for the whole kit inside a w×h rect. */
export function buildForm(kit: Kit, name: string, w: number, h: number, o: FormOpts = {}): Float32Array {
  const out = new Float32Array(kit.n * 3);
  if (name === 'tray') return tray(kit, w, h, out);
  const k = Math.min(0.5, 900 / Math.max(w, h));
  const mw = Math.max(1, Math.round(w * k)),
    mh = Math.max(1, Math.round(h * k));
  const c = document.createElement('canvas');
  c.width = mw;
  c.height = mh;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(k, k);
  ctx.fillStyle = ctx.strokeStyle = '#fff';
  paint[name](ctx, w, h, o.text ?? '');
  const { pts, g } = lattice(ctx.getImageData(0, 0, mw, mh).data, mw, mh, k, kit.n);
  const m = pts.length / 2;
  // order cells by x (with jitter) so parts sweep across rather than teleport
  const r = rng(o.seed ?? hash(name));
  const jit = (o.jitter ?? 0.22) * w;
  const order = [...Array(m).keys()]
    .map((i) => ({ i, key: pts[i * 2] + (r() - 0.5) * jit }))
    .sort((a, b) => a.key - b.key);
  const size = g * (o.sizeK ?? 1.18);
  for (let p = 0; p < kit.n; p++) {
    if (m === 0) {
      out[p * 3] = w / 2;
      out[p * 3 + 1] = h / 2;
      out[p * 3 + 2] = 0;
      continue;
    }
    const slot = Math.floor((p * m) / kit.n);
    const first = p === 0 || Math.floor(((p - 1) * m) / kit.n) !== slot;
    const cell = order[slot].i;
    out[p * 3] = pts[cell * 2];
    out[p * 3 + 1] = pts[cell * 2 + 1];
    out[p * 3 + 2] = first ? size : 0; // spare parts hide under the one in their cell
  }
  return out;
}

/** The parts bin: everything sorted by shape into compartments. */
function tray(kit: Kit, w: number, h: number, out: Float32Array) {
  const groups: number[][] = Array.from({ length: SHAPES }, () => []);
  for (let i = 0; i < kit.n; i++) groups[kit.shape[i]].push(i);
  groups.forEach((g) => g.sort((a, b) => kit.color[a] - kit.color[b]));
  const vertical = w / h < 1;
  // each compartment is a band; pick a cell size so everything fits
  const per = Math.max(...groups.map((g) => g.length));
  const gap = 0.9; // gap between compartments in cells
  let cell = 4;
  for (let s = Math.sqrt((w * h) / (kit.n * 1.15)); s > 2; s *= 0.97) {
    const along = Math.floor((vertical ? h : w) / s);
    const across = Math.ceil(per / along);
    if ((across + gap) * SHAPES * s <= (vertical ? w : h)) {
      cell = s;
      break;
    }
  }
  const along = Math.floor((vertical ? h : w) / cell);
  const across = Math.ceil(per / along);
  const total = (across + gap) * SHAPES - gap;
  const off = ((vertical ? w : h) - total * cell) / 2;
  const offA = ((vertical ? h : w) - along * cell) / 2;
  groups.forEach((g, gi) => {
    g.forEach((p, j) => {
      const a = j % along,
        b = Math.floor(j / along);
      const u = offA + (a + 0.5) * cell,
        v = off + (gi * (across + gap) + b + 0.5) * cell;
      out[p * 3] = vertical ? v : u;
      out[p * 3 + 1] = vertical ? u : v;
      out[p * 3 + 2] = cell * 0.92;
    });
  });
  return out;
}

/* ───────── 2D renderer (thumbnails, static fallback) ───────── */
export function drawPart(ctx: CanvasRenderingContext2D, shape: number, x: number, y: number, s: number, a = 0) {
  const r = s * 0.34;
  ctx.save();
  ctx.translate(x, y);
  if (a) ctx.rotate(a);
  ctx.beginPath();
  switch (shape) {
    case 0:
      ctx.rect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
      ctx.fill();
      break;
    case 1:
      ctx.arc(0, 0, r, 0, 7);
      ctx.fill();
      break;
    case 2:
      ctx.moveTo(0, -r * 1.08);
      ctx.lineTo(r * 0.94, r * 0.54);
      ctx.lineTo(-r * 0.94, r * 0.54);
      ctx.closePath();
      ctx.fill();
      break;
    case 3:
      ctx.arc(0, 0, s * 0.26, 0, 7);
      ctx.lineWidth = s * 0.16;
      ctx.stroke();
      break;
    default:
      ctx.rect(-s * 0.34, -s * 0.1, s * 0.68, s * 0.2);
      ctx.rect(-s * 0.1, -s * 0.34, s * 0.2, s * 0.68);
      ctx.fill();
  }
  ctx.restore();
}

export function setupCanvas(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!;
  const size = { w: 0, h: 0, dpr: 1 };
  const resize = () => {
    size.dpr = Math.min(devicePixelRatio || 1, 2);
    size.w = canvas.clientWidth || 1;
    size.h = canvas.clientHeight || 1;
    canvas.width = Math.round(size.w * size.dpr);
    canvas.height = Math.round(size.h * size.dpr);
  };
  resize();
  return { ctx, size, resize };
}

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * A small self-contained 2D "assembly" for a canvas: the kit flies from a scatter into a form.
 * draw(p) is a pure function of progress p (0..1) plus a little idle motion.
 */
export function assembly2D(
  canvas: HTMLCanvasElement,
  form: string,
  opts: FormOpts & { n?: number; seed?: number } = {},
) {
  const { ctx, size, resize } = setupCanvas(canvas);
  const kit = makeKit(opts.n ?? 320, opts.seed ?? 3);
  let target: Float32Array<ArrayBufferLike> = new Float32Array(0),
    scatter: Float32Array<ArrayBufferLike> = new Float32Array(0);
  const build = () => {
    resize();
    const { w, h } = size;
    target = buildForm(kit, form, w, h, { ...opts, jitter: 0.5 });
    const r = rng((opts.seed ?? 3) + 11);
    scatter = new Float32Array(kit.n * 2);
    for (let i = 0; i < kit.n; i++) {
      const a = r() * Math.PI * 2,
        d = (0.6 + r() * 0.7) * Math.max(w, h);
      scatter[i * 2] = w / 2 + Math.cos(a) * d;
      scatter[i * 2 + 1] = h / 2 + Math.sin(a) * d;
    }
  };
  build();
  const mouse = { x: -1e4, y: -1e4 };
  return {
    rebuild: build,
    mouse,
    draw(p: number, t = 0) {
      const { w, h, dpr } = size;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < kit.n; i++) {
        const s = target[i * 3 + 2];
        if (s <= 0) continue;
        const d = kit.seed[i * 4] * 0.45;
        const e = ease(Math.min(1, Math.max(0, (p - d) / 0.55)));
        let x = scatter[i * 2] + (target[i * 3] - scatter[i * 2]) * e;
        let y = scatter[i * 2 + 1] + (target[i * 3 + 1] - scatter[i * 2 + 1]) * e;
        const dx = x - mouse.x,
          dy = y - mouse.y,
          l = Math.hypot(dx, dy),
          R = 70;
        if (l < R && l > 0.01) {
          x += (dx / l) * (R - l) * 0.5;
          y += (dy / l) * (R - l) * 0.5;
        }
        const arc = Math.sin(e * Math.PI);
        ctx.fillStyle = ctx.strokeStyle = COLORS[kit.color[i]];
        const breathe = 1 + 0.06 * Math.sin(t * 2 + x * 0.03 + y * 0.02);
        drawPart(
          ctx,
          kit.shape[i],
          x,
          y,
          s * breathe * (1 + arc * 0.5),
          (kit.seed[i * 4 + 2] - 0.5) * arc * 9 + (l < R ? (1 - l / R) * 1.2 : 0),
        );
      }
    },
  };
}
