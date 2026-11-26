// Runs the desktop app against the Vite dev server (live reload of the UI).
//   npm run electron:dev
import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import electronPath from 'electron';

const { execSync } = await import('node:child_process');
execSync('node scripts/build-electron.mjs', { stdio: 'inherit' });

// Use a different port from `npm run dev`, so both can run at once.
const server = await createServer({ server: { port: 5174, strictPort: false } });
await server.listen();
const url = server.resolvedUrls?.local?.[0] ?? 'http://localhost:5174/';
console.log(`Vite dev server: ${url}`);

const child = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env: { ...process.env, VITE_DEV_SERVER_URL: url },
});
child.on('exit', async (code) => {
  await server.close();
  process.exit(code ?? 0);
});
