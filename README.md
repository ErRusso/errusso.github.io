# errusso.github.io

> **Design rationale: "Same parts, many things."**
>
> 1. Concept: a single kit of ~2,000 small parts (squares, circles, triangles, rings, crosses) gets rebuilt into whatever is being made. That fits a builder whose output ranges across CLIs, systems software, web and interactive work.
> 2. Hero: the parts start sorted in a tray, then assemble into the name. Scrolling takes the name apart and rebuilds it as a terminal prompt, a chip, a browser window and a generative spiral, and finally sorts the parts back into the tray.
> 3. Palette: cobalt `#2A33D6`, bone `#F1EEE7`, signal orange `#FF5A1F` and navy ink `#12153A`. Sections hand the page colour to each other as you scroll.
> 4. Type: Fraunces (variable serif with optical size, weight, SOFT and WONK axes) for display and text, set against Geist Mono labels. The result reads as a workshop catalogue, not a tech-startup grotesque.
> 5. Motion: everything is assembly. Parts lerp along staggered arcs, project thumbnails build the repo's initial from parts, commit charts stack parts by week, and the cursor is a part that turns into a circle on links. Everything is scrubbed and reversible, with a static layout under `prefers-reduced-motion`.

Astro + TypeScript, GSAP/ScrollTrigger, Lenis and raw WebGL (one `gl.POINTS` draw call with shapes made from SDFs). Fonts are self-hosted variable fonts. There is no runtime framework.

- **Edit what shows:** `src/config.ts` controls the owner's real name (`profile.name`), email, Instagram handle (`profile.instagram`), the tagline, the "what I make" capabilities, hidden repos, featured order and the stack band.
- **GitHub data:** repos, stars, the commit chart and the latest commits are fetched from GitHub at build time (`src/lib/github.ts`).
  New public repos appear on the next build, each with a generated thumbnail: its initial, built from parts.
- **Run locally:** `npm install && npm run dev`

## Develop and release

- Work on a branch and open a pull request into `main`; never commit to `main` directly.
- `npm run verify` runs the code checks CI runs (format, lint, types, build).
- `npm run lighthouse` audits `dist/` on mobile and desktop and needs Chrome or Chromium (`CHROME_PATH`). Every category must score 95 or more.
- Merging into `main` publishes the site to GitHub Pages and creates a release. Raise `version` in `package.json` for a minor or major release.

## Languages

English lives at `/` and Italian at `/it/` (static pages from the same `src/components/Home.astro`). UI copy for both is in `src/i18n.ts`; the Italian text of the capabilities and upstream contributions is in the `it` fields of `src/config.ts`. Repo descriptions pulled from GitHub stay as written on GitHub. The short About block (`aboutBody`), the hero name line and the contact copy are in `i18n.ts`; the real name feeds the JSON-LD Person (with GitHub and Instagram in `sameAs`). To add a language, extend `locales` in `config.ts`, add its copy to `i18n.ts` and a page under `src/pages/<lang>/`.
