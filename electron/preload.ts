// Bridge between the UI and the main process. Exposes window.eveInfoApi with the same
// shape as the dev server's HTTP API (see src/lib/dataApi.ts), so the UI doesn't care which it gets.
import { contextBridge, ipcRenderer } from 'electron';

async function call(method: string, ...args: unknown[]) {
  try {
    return await ipcRenderer.invoke('api', method, args);
  } catch (e) {
    // Electron wraps errors as "Error invoking remote method 'api': Error: <message>"; keep just the message.
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(msg.replace(/^Error invoking remote method 'api': (Error: )?/, ''));
  }
}

contextBridge.exposeInMainWorld('eveInfoApi', {
  load: () => call('load'),
  saveEntry: (entry: unknown) => call('saveEntry', entry),
  deleteEntry: (id: string) => call('deleteEntry', id),
  saveCategories: (cats: unknown) => call('saveCategories', cats),
  saveQuickLinks: (group: string, links: unknown) => call('saveQuickLinks', group, links),
  deleteCategory: (id: string, moveTo: string) => call('deleteCategory', id, moveTo),
  importData: (data: unknown, mode: string) => call('importData', data, mode),
  linkInfo: (url: string) => call('linkInfo', url),
  gameBundle: async () => JSON.parse((await call('gameBundle')) as string),
  itemDetail: (id: number) => call('itemDetail', id),
  prices: (ids: number[], fresh?: boolean) => call('prices', ids, fresh),
  // Desktop-only extras
  appInfo: () => call('appInfo'),
  chooseDataDir: () => call('chooseDataDir'),
  resetDataDir: () => call('resetDataDir'),
  relaunch: () => call('relaunch'),
});
