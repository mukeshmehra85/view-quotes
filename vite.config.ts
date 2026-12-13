import { defineConfig } from 'vite';

// GitHub Pages serves this project from a subpath (/<repo>/), so assets must
// use relative URLs. `base: './'` keeps the build working both there and
// when previewing locally.
export default defineConfig({
  root: 'src/view',
  // .env lives at the repo root, not in src/view — without this Vite looks
  // in `root` and silently builds with empty VITE_* values.
  envDir: '../..',
  base: './',
  publicDir: '../../public',
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
});
