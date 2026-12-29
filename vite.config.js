import { defineConfig } from 'vite';

// Relative base so the same production build works on GitHub Pages
// (https://<user>.github.io/AFTERMATH/) and on any other static host.
export default defineConfig({
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
});
