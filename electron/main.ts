// Electron main process: owns the window, the data files and all network calls.
// The React UI talks to it through the bridge in preload.ts (window.eveInfoApi).
import { app, BrowserWindow, dialog, ipcMain, screen, shell } from 'electron';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Store } from '../server/store';
import { GameData } from '../server/gameData';
import { Prices } from '../server/prices';
import { getLinkInfo } from '../server/linkInfo';

const isDev = !app.isPackaged;
const devServerUrl = process.env.VITE_DEV_SERVER_URL;

// ---------- Where the data lives ----------
// Dev: the project's data/ folder (same files `npm run dev` uses).
// Installed: %APPDATA%\EVE Info\data, seeded from the copy bundled with the installer.
// Settings can point it somewhere else; that choice is kept in config.json.

const userData = app.getPath('userData');
const configPath = join(userData, 'config.json');
const DATA_FILES = ['entries.json', 'categories.json', 'quicklinks.json'];

interface Config {
  dataDir?: string;
}

function readJson<T>(path: string, fallback: T): T {
  try {
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as T) : fallback;
  } catch {
    return fallback;
  }
}

const config = readJson<Config>(configPath, {});
const defaultDataDir = isDev ? join(app.getAppPath(), 'data') : join(userData, 'data');
const dataDir = config.dataDir && existsSync(config.dataDir) ? config.dataDir : defaultDataDir;

function seedIfEmpty(dir: string) {
  mkdirSync(dir, { recursive: true });
  if (existsSync(join(dir, 'entries.json'))) return;
  const seedDir = join(process.resourcesPath, 'seed');
  for (const f of DATA_FILES) {
    const from = join(seedDir, f);
    if (existsSync(from)) copyFileSync(from, join(dir, f));
  }
}
if (!isDev) seedIfEmpty(dataDir);

// Game data: a re-imported copy in the data folder wins over the one bundled with the app.
const sdeDir = existsSync(join(dataDir, 'sde', 'meta.json')) || isDev ? join(dataDir, 'sde') : join(process.resourcesPath, 'sde');

const store = new Store(dataDir);
const game = new GameData(sdeDir);
const prices = new Prices(join(dataDir, 'cache', 'prices.json'));

// ---------- API for the UI (same operations as the dev server's /api) ----------

const handlers: Record<string, (...args: never[]) => unknown> = {
  load: () => store.load(),
  saveEntry: (entry: never) => store.saveEntry(entry),
  deleteEntry: (id: string) => store.deleteEntry(id),
  saveCategories: (cats: never) => store.saveCategories(cats),
  saveQuickLinks: (group: string, links: never) => store.saveQuickLinks(group, links),
  deleteCategory: (id: string, moveTo: string) => store.deleteCategory(id, moveTo),
  importData: (data: never, mode: 'merge' | 'replace') => store.importAll(data, mode === 'replace' ? 'replace' : 'merge'),
  linkInfo: (url: string) => getLinkInfo(url),
  gameBundle: () => game.bundle(), // a JSON string; parsed in the preload
  itemDetail: (id: number) => {
    const d = game.type(Number(id));
    if (!d) throw new Error('Unknown item');
    return d;
  },
  prices: (ids: number[], fresh?: boolean) => prices.get((ids ?? []).map(Number).filter((n) => n > 0).slice(0, 100), !!fresh),
  appInfo: () => ({
    version: app.getVersion(),
    dataDir,
    defaultDataDir,
    isDefaultDataDir: dataDir === defaultDataDir,
    gameDataDir: sdeDir,
  }),
  chooseDataDir: async () => {
    const win = BrowserWindow.getFocusedWindow();
    const res = await dialog.showOpenDialog(win!, {
      title: 'Choose a folder for your EVE Info data',
      properties: ['openDirectory', 'createDirectory'],
      defaultPath: dataDir,
    });
    if (res.canceled || !res.filePaths[0]) return { changed: false };
    const dir = res.filePaths[0];
    if (dir === dataDir) return { changed: false };
    // A folder without data gets a copy of the current files; one with data is used as it is.
    const hasData = existsSync(join(dir, 'entries.json'));
    if (!hasData) {
      mkdirSync(dir, { recursive: true });
      for (const f of DATA_FILES) if (existsSync(join(dataDir, f))) copyFileSync(join(dataDir, f), join(dir, f));
    }
    writeFileSync(configPath, JSON.stringify({ ...config, dataDir: dir }, null, 2));
    return { changed: true, dir, copied: !hasData };
  },
  resetDataDir: () => {
    writeFileSync(configPath, JSON.stringify({ ...config, dataDir: undefined }, null, 2));
    return { changed: dataDir !== defaultDataDir };
  },
  relaunch: () => {
    app.relaunch();
    app.exit(0);
  },
};

ipcMain.handle('api', async (_e, method: string, args: unknown[]) => {
  const fn = handlers[method];
  if (!fn) throw new Error(`Unknown method ${method}`);
  return fn(...((args ?? []) as never[]));
});

// ---------- Window ----------

const windowStatePath = join(userData, 'window.json');
interface WindowState {
  x?: number;
  y?: number;
  width: number;
  height: number;
  maximized?: boolean;
}

function loadWindowState(): WindowState {
  const s = readJson<WindowState>(windowStatePath, { width: 1320, height: 880 });
  // Ignore a saved position that is no longer on any screen (e.g. a monitor was unplugged).
  if (s.x !== undefined && s.y !== undefined) {
    const visible = screen.getAllDisplays().some((d) => {
      const a = d.workArea;
      return s.x! < a.x + a.width - 100 && s.x! + s.width > a.x + 100 && s.y! >= a.y - 20 && s.y! < a.y + a.height - 100;
    });
    if (!visible) {
      delete s.x;
      delete s.y;
    }
  }
  return s;
}

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const state = loadWindowState();
  const iconPath = isDev ? join(app.getAppPath(), 'build', 'icon.png') : undefined; // installed app uses the exe icon
  const win = new BrowserWindow({
    ...state,
    minWidth: 420,
    minHeight: 500,
    backgroundColor: '#05070d',
    title: 'EVE Info',
    icon: iconPath && existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true,
    },
  });
  mainWindow = win;
  if (state.maximized) win.maximize();
  win.once('ready-to-show', () => win.show());

  const saveState = () => {
    if (win.isDestroyed()) return;
    const b = win.getNormalBounds();
    writeFileSync(windowStatePath, JSON.stringify({ ...b, maximized: win.isMaximized() }));
  };
  win.on('close', saveState);

  // Links that open a new window (target=_blank, quick-link tiles) go to the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // Never navigate the app window itself away from the app.
  win.webContents.on('will-navigate', (e, url) => {
    const own = devServerUrl ? url.startsWith(devServerUrl) : url.startsWith('file://');
    if (!own) {
      e.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  if (devServerUrl) win.loadURL(devServerUrl);
  else win.loadFile(join(__dirname, '..', 'dist', 'index.html'));
}

// One copy of the app at a time: launching it again brings the window forward.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
