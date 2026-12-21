/** Small behaviours: the menu marker, the name, the draggable notes, the toolbox rows, the contact (lettering and copy button), the holiday extras, the scrollbar and the language switch. No libraries. */
import { drawTime, tune } from '../lib/eq';
import { holiday } from './holiday';

const $ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => c.querySelector<T>(s);
const $$ = <T extends HTMLElement = HTMLElement>(s: string, c: ParentNode = document) => [...c.querySelectorAll<T>(s)];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
// must match the "touch and small screens" media query in global.css
const lite = matchMedia('(max-width: 1024px), (hover: none) and (pointer: coarse)').matches;

/** Aborted when the page content is swapped, so nothing keeps listening to what was removed. */
let page = new AbortController();

/** Runs `frame` every animation frame, only while `el` is on screen. */
function whileVisible(el: Element, frame: () => void) {
  let id = 0;
  const loop = () => {
    frame();
    id = requestAnimationFrame(loop);
  };
  const watch = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(id);
    if (e.isIntersecting) loop();
  });
  watch.observe(el);
  page.signal.addEventListener('abort', () => {
    watch.disconnect();
    cancelAnimationFrame(id);
  });
}

function init() {
  /* ───────── menu: mark the section being looked at ───────── */
  const nav = $('.bar__nav');
  if (nav) {
    const links = $$<HTMLAnchorElement>('a', nav);
    const sections = links.map((a) => $(a.hash));
    let current = links.find((a) => a.hasAttribute('aria-current'));
    const mark = () => {
      // the last section whose top has passed the middle of the screen; the last one wins at the very bottom
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      const next = atEnd
        ? links.at(-1)
        : links.findLast((_, i) => (sections[i]?.getBoundingClientRect().top ?? Infinity) <= innerHeight / 2);
      if (next !== current) {
        current?.removeAttribute('aria-current');
        next?.setAttribute('aria-current', 'location');
        current = next;
      }
      nav.classList.toggle('has-current', !!current);
      if (!current) return;
      nav.style.setProperty('--at', `${current.offsetLeft}px`);
      nav.style.setProperty('--w', `${current.offsetWidth}px`);
    };
    addEventListener('scroll', mark, { passive: true, signal: page.signal });
    // also covers resizes and the web font arriving, which both move the links
    const sizes = new ResizeObserver(mark);
    [nav, ...links].forEach((el) => sizes.observe(el));
    page.signal.addEventListener('abort', () => sizes.disconnect());
  }

  /* ───────── hero: the name's letters follow the cursor ───────── */
  const heroName = $('.name__art');
  if (heroName && !reduce) {
    if (fine) {
      const chars = $$('.name__word', heroName).flatMap((word, wi) =>
        $$('.ch', word).map((el) => ({ el, base: wi === 0 ? 650 : 400 })),
      );
      // opsz stays fixed: at its largest, Fraunces draws hairline crossbars
      reactiveType(heroName, chars, 150, "'opsz' 48, ");
    }
  }

  /* ───────── the notes can be moved around with a mouse ───────── */
  if (fine) {
    const stack = $$('[data-drag]');
    // the card you touch goes to the top; the order stays below the header (z-index 100)
    const raise = (note: HTMLElement) => {
      stack.splice(stack.indexOf(note), 1);
      stack.push(note);
      stack.forEach((n, i) => (n.style.zIndex = String(5 + i)));
    };
    stack.slice().forEach((note) => {
      let x = 0,
        y = 0;
      // paper physics: the note lifts about the point you hold and trails behind the pointer
      let lift = 1,
        tilt = 0,
        vx = 0,
        held = false,
        looping = false,
        gx = 0,
        gy = 0,
        side = 1;
      const paint = () => {
        note.style.transform = `translate(${gx}px, ${gy}px) rotate(${tilt}deg) scale(${lift}) translate(${-gx}px, ${-gy}px)`;
      };
      const frame = () => {
        vx *= 0.82;
        const want = reduce ? 0 : Math.max(-10, Math.min(10, vx * 0.45)) * side;
        tilt += (want - tilt) * 0.16;
        lift += ((held ? 1.07 : 1) - lift) * 0.2;
        paint();
        if (held || Math.abs(tilt) > 0.05 || Math.abs(lift - 1) > 0.002) requestAnimationFrame(frame);
        else {
          looping = false;
          note.style.transform = '';
        }
      };
      note.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || (e.target as Element).closest('a, button, [data-email]')) return;
        e.preventDefault();
        raise(note);
        // the grab point, in the note's own (unrotated) frame, measured from its centre
        const box = note.getBoundingClientRect();
        const angle = (parseFloat(getComputedStyle(note).rotate) || 0) * (Math.PI / 180);
        const dx = e.clientX - (box.left + box.width / 2),
          dy = e.clientY - (box.top + box.height / 2);
        gx = dx * Math.cos(-angle) - dy * Math.sin(-angle);
        gy = dx * Math.sin(-angle) + dy * Math.cos(-angle);
        // held high on the note, the body swings below; held low, it swings the other way
        side = gy > 0 ? -1 : 1;
        const startX = e.clientX - x,
          startY = e.clientY - y;
        let lastX = e.clientX;
        const move = (m: PointerEvent) => {
          x = m.clientX - startX;
          y = m.clientY - startY;
          vx += (m.clientX - lastX) * 0.6;
          lastX = m.clientX;
          note.style.setProperty('--x', `${x}px`);
          note.style.setProperty('--y', `${y}px`);
        };
        const drop = () => {
          held = false;
          note.classList.remove('is-held');
          note.removeEventListener('pointermove', move);
        };
        held = true;
        note.classList.add('is-held');
        note.setPointerCapture(e.pointerId);
        note.addEventListener('pointermove', move);
        note.addEventListener('lostpointercapture', drop, { once: true });
        if (!looping) {
          looping = true;
          requestAnimationFrame(frame);
        }
      });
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

  /* ───────── pipeq curve: every hover tunes new EQ bands and draws their real summed response ───────── */
  $$('.curve').forEach((curve) => {
    const line = $('.curve__line', curve);
    const panel = curve.closest('.panel');
    const dots = $$('circle', curve);
    const labels = $$('text.curve__dot', curve);
    if (!line || !panel) return;
    panel.addEventListener(
      'pointerenter',
      () => {
        if (curve.classList.contains('play')) return;
        const next = tune(Math.random, dots.length);
        next.spots.forEach(({ share }, i) => {
          // The line draws from 14% to 100% of 1.8 s; a dot pops as the line reaches it.
          const at = `${(0.252 + 1.548 * drawTime(share) - 0.07).toFixed(3)}s`;
          dots[i].style.setProperty('--pop', at);
          labels[i].style.setProperty('--pop', at);
        });
        curve.classList.add('play');
        // The line is fully erased 14% into its 1.8 s animation: swap in the new shape then.
        setTimeout(() => {
          line.setAttribute('d', next.d);
          next.spots.forEach(({ x, y, n }, i) => {
            dots[i].setAttribute('cx', x.toFixed(1));
            dots[i].setAttribute('cy', y.toFixed(1));
            labels[i].setAttribute('x', x.toFixed(1));
            labels[i].setAttribute('y', y.toFixed(1));
            labels[i].textContent = String(n);
          });
        }, 252);
      },
      { signal: page.signal },
    );
    line.addEventListener('animationend', () => curve.classList.remove('play'), { signal: page.signal });
  });

  /* ───────── contact: letters rise in, then respond to the cursor through Fraunces' weight + SOFT axes ───────── */
  const head = $('.contact__art');
  if (head && !reduce) {
    const chars = $$('.ch', head).map((el) => ({ el, base: Number(el.dataset.w) }));
    head.classList.add('is-waiting');
    const enter = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        head.classList.remove('is-waiting');
        enter.disconnect();
      },
      { rootMargin: '0px 0px -20% 0px' },
    );
    enter.observe(head);
    page.signal.addEventListener('abort', () => enter.disconnect());
    if (fine) reactiveType(head, chars);
  }

  /* the address can be copied; the button only appears where the clipboard works */
  const copy = $<HTMLButtonElement>('.postcard__copy');
  const status = $('.postcard__status');
  const address = $('[data-email]');
  const stamp = $('.postcard__stamp');
  if (copy && status && address && navigator.clipboard) {
    copy.hidden = false;
    let clear = 0;
    copy.addEventListener(
      'click',
      () => {
        clearTimeout(clear);
        status.textContent = ''; // so the same message is announced again
        navigator.clipboard.writeText(address.textContent?.trim() ?? '').then(
          () => {
            status.textContent = copy.dataset.copied ?? '';
            // the stamp thumps down again
            stamp?.classList.toggle('is-stamped', false);
            void stamp?.offsetWidth;
            stamp?.classList.toggle('is-stamped', true);
          },
          () => {
            status.textContent = copy.dataset.failed ?? '';
            getSelection()?.selectAllChildren(address);
          },
        );
        clear = window.setTimeout(() => (status.textContent = ''), 4000);
      },
      { signal: page.signal },
    );
    page.signal.addEventListener('abort', () => clearTimeout(clear));
  }

  /* ───────── holidays: the greeting and its hide button live in <main>, so they are wired again after a switch ───────── */
  holiday(page.signal, reduce, lite);
}

