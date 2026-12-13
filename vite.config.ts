import { defineConfig } from 'vite';

// GitHub Pages serves this project from a subpath (/<repo>/), so assets must
// use relative URLs. `base: './'` keeps the build working both there and
// when previewing locally.
export default defineConfig({
  root: 'src/view',
  base: './',
  publicDir: '../../public',
  build: {
    outDir: '../../dist',
    emptyOutDir: true,
  },
});
