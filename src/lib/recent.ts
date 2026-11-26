// "Recently viewed" list kept in browser storage: a per-machine convenience, not part of your data.
import { useEffect, useSyncExternalStore } from 'react';

export interface RecentView {
  kind: 'entry' | 'item' | 'system';
  id: string;
  title: string;
  at: number;
}

const KEY = 'eve-info:recent';
const MAX = 12;
const listeners = new Set<() => void>();
let cache: RecentView[] | null = null;

function read(): RecentView[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    cache = [];
  }
  return cache!;
}

function write(list: RecentView[]) {
  cache = list;
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage unavailable: keep it in memory only */
  }
  listeners.forEach((l) => l());
}

export function recordView(v: Omit<RecentView, 'at'>) {
  const rest = read().filter((r) => !(r.kind === v.kind && r.id === v.id));
  write([{ ...v, at: Date.now() }, ...rest].slice(0, MAX));
}

export function clearRecent() {
  write([]);
}

export function useRecent(): RecentView[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    read,
  );
}

/** Record a page view once its title is known. */
export function useRecordView(kind: RecentView['kind'], id: string | undefined, title: string | undefined) {
  useEffect(() => {
    if (id && title) recordView({ kind, id, title });
  }, [kind, id, title]);
}
