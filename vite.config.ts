import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Gotov kurs se pakuje u jedan dist/index.html koji se može otvoriti i bez servera.
export default defineConfig({ base: './', plugins: [react(), viteSingleFile()], build: { chunkSizeWarningLimit: 6000 } });
