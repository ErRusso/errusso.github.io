/**
 * Single place to control what the site shows.
 * Everything else (projects, stats, activity, language mix) is pulled from GitHub
 * at build time.
 *
 * NOTE: only import this from .astro frontmatter / build-time code, never from client scripts,
 * so the `hidden` list below is never shipped to the browser.
 */
export const profile = {
  handle: 'errusso',
  name: 'Simone Russo',
  github: 'ErRusso',
  email: 's.russo06@icloud.com',
  instagram: 'erru.sso',
  site: 'https://errusso.github.io',
  languages: ['C++', 'C', 'Rust', 'TypeScript'],
};

/** Site languages. English lives at `/`, Italian at `/it/`. Copy for the Italian page is in `src/i18n.ts` and the `it` fields below. */
export const locales = ['en', 'it'] as const;
export type Lang = (typeof locales)[number];

/** Repos that must never appear anywhere on the site (cards, stats, activity, languages). */
export const hidden: string[] = [
  'ViceTux',
  'TankManager',
  'packly-pocket-knife',
  'esamePP2',
  'ErRusso', // the profile README repo
  'errusso.github.io', // this site
];

/** Repos shown first, in this order. Anything else visible follows, newest push first. */
export const featured: string[] = ['folivox', 'pipeduck', 'pipeq'];

/** My game. Its card comes first in the work section and opens the trailer. */
export const game = {
  name: 'Ghostwriter',
  trailer: 'https://www.youtube.com/shorts/kRdZOPS-deo',
  card: {
    en: 'A funny, turn-based RPG inside a pop-up book, now in development. Steal words from signs, write them on the world and watch them come true.',
    it: 'Un divertente RPG a turni dentro un libro pop-up, ora in sviluppo. Ruba le parole dai cartelli, scrivile sul mondo e guardale avverarsi.',
  },
};

/** The "what I make" list in the About section. */
export const capabilities = [
  {
    title: 'Tools & CLIs',
    body: 'Small programs that do one job well. Command-line utilities, background services and scripts with sensible defaults, readable output and no surprises.',
    it: {
      title: 'Strumenti e CLI',
      body: 'Piccoli programmi che fanno bene una cosa sola. Utilità da riga di comando, servizi in background e script con impostazioni sensate, output leggibile e nessuna sorpresa.',
    },
  },
  {
    title: 'Systems & Linux',
    body: 'Software that sits close to the machine. C, C++ and Rust on Linux: services, desktop integrations and the plumbing other programs lean on.',
    it: {
      title: 'Sistemi e Linux',
      body: 'Software vicino alla macchina. C, C++ e Rust su Linux: servizi, integrazioni con il desktop e l’infrastruttura su cui si appoggiano gli altri programmi.',
    },
  },
  {
    title: 'Web & interfaces',
    body: 'Fast, accessible front-ends and static sites in TypeScript. Typed and light on dependencies, built to load quickly and read clearly.',
    it: {
      title: 'Web e interfacce',
      body: 'Front-end veloci e accessibili e siti statici in TypeScript. Tipizzati, con poche dipendenze, pensati per caricarsi in fretta e leggersi bene.',
    },
  },
  {
    title: 'Interactive & creative',
    body: 'Motion, shaders and generative graphics. WebGL and canvas pieces that respond to scroll and touch.',
    it: {
      title: 'Interattivo e creativo',
      body: 'Movimento, shader e grafica generativa. Opere in WebGL e canvas che rispondono allo scroll e al tocco.',
    },
  },
];

/**
 * Card text for my own repos, keyed by repo name. A repo without an entry shows its GitHub
 * description, so new repos still appear on their own.
 */
export const blurbs: Record<string, Record<Lang, string>> = {
  folivox: {
    en: 'An e-book reader that reads aloud with local AI voices, built on Foliate.',
    it: 'Un lettore di e-book che legge ad alta voce con voci AI locali, basato su Foliate.',
  },
  pipeduck: {
    en: 'Automatic audio ducking for PipeWire: music steps back while someone speaks.',
    it: 'Ducking audio automatico per PipeWire: la musica si fa da parte mentre qualcuno parla.',
  },
  pipeq: {
    en: 'A per-device equalizer for PipeWire: every headphone and mic gets its own sound.',
    it: 'Un equalizzatore per PipeWire, dispositivo per dispositivo: ogni cuffia e microfono ha il suo suono.',
  },
};

/**
 * Open-source projects I contribute to (owner/repo). Description, stars, merged-PR count
 * and the latest PR titles are fetched from GitHub at build time; `card` is my own
 * wording for what the project is and what I contributed.
 */
export const contributions = [
  {
    repo: 'napi-bindings/marmotta',
    description: 'A Node.js native addon build tool.',
    card: {
      en: 'A Node.js native addon build tool. I worked on packaging, standalone executables, logging and Zig toolchains.',
      it: 'Uno strumento di build per addon nativi di Node.js. Ho lavorato su pacchetti, eseguibili standalone, logging e toolchain Zig.',
    },
  },
  {
    repo: 'NickNaso/libgs',
    description: 'Ghostscript static libraries.',
    card: {
      en: 'Ghostscript static libraries. I built the CI, the npm packages and the release workflow, plus tests and docs.',
      it: 'Librerie statiche di Ghostscript. Ho creato la CI, i pacchetti npm e il workflow di rilascio, più test e documentazione.',
    },
  },
];

/** Toolbox rows. Edit freely. */
export const stack: string[] = [
  'C++',
  'C',
  'Rust',
  'TypeScript',
  'Linux',
  'Systems',
  'Tooling',
  'WebGL',
  'GLSL',
  'Astro',
  'CLI',
  'Canvas',
];
