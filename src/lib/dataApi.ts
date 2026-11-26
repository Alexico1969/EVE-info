import type { Category, Entry, GameBundle, ItemDetail, LinkInfo, Price, QuickLink } from './types';

export type QuickLinkSlots = (QuickLink | null)[];
/** Tile groups: "top" (the strip above results), "dotlan" (the right-hand panel). */
export type QuickLinkGroups = Record<string, QuickLinkSlots>;
export interface AllData {
  entries: Entry[];
  categories: Category[];
  quickLinks: QuickLinkGroups;
}

/** Everything the UI needs from storage. The Electron preload will provide the same shape. */
export interface DataApi {
  load(): Promise<AllData>;
  saveEntry(entry: Entry): Promise<Entry>;
  deleteEntry(id: string): Promise<void>;
  saveCategories(categories: Category[]): Promise<Category[]>;
  saveQuickLinks(group: string, links: QuickLinkSlots): Promise<QuickLinkSlots>;
  /** Delete a category and move its entries to `moveTo`. Returns everything fresh. */
  deleteCategory(id: string, moveTo: string): Promise<AllData>;
  /** Load an export file: "merge" keeps what's here, "replace" swaps it all. */
  importData(data: unknown, mode: 'merge' | 'replace'): Promise<AllData>;
  /** Fetch a page on the back end and return its logo and a 3-letter abbreviation. */
  linkInfo(url: string): Promise<LinkInfo>;
  /** Searchable game data (items, systems) built from the SDE. */
  gameBundle(): Promise<GameBundle>;
  itemDetail(id: number): Promise<ItemDetail>;
  /** Jita prices, cached for 30 minutes by the back end. */
  prices(ids: number[], fresh?: boolean): Promise<Record<number, Price>>;

  // Desktop app only (undefined in the browser dev version):
  appInfo?(): Promise<AppInfo>;
  /** Pick a new data folder; takes effect after a restart. */
  chooseDataDir?(): Promise<{ changed: boolean; dir?: string; copied?: boolean }>;
  resetDataDir?(): Promise<{ changed: boolean }>;
  relaunch?(): Promise<void>;
}

export interface AppInfo {
  version: string;
  dataDir: string;
  defaultDataDir: string;
  isDefaultDataDir: boolean;
  gameDataDir: string;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const msg = await res.json().catch(() => ({}));
    throw new Error(msg.error ?? `${method} ${path} failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const httpApi: DataApi = {
  load: () => call('GET', '/data'),
  saveEntry: (entry) => call('PUT', `/entries/${encodeURIComponent(entry.id)}`, entry),
  deleteEntry: (id) => call('DELETE', `/entries/${encodeURIComponent(id)}`),
  saveCategories: (categories) => call('PUT', '/categories', categories),
  saveQuickLinks: (group, links) => call('PUT', `/quicklinks/${encodeURIComponent(group)}`, links),
  deleteCategory: (id, moveTo) => call('POST', '/categories/delete', { id, moveTo }),
  importData: (data, mode) => call('POST', '/import', { data, mode }),
  linkInfo: (url) => call('POST', '/link-info', { url }),
  gameBundle: () => call('GET', '/game'),
  itemDetail: (id) => call('GET', `/game/type/${id}`),
  prices: (ids, fresh) => call('GET', `/prices?ids=${ids.join(',')}${fresh ? '&fresh=1' : ''}`),
};

declare global {
  interface Window {
    eveInfoApi?: DataApi;
  }
}

export const dataApi: DataApi = window.eveInfoApi ?? httpApi;
