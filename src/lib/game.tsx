// Game data in the browser: items and solar systems from the SDE, with their own search index.
// Loaded lazily the first time something needs it (search, item pages), then kept in memory.
import MiniSearch from 'minisearch';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { dataApi } from './dataApi';
import type { Entry, GameBundle, Price } from './types';

export interface GameItem {
  id: number;
  name: string;
  groupId: number;
  group: string;
  categoryId: number;
  category: string;
  metaGroup: string;
  marketable: boolean;
}

export interface SolarSystem {
  id: number;
  name: string;
  security: number;
  region: string;
  constellation: string;
}

export interface Game {
  items: GameItem[];
  systems: SolarSystem[];
  item(id: number): GameItem | undefined;
  system(id: number): SolarSystem | undefined;
  /** Lower-cased item name → item (for spotting item names in tags and text). */
  byName: Map<string, GameItem>;
  searchItems(q: string, limit?: number): GameItem[];
  searchSystems(q: string, limit?: number): SolarSystem[];
  build: GameBundle['meta']['build'];
}

type State = { status: 'idle' | 'loading' | 'missing' } | { status: 'ready'; game: Game };

const GameContext = createContext<{ state: State; load(): void } | null>(null);

const fuzzy = (term: string) => (term.length >= 5 ? 0.2 : term.length >= 4 ? 1 : false);
const prefix = (term: string) => term.length >= 2;

function buildGame(bundle: GameBundle): Game {
  const { meta } = bundle;
  const items: GameItem[] = bundle.items.map(([id, name, groupId, metaId, marketable]) => {
    const g = meta.groups[groupId];
    return {
      id,
      name,
      groupId,
      group: g?.[0] ?? '',
      categoryId: g?.[1] ?? 0,
      category: g ? meta.categories[g[1]] ?? '' : '',
      metaGroup: metaId ? meta.metaGroups[metaId] ?? '' : '',
      marketable: !!marketable,
    };
  });
  const systems: SolarSystem[] = bundle.systems.map(([id, name, security, regionId, constId]) => ({
    id,
    name,
    security,
    region: meta.regions[regionId] ?? '',
    constellation: meta.constellations[constId] ?? '',
  }));

  const itemIndex = new MiniSearch<GameItem>({
    fields: ['name', 'group'],
    storeFields: [],
    searchOptions: { boost: { name: 3, group: 1 }, prefix, fuzzy, combineWith: 'AND' },
  });
  itemIndex.addAll(items);
  const sysIndex = new MiniSearch<SolarSystem>({
    fields: ['name', 'region'],
    storeFields: [],
    searchOptions: { boost: { name: 3, region: 1 }, prefix, fuzzy: (t) => (t.length >= 5 ? 0.2 : false), combineWith: 'AND' },
  });
  sysIndex.addAll(systems);

  const itemMap = new Map(items.map((i) => [i.id, i]));
  const sysMap = new Map(systems.map((s) => [s.id, s]));
  const byName = new Map(items.map((i) => [i.name.toLowerCase(), i]));

  /** Cosmetics crowd out the real items for ship names ("Tengu" has dozens of SKINs), so they rank lower. */
  const COSMETIC = /SKIN|Emblem|Apparel|Hologram|Crate|Personalization|Special Edition/i;
  const weight = (x: unknown) => {
    const it = x as Partial<GameItem>;
    return it.group !== undefined && (COSMETIC.test(it.group) || COSMETIC.test(it.category ?? '')) ? 0.25 : 1;
  };

  /** Exact name first, then names that start with the query, then everything else by score. */
  const rank = <T extends { id: number; name: string }>(q: string, hits: { id: number; score: number }[], map: Map<number, T>) => {
    const ql = q.trim().toLowerCase();
    return hits
      .map((h) => ({ x: map.get(h.id)!, s: h.score }))
      .filter((h) => h.x)
      .map((h) => {
        const n = h.x.name.toLowerCase();
        return { ...h, s: h.s * weight(h.x) * (n === ql ? 100 : n.startsWith(ql) ? 4 : 1) };
      })
      .sort((a, b) => b.s - a.s)
      .map((h) => h.x);
  };

  return {
    items,
    systems,
    item: (id) => itemMap.get(id),
    system: (id) => sysMap.get(id),
    byName,
    searchItems: (q, limit = 20) => (q.trim() ? rank(q, itemIndex.search(q) as never, itemMap).slice(0, limit) : []),
    searchSystems: (q, limit = 8) => (q.trim() ? rank(q, sysIndex.search(q) as never, sysMap).slice(0, limit) : []),
    build: meta.build,
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const started = useRef(false);

  const load = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setState({ status: 'loading' });
    dataApi
      .gameBundle()
      .then((b) => setState({ status: 'ready', game: buildGame(b) }))
      .catch(() => setState({ status: 'missing' }));
  }, []);

  return <GameContext.Provider value={{ state, load }}>{children}</GameContext.Provider>;
}

