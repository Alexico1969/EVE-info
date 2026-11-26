import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { devApiPlugin } from './server/devApiPlugin';

const dataDir = fileURLToPath(new URL('./data', import.meta.url));

export default defineConfig({
  plugins: [react(), devApiPlugin(dataDir)],
  // Relative asset paths so the same build can later load inside Electron (file://).
  base: './',
  server: {
    port: 5173,
    strictPort: true,
    watch: { ignored: ['**/data/**'] },
  },
});
