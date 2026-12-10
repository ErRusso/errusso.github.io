import { assembly2D, hash } from './parts';

const $ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => c.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => [...c.querySelectorAll<T>(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.add('lite');

/* relative time, client-side so it never goes stale between weekly builds */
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

/* ── parts art: each canvas assembles once as it scrolls into view, then rests (no per-frame loop) ── */
type Art = ReturnType<typeof assembly2D>;
const built: { a: Art }[] = [];
const play = (a: Art, ms = 1500) => {
  if (reduce) return a.draw(1);
  const t0 = performance.now();
  const step = (t: number) => {
    const p = Math.min(1, (t - t0) / ms);
    a.draw(p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const mount = (c: HTMLCanvasElement, make: () => Art, ms?: number) => {
  const a = make();
  built.push({ a });
  play(a, ms);
};
const lazy = (c: HTMLCanvasElement, make: () => Art) => {
  const io = new IntersectionObserver(
    (es) => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      mount(c, make);
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  io.observe(c);
};

const word = ($('.hero__word')?.textContent ?? 'errusso').trim();
const heroCanvas = $<HTMLCanvasElement>('.hero__art');
const pc = $('#partCount');
const HERO_N = innerWidth < 700 ? 900 : 1500;
if (pc) pc.textContent = HERO_N.toLocaleString(lang === 'it' ? 'it-IT' : 'en-US');

(document.fonts?.load('800 100px "Fraunces Variable"', word) ?? Promise.resolve())
  .catch(() => {})
  .then(() => {
    if (heroCanvas) {
      root.classList.add('art');
      mount(heroCanvas, () => assembly2D(heroCanvas, 'word', { n: HERO_N, text: word, seed: 7 }), 1800);
    }
    $$<HTMLCanvasElement>('.cap__art').forEach((c) =>
      lazy(c, () => assembly2D(c, c.dataset.form!, { n: 520, seed: hash(c.dataset.form!) })),
    );
    $$<HTMLCanvasElement>('.card__art').forEach((c) =>
      lazy(c, () =>
        c.hasAttribute('data-tray')
          ? assembly2D(c, 'tray', { n: 260, seed: 5 })
          : assembly2D(c, 'glyph', { n: 420, text: c.dataset.glyph || '·', seed: hash(c.dataset.seed ?? 'x') }),
      ),
    );
  });

// rotating a phone changes width: rebuild at the new size (address-bar height changes are ignored)
let rt = 0;
let lastW = innerWidth;
addEventListener('resize', () => {
  if (Math.abs(innerWidth - lastW) < 2) return;
  lastW = innerWidth;
  clearTimeout(rt);
  rt = window.setTimeout(
    () =>
      built.forEach(({ a }) => {
        a.rebuild();
        a.draw(1);
      }),
    200,
  );
});

/* ── reveals: one observer, CSS does the motion ── */
const rv = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        rv.unobserve(e.target);
      }
    }),
  { rootMargin: '0px 0px -6% 0px' },
);
$$('.rv').forEach((el, i) => {
  if (el.closest('.hero')) {
    el.style.setProperty('--d', String(i * 90));
    requestAnimationFrame(() => el.classList.add('in'));
  } else rv.observe(el);
});

/* ── page colour + nav state follow the section under the middle of the screen ── */
const meta = document.querySelector('meta[name=theme-color]');
const themeColor: Record<string, string> = { blue: '#2A33D6', paper: '#F1EEE7', orange: '#FF5A1F' };
const links = $$<HTMLAnchorElement>('.bar__nav a[href^="#"]');
const sectionIO = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const s = e.target as HTMLElement;
      root.dataset.theme = s.dataset.theme;
      meta?.setAttribute('content', themeColor[s.dataset.theme!]);
      links.forEach((a) =>
        a.getAttribute('href') === '#' + s.id && s.id
          ? a.setAttribute('aria-current', 'location')
          : a.removeAttribute('aria-current'),
      );
    }),
  { rootMargin: '-45% 0px -55% 0px' },
);
$$('main > section[data-theme]').forEach((s) => sectionIO.observe(s));