/** Letters near the pointer get lighter and softer, then settle back. */
function reactiveType(host: HTMLElement, chars: { el: HTMLElement; base: number }[], reach = 240, axes = '') {
  const cur = chars.map((c) => ({ w: c.base, s: 0 }));
  let px = -1e4,
    py = -1e4;
  addEventListener(
    'pointermove',
    (e) => {
      px = e.clientX;
      py = e.clientY;
    },
    { passive: true, signal: page.signal },
  );
  whileVisible(host, () => {
    chars.forEach((c, i) => {
      const r = c.el.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2),
        dy = py - (r.top + r.height / 2);
      const k = Math.exp(-(dx * dx + dy * dy) / (reach * reach));
      cur[i].w += (c.base + (200 - c.base) * k - cur[i].w) * 0.14;
      cur[i].s += (100 * k - cur[i].s) * 0.14;
      c.el.style.fontVariationSettings = `${axes}'wght' ${cur[i].w.toFixed(1)}, 'SOFT' ${cur[i].s.toFixed(1)}, 'WONK' ${k > 0.3 ? 1 : 0}`;
    });
  });
}

/* ───────── scrollbar: a pill that glides after the page, and can be dragged ───────── */
if (fine && !matchMedia('(forced-colors: active)').matches) {
  const root = document.documentElement;
  const track = document.createElement('div');
  track.className = 'scroll';
  track.setAttribute('aria-hidden', 'true'); // wheel and keyboard still scroll the page itself
  const thumb = track.appendChild(document.createElement('i'));
  document.body.append(track);
  root.classList.add('own-bar');

  let at = 0, // where the pill is drawn
    to = 0, // where the page says it should be
    frame = 0,
    held = false;
  const room = () => root.scrollHeight - innerHeight;
  const travel = () => track.clientHeight - thumb.offsetHeight;
  const draw = () => {
    at += (to - at) * (reduce || held ? 1 : 0.16);
    if (Math.abs(to - at) < 0.3) at = to;
    thumb.style.transform = `translateY(${at.toFixed(1)}px)`;
    frame = at === to ? 0 : requestAnimationFrame(draw);
  };
  const follow = () => {
    to = room() > 0 ? clamp(scrollY / room()) * travel() : 0;
    frame ||= requestAnimationFrame(draw);
  };
  const measure = () => {
    track.hidden = room() <= 0;
    thumb.style.height = `${Math.max(48, (track.clientHeight * innerHeight) / root.scrollHeight)}px`;
    follow();
  };
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);

  const jump = (y: number, behavior: ScrollBehavior) => scrollTo({ top: clamp(y / travel()) * room(), behavior });
  thumb.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const grip = e.clientY - thumb.getBoundingClientRect().top + track.getBoundingClientRect().top;
    const move = (m: PointerEvent) => jump(m.clientY - grip, 'instant');
    held = true;
    thumb.classList.add('is-held');
    thumb.setPointerCapture(e.pointerId);
    thumb.addEventListener('pointermove', move);
    thumb.addEventListener(
      'lostpointercapture',
      () => {
        held = false;
        thumb.classList.remove('is-held');
        thumb.removeEventListener('pointermove', move);
      },
      { once: true },
    );
  });
  // a press on the empty track glides there
  track.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    jump(e.clientY - track.getBoundingClientRect().top - thumb.offsetHeight / 2, reduce ? 'instant' : 'smooth');
  });
}

