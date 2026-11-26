// Renders public/icon.svg to build/icon.png (512×512) using Electron itself.
//   npm run icon
// electron-builder turns build/icon.png into the Windows .ico for the installer and shortcuts.
const { app, BrowserWindow } = require('electron');
const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

const SIZE = 512;
const root = join(__dirname, '..');

app.whenReady().then(async () => {
  const svg = readFileSync(join(root, 'public', 'icon.svg'), 'utf8');
  const html = `<html><body style="margin:0;background:transparent">
    <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${SIZE}" height="${SIZE}"></body></html>`;
  const win = new BrowserWindow({ width: SIZE, height: SIZE, show: false, frame: false, transparent: true, useContentSize: true });
  await win.loadURL(`data:text/html;base64,${Buffer.from(html).toString('base64')}`);
  await new Promise((r) => setTimeout(r, 300));
  const image = await win.webContents.capturePage({ x: 0, y: 0, width: SIZE, height: SIZE });
  mkdirSync(join(root, 'build'), { recursive: true });
  writeFileSync(join(root, 'build', 'icon.png'), image.resize({ width: SIZE, height: SIZE }).toPNG());
  console.log('Wrote build/icon.png');
  app.quit();
});
