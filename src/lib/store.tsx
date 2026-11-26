import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dataApi, type AllData, type QuickLinkGroups, type QuickLinkSlots } from './dataApi';
import type { Category, Entry } from './types';

interface DataState {
  loading: boolean;
  error: string | null;
  entries: Entry[];
  categories: Category[]; // sorted by order
  quickLinks: QuickLinkGroups;
  getEntry(id: string): Entry | undefined;
  getCategory(id: string): Category | undefined;
  counts: Map<string, number>;
  saveEntry(entry: Entry): Promise<Entry>;
  deleteEntry(id: string): Promise<void>;
  saveCategories(categories: Category[]): Promise<void>;
  saveQuickLinks(group: string, links: QuickLinkSlots): Promise<void>;
  deleteCategory(id: string, moveTo: string): Promise<void>;
  importData(data: unknown, mode: 'merge' | 'replace'): Promise<void>;
}

const DataContext = createContext<DataState | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [rawCategories, setCategories] = useState<Category[]>([]);
  const [quickLinks, setQuickLinks] = useState<QuickLinkGroups>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dataApi
      .load()
      .then((d) => {
        setEntries(d.entries);
        setCategories(d.categories);
        setQuickLinks(d.quickLinks ?? {});
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, []);

  const saveEntry = useCallback(async (entry: Entry) => {
    const saved = await dataApi.saveEntry(entry);
    setEntries((prev) => {
      const i = prev.findIndex((e) => e.id === saved.id);
      if (i < 0) return [...prev, saved];
      const next = prev.slice();
      next[i] = saved;
      return next;
    });
    return saved;
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    await dataApi.deleteEntry(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const saveCategories = useCallback(async (cats: Category[]) => {
    setCategories(await dataApi.saveCategories(cats));
  }, []);

  const saveQuickLinks = useCallback(async (group: string, links: QuickLinkSlots) => {
    const saved = await dataApi.saveQuickLinks(group, links);
    setQuickLinks((prev) => ({ ...prev, [group]: saved }));
  }, []);

  const applyAll = useCallback((d: AllData) => {
    setEntries(d.entries);
    setCategories(d.categories);
    setQuickLinks(d.quickLinks ?? {});
  }, []);

  const deleteCategory = useCallback(async (id: string, moveTo: string) => {
    applyAll(await dataApi.deleteCategory(id, moveTo));
  }, [applyAll]);

  const importData = useCallback(async (data: unknown, mode: 'merge' | 'replace') => {
    applyAll(await dataApi.importData(data, mode));
  }, [applyAll]);

  const value = useMemo<DataState>(() => {
    const categories = rawCategories.slice().sort((a, b) => a.order - b.order);
    const entryMap = new Map(entries.map((e) => [e.id, e]));
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const counts = new Map<string, number>();
    for (const e of entries) counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    return {
      loading,
      error,
      entries,
      categories,
      quickLinks,
      counts,
      getEntry: (id) => entryMap.get(id),
      getCategory: (id) => catMap.get(id),
      saveEntry,
      deleteEntry,
      saveCategories,
      saveQuickLinks,
      deleteCategory,
      importData,
    };
  }, [entries, rawCategories, quickLinks, loading, error, saveEntry, deleteEntry, saveCategories, saveQuickLinks, deleteCategory, importData]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside <DataProvider>');
  return ctx;
}