/* ───────── language: swap the page in place, keeping the reader where they were ───────── */
let shown = location.pathname;
let busy = false;

/** The section at the top of the screen and how far into it we are. */
function place() {
  const sections = $$('main > section');
  const i = Math.max(
    0,
    sections.findLastIndex((el) => el.getBoundingClientRect().top <= 0),
  );
  const r = sections[i]?.getBoundingClientRect();
  return { i, ratio: r && scrollY > 0 ? -r.top / r.height : null };
}

const pages = new Map<string, Promise<string>>();

/** The other language's HTML, fetched once: early on hover, touch or focus so the click doesn't wait. */
function load(path: string) {
  let html = pages.get(path);
  if (!html) {
    html = fetch(path).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.text();
    });
    html.catch(() => pages.delete(path));
    pages.set(path, html);
  }
  return html;
}

/* the translated blocks; the name and the toolbox read the same in both languages */
const words =
  '.note, .seework, .display, .panel, .pulse__sub, .log, .commits, .about__intro, .about__make, .contact__label, .contact__head';
const spring = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const onScreen = () =>
  $$(words, $('main')!).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  });

/** Blocks lift away one after another, or drop back in like the notes they are. */
function shuffle(blocks: HTMLElement[], way: 'out' | 'in') {
  const out = way === 'out';
  return Promise.all(
    blocks.flatMap((el, i) => {
      const timing: KeyframeAnimationOptions = {
        duration: out ? 170 : 480,
        delay: i * (out ? 20 : 55),
        fill: out ? 'forwards' : 'backwards',
      };
      const hidden = out ? '0 -14px' : '0 26px';
      // added on top of the element's own offset, so a dragged note doesn't jump
      return [
        el.animate(
          { translate: out ? ['0 0', hidden] : [hidden, '0 0'] },
          { ...timing, easing: out ? 'ease-in' : spring, composite: 'add' },
        ),
        el.animate({ opacity: out ? [1, 0] : [0, 1] }, { ...timing, duration: out ? 170 : 260 }),
      ].map((a) => a.finished);
    }),
  );
}

