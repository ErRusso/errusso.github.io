// Dev only: Base.astro inlines it before holiday-pick.js, and never in the build.
// `?now=2026-12-31T23:59:50` (local time) moves the page's clock, so the holiday dates and the New Year countdown
// can be tried on any day. The clock keeps ticking from there.
(() => {
  const now = new URLSearchParams(location.search).get('now');
  const target = now ? new Date(now).getTime() : NaN;
  if (Number.isNaN(target)) return;
  const RealDate = Date;
  const shift = target - RealDate.now();
  class ShiftedDate extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [RealDate.now() + shift]));
    }
    static now() {
      return RealDate.now() + shift;
    }
  }
  window.Date = ShiftedDate;
})();
