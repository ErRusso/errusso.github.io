/**
 * Lighthouse gate: every category of every page must score 95 or more.
 * LH_PRESET=desktop audits the desktop layout; the default is Lighthouse's mobile profile.
 * `?holiday=off` keeps the holiday themes out, so the result does not depend on the day the audit runs.
 */
const desktop = process.env.LH_PRESET === 'desktop';
const categories = ['performance', 'accessibility', 'best-practices', 'seo'];

module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      url: ['http://localhost/index.html?holiday=off', 'http://localhost/it/index.html?holiday=off'],
      numberOfRuns: 3,
      settings: { ...(desktop && { preset: 'desktop' }), chromeFlags: '--headless=new' },
    },
    assert: {
      assertions: Object.fromEntries(
        categories.map((c) => [`categories:${c}`, ['error', { minScore: 0.95, aggregationMethod: 'median-run' }]]),
      ),
    },
    upload: { target: 'filesystem', outputDir: `.lighthouseci/${desktop ? 'desktop' : 'mobile'}` },
  },
};
