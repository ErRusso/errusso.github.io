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
  tagline:
    'I build software in many shapes: command-line tools, systems and Linux software, web interfaces and interactive pieces.',
  languages: ['C++', 'C', 'Rust', 'TypeScript'],
};

/** Site languages. English lives at `/`, Italian at `/it/`. Copy for the Italian page is in `src/i18n.ts` and the `it` fields below. */
export const locales = ['en', 'it'] as const;
export type Lang = (typeof locales)[number];

export const taglineIt =
  'Sviluppo software in molte forme: strumenti da riga di comando, sistemi e software per Linux, interfacce web e lavori interattivi.';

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
export const featured: string[] = ['pipeduck'];

/**
 * The pinned "what I make" sequence. `form` picks the shape the parts assemble into
 * (prompt | chip | window | flow). Keep it to four entries.
 */
export const capabilities = [
  {
    form: 'prompt',
    title: 'Tools & CLIs',
    body: 'Small programs that do one job well. Command-line utilities, background services and scripts with sensible defaults, readable output and no surprises.',
    tags: ['CLI', 'Daemons', 'Automation', 'Config'],
    it: {
      title: 'Strumenti e CLI',
      body: 'Piccoli programmi che fanno bene una cosa sola. Utilità da riga di comando, servizi in background e script con impostazioni sensate, output leggibile e nessuna sorpresa.',
      tags: ['CLI', 'Daemon', 'Automazione', 'Configurazione'],
    },
  },
  {
    form: 'chip',
    title: 'Systems & Linux',
    body: 'Software that sits close to the machine. C, C++ and Rust on Linux: services, desktop integrations and the plumbing other programs lean on.',
    tags: ['C', 'C++', 'Rust', 'Linux'],
    it: {
      title: 'Sistemi e Linux',
      body: 'Software vicino alla macchina. C, C++ e Rust su Linux: servizi, integrazioni con il desktop e l’infrastruttura su cui si appoggiano gli altri programmi.',
      tags: ['C', 'C++', 'Rust', 'Linux'],
    },
  },
  {
    form: 'window',
    title: 'Web & interfaces',
    body: 'Fast, accessible front-ends and static sites in TypeScript. Typed and light on dependencies, built to load quickly and read clearly. This site is one of them.',
    tags: ['TypeScript', 'Astro', 'HTML & CSS', 'A11y'],
    it: {
      title: 'Web e interfacce',
      body: 'Front-end veloci e accessibili e siti statici in TypeScript. Tipizzati, con poche dipendenze, pensati per caricarsi in fretta e leggersi bene. Questo sito è uno di loro.',
      tags: ['TypeScript', 'Astro', 'HTML e CSS', 'A11y'],
    },
  },
  {
    form: 'flow',
    title: 'Interactive & creative',
    body: 'Motion, shaders and generative graphics. WebGL and canvas pieces that respond to scroll and touch, like the parts on this page.',
    tags: ['WebGL', 'GLSL', 'Canvas', 'Motion'],
    it: {
      title: 'Interattivo e creativo',
      body: 'Movimento, shader e grafica generativa. Opere in WebGL e canvas che rispondono allo scroll e al tocco, come le parti di questa pagina.',
      tags: ['WebGL', 'GLSL', 'Canvas', 'Movimento'],
    },
  },
] as const;

/**
 * Open-source projects I contribute to (owner/repo). Description, stars, merged-PR count
 * and the latest PR titles are fetched from GitHub at build time; `summary` is my own
 * one-liner about what I contributed, and `description` is used only if GitHub is unreachable.
 */
export const contributions = [
  {
    repo: 'napi-bindings/marmotta',
    description: 'Marmotta - a Node.js native addon build tool',
    summary:
      'Packaging for native package managers, standalone single-file executables for every supported platform, structured logging, and managed or custom Zig toolchain selection.',
    it: {
      description: 'Marmotta: uno strumento di build per gli addon nativi di Node.js',
      summary:
        'Pacchettizzazione per i gestori di pacchetti nativi, eseguibili standalone a file singolo per ogni piattaforma supportata, logging strutturato e scelta della toolchain Zig, gestita o personalizzata.',
    },
  },
  {
    repo: 'NickNaso/libgs',
    description: 'Ghostscript static libraries',
    summary:
      'The CI that builds Ghostscript, the npm packages and the release workflow, parameter support, plus tests (Vitest), linting and documentation.',
    it: {
      description: 'Librerie statiche di Ghostscript',
      summary:
        'La CI che compila Ghostscript, i pacchetti npm e il workflow di rilascio, il supporto ai parametri, più test (Vitest), linting e documentazione.',
    },
  },
];

/** Stack band. Edit freely. */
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