/** Game data, loading it on first use. `game` is undefined until ready. */
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  const { state, load } = ctx;
  useEffect(load, [load]);
  return { status: state.status, game: state.status === 'ready' ? state.game : undefined };
}

/** Live Jita prices for a set of item ids (the back end caches them for 30 minutes). */
export function usePrices(ids: number[]) {
  const key = ids.slice().sort((a, b) => a - b).join(',');
  const [prices, setPrices] = useState<Record<number, Price>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!key) return;
    let alive = true;
    // Short delay so typing in the search box doesn't fire a request per keystroke.
    const t = setTimeout(() => {
      setLoading(true);
      setError(null);
      dataApi
        .prices(key.split(',').map(Number), nonce > 0)
        .then((p) => alive && setPrices((prev) => ({ ...prev, ...p })))
        .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)))
        .finally(() => alive && setLoading(false));
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [key, nonce]);

  return { prices, loading, error, reload: () => setNonce((n) => n + 1) };
}

// ---------- Helpers ----------

export const itemImage = (item: { id: number; categoryId: number }, size = 64) => {
  if (item.categoryId === 6 || item.categoryId === 18 || item.categoryId === 87) {
    return `https://images.evetech.net/types/${item.id}/render?size=${size}`; // ships, drones, fighters
  }
  if (item.categoryId === 9) return `https://images.evetech.net/types/${item.id}/bp?size=${size}`; // blueprints
  return `https://images.evetech.net/types/${item.id}/icon?size=${size}`;
};

/** Security as shown in game: one decimal, but anything above 0 and below 0.05 shows as 0.1. */
export const displaySec = (s: number) => (s > 0 && s < 0.05 ? 0.1 : Math.round(s * 10) / 10);

const SEC_COLORS = ['#f00000', '#d73000', '#f04800', '#f06000', '#d77700', '#efef00', '#8fef2f', '#00f000', '#00ef47', '#48f0c0', '#2fefef'];
export const secColor = (s: number) => SEC_COLORS[Math.max(0, Math.min(10, Math.round(displaySec(s) * 10)))];
export const secClass = (s: number) => (displaySec(s) >= 0.5 ? 'High-sec' : displaySec(s) > 0 ? 'Low-sec' : 'Null-sec');

export const dotlanSystemUrl = (name: string) => `https://evemaps.dotlan.net/system/${encodeURIComponent(name.replace(/ /g, '_'))}`;
export const isWormholeSystem = (name: string) => /^J\d{6}$/.test(name) || name === 'Thera';

export function formatIsk(v: number | null | undefined): string {
  if (v == null) return '—';
  if (v >= 1e9) return `${(v / 1e9).toLocaleString(undefined, { maximumFractionDigits: 2 })}B`;
  if (v >= 1e6) return `${(v / 1e6).toLocaleString(undefined, { maximumFractionDigits: 2 })}M`;
  if (v >= 1e4) return `${(v / 1e3).toLocaleString(undefined, { maximumFractionDigits: 1 })}K`;
  return v.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/** Notes that mention a name: explicit links, a matching tag, or the name as a whole word in the text. */
export function notesMentioning(entries: Entry[], name: string, id?: number): Entry[] {
  const n = name.toLowerCase();
  const re = n.length >= 4 ? new RegExp(`(^|[^a-z0-9])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i') : null;
  return entries.filter(
    (e) =>
      (id !== undefined && e.relatedItems.includes(id)) ||
      e.tags.includes(n) ||
      (re && (re.test(e.title) || re.test(e.summary) || re.test(e.body))),
  );
}

/** Items linked to an entry: its relatedItems plus any tag that is exactly an item name. */
export function itemsForEntry(game: Game | undefined, entry: Entry): GameItem[] {
  if (!game) return [];
  const ids = new Set(entry.relatedItems);
  for (const t of entry.tags) {
    const it = game.byName.get(t);
    if (it) ids.add(it.id);
  }
  return [...ids].map((id) => game.item(id)).filter((x): x is GameItem => !!x);
}
