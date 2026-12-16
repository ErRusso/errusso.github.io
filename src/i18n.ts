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
  hello: 'hi, I’m Simone —',
  make: ['I make software for Linux', 'and for the web.'],
  nowLabel: 'right now',
  now: 'Studying Computer Science at the University of Molise, and building open source.',
  aboutMe: 'About me',
  seeWork: 'See my work',
  mixer: ['voice', 'music'],
  readerVoice: 'local voice',
  workTitle: 'Selected <em>work.</em>',
  mine: 'My project',
  noDesc: 'An open-source project.',
  readCode: 'Read the code',
  merged: (n: number) => `${n} merged pull request${n === 1 ? '' : 's'}`,
  contributor: 'Contributor',
  pulseTitle: ['Lately,', 'in order.'],
  pulseSub: 'Merged pull requests and releases, read from GitHub and rebuilt every Monday.',
  kindPr: 'Pull request',
  kindRelease: 'Release',
  logHead: 'Latest commits · type / hash',
  quiet: 'A quiet few weeks: heads down on something new.',
  logFailed: 'GitHub didn’t answer when this page was built.',
  logSee: 'See the latest on GitHub',
  toolbox: '(Toolbox)',
  aboutHead: 'About <em>me.</em>',
  aboutTitle: (n: string) =>
    `I’m <strong>${n}</strong>. I study Computer Science at the University of Molise, on the <em>Pesche campus</em>, and what I build is open source.`,
  makeLabel: 'What I make',
  contactLabel: '(Contact)',
  cta: ['Got something', 'to build?'],
  mailLabel: 'Write to me',
  mailNote: 'Email is the best way to reach me.',
  mailSend: 'Send an email',
  copy: 'Copy address',
  copied: 'Address copied',
  copyFailed: 'Copy didn’t work. Select the address instead.',
  ghText: 'Open an issue, or follow along with what I build.',
  igText: 'Say hi there too.',
  newTab: '(opens in a new tab)',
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
  hello: 'ciao, sono Simone —',
  make: ['Faccio software per Linux', 'e per il web.'],
  nowLabel: 'in questo momento',
  now: 'Studio Informatica all’Università del Molise e sviluppo open source.',
  aboutMe: 'Chi sono',
  seeWork: 'Guarda i lavori',
  mixer: ['voce', 'musica'],
  readerVoice: 'voce locale',
  workTitle: 'Lavori <em>scelti.</em>',
  mine: 'Mio progetto',
  noDesc: 'Un progetto open source.',
  readCode: 'Leggi il codice',
  merged: (n) => `${n} pull request ${n === 1 ? 'accettata' : 'accettate'}`,
  contributor: 'Contributore',
  pulseTitle: ['Ultimamente,', 'in ordine.'],
  pulseSub: 'Pull request accettate e release, lette da GitHub e aggiornate ogni lunedì.',
  kindPr: 'Pull request',
  kindRelease: 'Release',
  logHead: 'Ultimi commit · tipo / hash',
  quiet: 'Qualche settimana tranquilla: sono al lavoro su qualcosa di nuovo.',
  logFailed: 'GitHub non ha risposto durante la build di questa pagina.',
  logSee: 'Guarda le novità su GitHub',
  toolbox: '(Strumenti)',
  aboutHead: 'Chi <em>sono.</em>',
  aboutTitle: (n) =>
    `Sono <strong>${n}</strong>. Studio Informatica all’Università degli Studi del Molise, nel <em>campus di Pesche</em>, e quello che costruisco è open source.`,
  makeLabel: 'Cosa faccio',
  contactLabel: '(Contatti)',
  cta: ['Hai qualcosa', 'da costruire?'],
  mailLabel: 'Scrivimi',
  mailNote: 'L’email è il modo migliore per contattarmi.',
  mailSend: 'Manda un’email',
  copy: 'Copia indirizzo',
  copied: 'Indirizzo copiato',
  copyFailed: 'Non è stato possibile copiare. Seleziona l’indirizzo.',
  ghText: 'Apri una issue o segui quello che costruisco.',
  igText: 'Passa a salutare anche lì.',
  newTab: '(si apre in una nuova scheda)',
  backTop: 'Torna su ↑',
};

export const t = { en, it };
