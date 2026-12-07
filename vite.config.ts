import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build`     → dist/index.html: jedna datoteka, otvara se i bez interneta.
// `npm run build:web` → dist-web/: odvojene datoteke za GitHub Pages (brže učitavanje, preglednik ih pamti).
export default defineConfig(({ mode }) =>
  mode === 'web'
    ? { base: './', plugins: [react()], build: { outDir: 'dist-web', chunkSizeWarningLimit: 6000 } }
    : { base: './', plugins: [react(), viteSingleFile()], build: { chunkSizeWarningLimit: 6000 } },
);
