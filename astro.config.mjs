import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://errusso.github.io',
  output: 'static',
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
});