/** Sends the menu off its own edge of the screen (top, or bottom on phones), or brings it back. */
function dock(way: 'out' | 'in') {
  const menu = $('.bar__nav')!;
  menu.getAnimations().forEach((a) => a.cancel()); // measure it where it belongs
  const r = menu.getBoundingClientRect();
  const away = r.top < innerHeight / 2 ? `0 ${-r.bottom - 40}px` : `0 ${innerHeight - r.top + 40}px`;
  const out = way === 'out';
  return menu.animate(
    { translate: out ? ['0 0', away] : [away, '0 0'] },
    {
      duration: out ? 320 : 650,
      easing: out ? 'cubic-bezier(0.5, 0, 0.75, 0)' : 'cubic-bezier(0.34, 1.3, 0.64, 1)',
      fill: out ? 'forwards' : 'none',
      composite: 'add', // keeps the centring translate it already has
    },
  ).finished;
}

async function switchTo(url: URL, push: boolean) {
  if (busy) return;
  busy = true;
  const toggle = $('.bar__lang')!;
  const before = toggle.dataset.lang!;
  // the marker moves at once; the words follow
  toggle.dataset.lang = before === 'en' ? 'it' : 'en';
  toggle.setAttribute('aria-busy', 'true');
  try {
    const leaving = reduce ? [] : onScreen();
    const [html] = await Promise.all([load(url.pathname), shuffle(leaving, 'out'), reduce ? null : dock('out')]);
    const next = new DOMParser().parseFromString(html, 'text/html');

    const { i, ratio } = place();
    page.abort();
    page = new AbortController();
    document.documentElement.lang = next.documentElement.lang;
    document.title = next.title;
    for (const sel of ['meta[name="description"]', 'link[rel="canonical"]']) {
      const fresh = $(sel, next);
      if (fresh) $(sel)?.replaceWith(fresh);
    }

    // the header stays; the menu takes its new words while it is out of sight
    for (const sel of ['.skip', '.bar__nav a']) {
      const fresh = $$(sel, next.body);
      $$(sel).forEach((el, n) => (el.textContent = fresh[n].textContent));
    }
    $('.bar__nav')!.setAttribute('aria-label', $('.bar__nav', next.body)!.getAttribute('aria-label')!);
    for (const { name, value } of $('.bar__lang', next.body)!.attributes) toggle.setAttribute(name, value);

    $('.name__art', next.body)?.classList.remove('play'); // the name doesn't drop in again
    $('main')!.replaceWith($('main', next.body)!);
    if (push) history.pushState(null, '', url.pathname + url.hash);
    shown = url.pathname;

    const section = $$('main > section')[i];
    const top =
      ratio === null || !section ? 0 : section.getBoundingClientRect().top + scrollY + ratio * section.offsetHeight;
    scrollTo({ top, behavior: 'instant' });
    init();
    if (!reduce) {
      void shuffle(onScreen(), 'in').catch(() => {});
      void dock('in').catch(() => {});
    }
  } catch {
    location.assign(url.href); // offline or the fetch failed: load it the ordinary way
  } finally {
    busy = false;
    toggle.removeAttribute('aria-busy');
  }
}

document.addEventListener('click', (e) => {
  const link = (e.target as Element).closest<HTMLAnchorElement>('a.bar__lang');
  if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  void switchTo(new URL(link.href), true);
});
for (const type of ['pointerover', 'focusin', 'touchstart']) {
  document.addEventListener(
    type,
    (e) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a.bar__lang');
      if (link) load(new URL(link.href).pathname).catch(() => {});
    },
    { passive: true },
  );
}
// back and forward between the two languages (hash-only changes keep the same path)
addEventListener('popstate', () => {
  if (location.pathname !== shown) void switchTo(new URL(location.href), false);
});

init();
