# errusso.github.io

Static Astro + TypeScript with plain CSS and one small script. No runtime framework or animation library; fonts are self-hosted variable fonts.

- **Edit what shows:** `src/config.ts` controls the name, email, Instagram handle, "what I make" list, project card text, hidden repos, featured order and toolbox.
- **GitHub data:** repos, upstream contributions, merged pull requests and the latest commits are fetched at build time (`src/lib/github.ts`). New public repos appear on the next build.
- **Run locally:** `npm install && npm run dev`

## Develop and release

- Work on a branch and open a pull request into `main`; never commit to `main` directly.
- `bun debug` (or `npm run debug`) starts the dev server with a panel to try every holiday theme, the New Year countdown and any date (`?holiday=<name>`, `?now=<date and time>`).
- `npm run verify` runs the code checks CI runs (format, lint, types, build).
- `npm run lighthouse` audits `dist/` on mobile and desktop and needs Chrome or Chromium (`CHROME_PATH`). Every category must score 95 or more.
- Merging into `main` publishes the site to GitHub Pages and creates a release. Raise `version` in `package.json` for a minor or major release.

## Languages

English lives at `/` and Italian at `/it/` (static pages from the same `src/components/Home.astro`). UI copy for both is in `src/i18n.ts`; the Italian text of the capabilities, project cards and upstream contributions is in the `it` fields of `src/config.ts`. Repo descriptions pulled from GitHub stay as written on GitHub. The About statement, the hero lines and the contact copy are in `i18n.ts`; the real name feeds the JSON-LD Person (with GitHub and Instagram in `sameAs`). To add a language, extend `locales` in `config.ts`, add its copy to `i18n.ts` and a page under `src/pages/<lang>/`.
