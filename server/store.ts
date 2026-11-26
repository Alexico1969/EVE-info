// File-backed storage for entries and categories.
// Used by the Vite dev plugin now and by the Electron main process later.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Category, Entry, QuickLink } from '../src/lib/types';

const MAX_BACKUPS = 30;

export class Store {
  constructor(private dataDir: string) {}

  private file(name: string) {
    return join(this.dataDir, name);
  }

  private read<T>(name: string, fallback: T): T {
    const path = this.file(name);
    if (!existsSync(path)) return fallback;
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  }

  /** Back up the current file, then write atomically (temp file + rename). */
  private write(name: string, value: unknown) {
    const path = this.file(name);
    if (existsSync(path)) this.backup(name);
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n');
    renameSync(tmp, path);
  }

  private backup(name: string) {
    const dir = join(this.dataDir, 'backups');
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const base = name.replace(/\.json$/, '');
    copyFileSync(this.file(name), join(dir, `${base}-${stamp}.json`));
    const old = readdirSync(dir).filter((f) => f.startsWith(`${base}-`)).sort();
    for (const f of old.slice(0, Math.max(0, old.length - MAX_BACKUPS))) unlinkSync(join(dir, f));
  }

  load() {
    return {
      entries: this.read<Entry[]>('entries.json', []),
      categories: this.read<Category[]>('categories.json', []),
      quickLinks: this.readQuickLinks(),
    };
  }

  /** quicklinks.json holds one list of tile slots per group, e.g. { top: [...], dotlan: [...] }. */
  private readQuickLinks(): Record<string, (QuickLink | null)[]> {
    const raw = this.read<unknown>('quicklinks.json', {});
    if (Array.isArray(raw)) return { top: raw }; // early format: a single list
    return (raw ?? {}) as Record<string, (QuickLink | null)[]>;
  }

  saveQuickLinks(group: string, links: (QuickLink | null)[]): (QuickLink | null)[] {
    if (!/^[a-z0-9-]+$/.test(group)) throw new Error(`Bad tile group "${group}"`);
    if (!Array.isArray(links) || links.some((l) => l !== null && (typeof l !== 'object' || typeof l.url !== 'string'))) {
      throw new Error('Quick links must be a list of links or empty slots');
    }
    const all = this.readQuickLinks();
    all[group] = links;
    this.write('quicklinks.json', all);
    return links;
  }

  saveEntry(entry: Entry): Entry {
    if (!entry || typeof entry.id !== 'string' || !entry.id || typeof entry.title !== 'string') {
      throw new Error('Entry needs an id and a title');
    }
    const entries = this.read<Entry[]>('entries.json', []);
    const i = entries.findIndex((e) => e.id === entry.id);
    if (i >= 0) entries[i] = entry;
    else entries.push(entry);
    this.write('entries.json', entries);
    return entry;
  }

  deleteEntry(id: string) {
    const entries = this.read<Entry[]>('entries.json', []);
    const next = entries.filter((e) => e.id !== id);
    if (next.length === entries.length) throw new Error(`No entry with id "${id}"`);
    this.write('entries.json', next);
  }

  saveCategories(categories: Category[]): Category[] {
    if (!Array.isArray(categories) || categories.some((c) => !c.id || !c.name)) {
      throw new Error('Each category needs an id and a name');
    }
    this.write('categories.json', categories);
    return categories;
  }

  /** Remove a category, moving its entries to another one in the same step. */
  deleteCategory(id: string, moveTo: string) {
    const categories = this.read<Category[]>('categories.json', []);
    if (!categories.some((c) => c.id === id)) throw new Error(`No category "${id}"`);
    if (id === moveTo || !categories.some((c) => c.id === moveTo)) throw new Error('Pick another category to move its entries to');
    const entries = this.read<Entry[]>('entries.json', []);
    if (entries.some((e) => e.category === id)) {
      this.write('entries.json', entries.map((e) => (e.category === id ? { ...e, category: moveTo } : e)));
    }
    this.write('categories.json', categories.filter((c) => c.id !== id));
    return this.load();
  }

  /**
   * Import an export file. "replace" swaps in everything it contains;
   * "merge" adds new items and overwrites ones with the same id, keeping the rest.
   */
  importAll(data: ExportData, mode: 'merge' | 'replace') {
    if (!data || data.app !== 'eve-info' || !Array.isArray(data.entries) || !Array.isArray(data.categories)) {
      throw new Error('This is not an EVE Info export file');
    }
    for (const e of data.entries) if (!e?.id || typeof e.title !== 'string') throw new Error('An entry in the file has no id or title');
    for (const c of data.categories) if (!c?.id || !c.name) throw new Error('A category in the file has no id or name');

    const byId = <T extends { id: string }>(current: T[], incoming: T[]) => {
      const map = new Map(current.map((x) => [x.id, x]));
      for (const x of incoming) map.set(x.id, x);
      return [...map.values()];
    };

    const current = this.load();
    const entries = mode === 'replace' ? data.entries : byId(current.entries, data.entries);
    const categories = mode === 'replace' ? data.categories : byId(current.categories, data.categories);
    // Entries must point at a category that exists; anything orphaned goes to the first one.
    const catIds = new Set(categories.map((c) => c.id));
    const fallback = categories.slice().sort((a, b) => a.order - b.order)[0]?.id;
    const fixed = entries.map((e) => (catIds.has(e.category) || !fallback ? e : { ...e, category: fallback }));

    this.write('categories.json', categories);
    this.write('entries.json', fixed);
    if (data.quickLinks && typeof data.quickLinks === 'object') {
      this.write('quicklinks.json', mode === 'replace' ? data.quickLinks : { ...this.readQuickLinks(), ...data.quickLinks });
    }
    return this.load();
  }
}

export interface ExportData {
  app: 'eve-info';
  version: number;
  exportedAt?: string;
  entries: Entry[];
  categories: Category[];
  quickLinks?: Record<string, (QuickLink | null)[]>;
}
