import { defineConfig } from 'vite';

// 100% local : aucun CDN, tout est bundle depuis node_modules.
// base relative pour pouvoir servir le build depuis n'importe quel sous-chemin.
export default defineConfig({
  root: '.',
  base: './',
  build: {
    target: 'es2020',
    outDir: 'dist',
    assetsInlineLimit: 0
  },
  server: {
    host: true,
    open: true
  }
});
