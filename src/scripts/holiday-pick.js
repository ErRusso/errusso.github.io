// Inlined in <head> (Base.astro) so the holiday palette is there on the first paint.
// Plain JS on purpose: it is copied into the page as it is. Dates are the visitor's own.
// Sets <html data-holiday> and <html data-season> (the holiday plus its year, the key the hide button remembers).
// `?holiday=<name>` shows any of them on any day, also one that was hidden; `?holiday=off` shows none (Lighthouse).
(() => {
  const html = document.documentElement;
  const now = new Date();
  const y = now.getFullYear();
  const day = (month, date) => new Date(y, month - 1, date).getTime();

  // Easter Sunday: the anonymous Gregorian algorithm (Meeus/Jones/Butcher)
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = (shift) =>
    new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1 + shift).getTime();

  // first match wins: a single day comes before a longer stretch it can fall into
  const holidays = [
    ['newyear', day(1, 1), day(1, 1)],
    ['valentine', day(2, 14), day(2, 14)],
    ['carnival', easter(-52), easter(-47)], // Giovedì grasso to Martedì grasso
    ['easter', easter(-2), easter(1)], // Good Friday to Easter Monday
    ['republic', day(6, 2), day(6, 2)],
    ['ferragosto', day(8, 15), day(8, 15)],
    ['birthday', day(10, 23), day(10, 23)],
    ['halloween', day(10, 24), day(10, 31)],
    ['christmas', day(12, 1), day(12, 26)],
    ['newyear', day(12, 27), day(12, 31)],
  ];
  const today = day(now.getMonth() + 1, now.getDate());
  const names = holidays.map(([name]) => name);
  const forced = new URLSearchParams(location.search).get('holiday');
  if (forced === 'off') return;
  const name = names.includes(forced) ? forced : holidays.find(([, from, to]) => today >= from && today <= to)?.[0];
  if (!name) return;

  // 1 January still belongs to the season that started in December
  const season = `${name}-${name === 'newyear' && now.getMonth() === 0 ? y - 1 : y}`;
  let hidden = false;
  try {
    hidden = localStorage.getItem('holiday-off') === season;
  } catch {
    // storage blocked: the theme just shows
  }
  if (hidden && name !== forced) return;
  html.dataset.holiday = name;
  html.dataset.season = season;
})();
