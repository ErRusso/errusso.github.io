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
    'I build command-line tools, systems and Linux software, web interfaces and interactive pieces, in C++, C, Rust and TypeScript.',
  languages: ['C++', 'C', 'Rust', 'TypeScript'],
};

/** Site languages. English lives at `/`, Italian at `/it/`. Copy for the Italian page is in `src/i18n.ts` and the `it` fields below. */
export const locales = ['en', 'it'] as const;
export type Lang = (typeof locales)[number];

export const taglineIt =
  'Sviluppo strumenti da riga di comando, sistemi e software per Linux, interfacce web e lavori interattivi, in C++, C, Rust e TypeScript.';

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

export interface CaseStudy {
  en: { lead: string; points: [string, string][] };
  it: { lead: string; points: [string, string][] };
}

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
 * Longer write-ups for my own projects, keyed by repo name. A repo listed here gets a full
 * case study in the work section; any other visible repo shows up as a one-line row.
 */
export const caseStudies: Record<string, CaseStudy> = {
  pipeduck: {
    en: {
      lead: 'Automatic audio ducking for PipeWire, for remote calls, your own microphone, or both.',
      points: [
        ['Fades, never jumps', 'Configurable fade-down and fade-back times, with smoothstep ramps both ways.'],
        ['Safe by design', 'Streams are restored by verified identity. Your default output is never overwritten.'],
        [
          'A real desktop app',
          'libadwaita settings window with live meters, tray icon, profiles and a never-duck list.',
        ],
        ['Rewritten for 2.0', 'Started in C++, now Rust, with Arch and Debian packaging.'],
      ],
    },
    it: {
      lead: 'Ducking audio automatico per PipeWire, per le chiamate, per il tuo microfono o per entrambi.',
      points: [
        [
          'Sfuma, senza scatti',
          'Tempi di abbassamento e di ritorno configurabili, con rampe smoothstep in entrambe le direzioni.',
        ],
        [
          'Sicuro per scelta',
          'Gli stream vengono ripristinati per identità verificata. L’uscita predefinita non viene mai sovrascritta.',
        ],
        [
          'Una vera app desktop',
          'Finestra di impostazioni libadwaita con indicatori in tempo reale, icona nel tray, profili e lista di esclusioni.',
        ],
        ['Riscritto per la 2.0', 'Nato in C++, ora in Rust, con pacchetti per Arch e Debian.'],
      ],
    },
  },
};

/**
 * Open-source projects I contribute to (owner/repo). Description, stars, merged-PR count
 * and the latest PR titles are fetched from GitHub at build time; `summary` is my own
 * one-liner about what I contributed, and `description` is used only if GitHub is unreachable.
 */
export const contributions = [
  {
    repo: 'napi-bindings/marmotta',
    description: 'A Node.js native addon build tool.',
    summary:
      'packaging for native package managers, standalone single-file executables for every supported platform, structured logging, and managed or custom Zig toolchain selection.',
    it: {
      description: 'Uno strumento di build per gli addon nativi di Node.js.',
      summary:
        'pacchettizzazione per i gestori di pacchetti nativi, eseguibili standalone a file singolo per ogni piattaforma supportata, logging strutturato e scelta della toolchain Zig, gestita o personalizzata.',
    },
  },
  {
    repo: 'NickNaso/libgs',
    description: 'Ghostscript static libraries.',
    summary:
      'the CI that builds Ghostscript, the npm packages and the release workflow, parameter support, plus tests (Vitest), linting and documentation.',
    it: {
      description: 'Librerie statiche di Ghostscript.',
      summary:
        'la CI che compila Ghostscript, i pacchetti npm e il workflow di rilascio, il supporto ai parametri, più test (Vitest), linting e documentazione.',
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
