/**
 * UI copy for both languages. Project/capability/contribution text lives in `config.ts` (the `it` fields).
 * Build-time only (imported from .astro frontmatter), except `locale`, which is mirrored in <html lang>.
 */
import type { Lang } from './config';

export const locale: Record<Lang, string> = { en: 'en-GB', it: 'it-IT' };
export const ogLocale: Record<Lang, string> = { en: 'en_GB', it: 'it_IT' };
/** Path each language lives at. */
export const path: Record<Lang, string> = { en: '/', it: '/it/' };

const en = {
  title: 'Simone Russo (errusso) · builds software of many kinds',
  description:
    'Simone Russo (errusso), Computer Science student at the University of Molise, builds command-line tools, systems and Linux software, web interfaces and interactive pieces. Open source, rebuilt weekly from GitHub.',
  skip: 'Skip to content',
  navLabel: 'Primary',
  nav: { work: 'Work', pulse: 'Pulse', about: 'About', contact: 'Contact' },
  switchLabel: 'Switch language to Italian',
  heroWho: (n: string) => `${n} · Computer Science student at UniMol`,
  heroTitle: ['Software that sits', 'close to the machine.'],
  seeWork: 'See the work',
  demoLabel: 'Try the latest one · PipeDuck for PipeWire',
  demoLead: 'When someone speaks, the music steps back. <em>Then it comes back, smoothly.</em>',
  demoStart: 'Start talking',
  demoStop: 'Stop talking',
  demoCall: 'Voice call',
  demoRest: 'Everything else',
  demoQuiet: 'Quiet',
  demoSpeaking: 'Speaking',
  demoFull: 'Full volume',
  demoDucked: 'Ducked',
  workTitle: 'Built, and <em>built into.</em>',
  workSub: 'My own work, and the projects I’ve shipped merged pull requests to.',
  mine: 'Mine',
  noDesc: 'An open-source project.',
  readCode: 'Read the code',
  myPart: 'My part:',
  merged: (n: number) => `merged PR${n === 1 ? '' : 's'}`,
  contributor: 'Contributor',
  pulseTitle: ['Lately,', 'in order.'],
  pulseSub: 'Merged pull requests, read from GitHub and rebuilt every Monday.',
  logHead: 'Latest commits · type / hash',
  quiet: 'A quiet few weeks: heads down on something new.',
  toolbox: '(Toolbox)',
  aboutLabel: 'About',
  aboutTitle: (n: string) =>
    `I’m <strong>${n}</strong>. I study Computer Science at the University of Molise, on the <em>Pesche campus</em>, and what I build is open source.`,
  makeLabel: 'What I make',
  contactLabel: '(Contact)',
  contactH: 'Contact',
  cta: ['Got something', 'to build?'],
  ctaAria: (e: string) => `Got something to build? Email ${e}`,
  contactSub: (mail: string, gh: string, ig: string) =>
    `The best way to reach me is by email at ${mail}. You can also open an issue or follow along on ${gh}, or find me on ${ig}.`,
  igAria: 'Instagram (opens in a new tab)',
  ghAria: 'GitHub (opens in a new tab)',
  built: (d: string) => `Built ${d} · rebuilt every Monday from GitHub`,
  backTop: 'Back to top ↑',
};

const it: typeof en = {
  title: 'Simone Russo (errusso) · sviluppa software di ogni genere',
  description:
    'Simone Russo (errusso), studente di Informatica all’Università degli Studi del Molise, sviluppa strumenti da riga di comando, sistemi e software per Linux, interfacce web e lavori interattivi. Open source, ricostruito ogni settimana da GitHub.',
  skip: 'Vai al contenuto',
  navLabel: 'Principale',
  nav: { work: 'Lavori', pulse: 'Attività', about: 'Chi sono', contact: 'Contatti' },
  switchLabel: 'Cambia lingua in inglese',
  heroWho: (n) => `${n} · Studente di Informatica a UniMol`,
  heroTitle: ['Software che sta', 'vicino alla macchina.'],
  seeWork: 'Guarda i lavori',
  demoLabel: 'Prova l’ultimo · PipeDuck per PipeWire',
  demoLead: 'Quando qualcuno parla, la musica si fa da parte. <em>Poi ritorna, con dolcezza.</em>',
  demoStart: 'Inizia a parlare',
  demoStop: 'Smetti di parlare',
  demoCall: 'Chiamata vocale',
  demoRest: 'Tutto il resto',
  demoQuiet: 'Silenzio',
  demoSpeaking: 'Qualcuno parla',
  demoFull: 'Volume pieno',
  demoDucked: 'Abbassato',
  workTitle: 'Cose create, <em>e migliorate.</em>',
  workSub: 'I miei lavori e i progetti in cui sono state accettate le mie pull request.',
  mine: 'Mio',
  noDesc: 'Un progetto open source.',
  readCode: 'Leggi il codice',
  myPart: 'Il mio contributo:',
  merged: (n) => (n === 1 ? 'PR accettata' : 'PR accettate'),
  contributor: 'Contributore',
  pulseTitle: ['Ultimamente,', 'in ordine.'],
  pulseSub: 'Pull request accettate, lette da GitHub e aggiornate ogni lunedì.',
  logHead: 'Ultimi commit · tipo / hash',
  quiet: 'Qualche settimana tranquilla: sono al lavoro su qualcosa di nuovo.',
  toolbox: '(Strumenti)',
  aboutLabel: 'Chi sono',
  aboutTitle: (n) =>
    `Sono <strong>${n}</strong>. Studio Informatica all’Università degli Studi del Molise, nel <em>campus di Pesche</em>, e quello che costruisco è open source.`,
  makeLabel: 'Cosa faccio',
  contactLabel: '(Contatti)',
  contactH: 'Contatti',
  cta: ['Hai qualcosa', 'da costruire?'],
  ctaAria: (e) => `Hai qualcosa da costruire? Scrivimi a ${e}`,
  contactSub: (mail, gh, ig) =>
    `Il modo migliore per contattarmi è via email a ${mail}. Puoi anche aprire una issue, seguirmi su ${gh} o trovarmi su ${ig}.`,
  igAria: 'Instagram (si apre in una nuova scheda)',
  ghAria: 'GitHub (si apre in una nuova scheda)',
  built: (d) => `Build del ${d} · ricostruito ogni lunedì da GitHub`,
  backTop: 'Torna su ↑',
};

export const t = { en, it };
