import { useMemo, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Globe2, Layers } from 'lucide-react';
import { ItemRow, SystemRow } from '../components/GameRows';
import { useGame, usePrices } from '../lib/game';
import { SearchBox } from '../components/SearchBox';
import { CategoryIcon } from '../components/CategoryIcon';
import { SideSlot } from '../components/SideNav';
import { EntryCard } from '../components/EntryCard';
import { byUpdatedDesc } from '../lib/data';
import { useSearchIndex } from '../lib/search';
import { useData } from '../lib/store';
import type { Entry } from '../lib/types';

const statusLabels: Record<string, string> = { stub: 'stubs', 'to-verify': 'to verify', ok: 'verified' };
const ITEMS = '__items';
const SYSTEMS = '__systems';
const ITEM_LIMIT = 20;

export function SearchPage() {
  const { entries, categories } = useData();
  const index = useSearchIndex();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const status = params.get('status'); // e.g. ?status=stub from the home banner
  const [catFilter, setCatFilter] = useState<string | null>(null);

  // With a query: best matches first. Without one: all notes, newest first.
  const results = useMemo<{ entry: Entry; terms?: string[] }[]>(() => {
    let list = q.trim() ? index.search(q) : entries.slice().sort(byUpdatedDesc).map((entry) => ({ entry }));
    if (status) list = list.filter((h) => h.entry.status === status);
    return list;
  }, [q, status, entries, index]);

  // Game items and systems (only for a typed query, not the status review list).
  const { game, status: gameStatus } = useGame();
  const itemHits = useMemo(() => (game && q.trim() && !status ? game.searchItems(q, ITEM_LIMIT) : []), [game, q, status]);
  const systemHits = useMemo(() => (game && q.trim() && !status ? game.searchSystems(q, 8) : []), [game, q, status]);
  const queryTerms = useMemo(() => q.toLowerCase().split(/\s+/).filter(Boolean), [q]);
  const { prices } = usePrices(itemHits.filter((i) => i.marketable).slice(0, 12).map((i) => i.id));

  const isGameFilter = catFilter === ITEMS || catFilter === SYSTEMS;
  const showNotes = !isGameFilter;
  const showItems = !catFilter || catFilter === ITEMS;
  const showSystems = !catFilter || catFilter === SYSTEMS;
  const shown = catFilter && !isGameFilter ? results.filter((h) => h.entry.category === catFilter) : results;
  const catsInResults = categories.filter((c) => results.some((h) => h.entry.category === c.id));
  const hasResults = results.length > 0 || itemHits.length > 0 || systemHits.length > 0;

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        <SearchBox
          size="lg"
          initial={q}
          autoFocus
          onChange={(v) => {
            const next = new URLSearchParams(params);
            if (v) next.set('q', v);
            else next.delete('q');
            setParams(next, { replace: true });
          }}
        />
      </div>

      {status && (
        <div className="toolbar">
          <span className="chip badge-verify">Showing: {statusLabels[status] ?? status}</span>
          <button
            className="chip off"
            onClick={() => {
              const next = new URLSearchParams(params);
              next.delete('status');
              setParams(next, { replace: true });
            }}
          >
            Clear
          </button>
        </div>
      )}

      {!hasResults ? (
        <div className="empty">
          {gameStatus === 'loading' && q.trim() ? 'Searching…' : `Nothing found${q ? ` for “${q}”` : ''}.`}
        </div>
      ) : (
        <>
          <SideSlot active>
          <nav className="filter-side" aria-label="Filter results">
            <button className={`side-item ${catFilter ? '' : 'active'}`} onClick={() => setCatFilter(null)}>
              <span className="side-icon">
                <Layers size={18} aria-hidden="true" />
              </span>
              <span className="side-name">All</span>
              <span className="side-count">{results.length + itemHits.length + systemHits.length}</span>
            </button>
            {itemHits.length > 0 && (
              <button className={`side-item ${catFilter === ITEMS ? 'active' : ''}`} onClick={() => setCatFilter(catFilter === ITEMS ? null : ITEMS)}>
                <span className="side-icon">
                  <Box size={18} aria-hidden="true" />
                </span>
                <span className="side-name">Game items</span>
                <span className="side-count">{itemHits.length}</span>
              </button>
            )}
            {systemHits.length > 0 && (
              <button
                className={`side-item ${catFilter === SYSTEMS ? 'active' : ''}`}
                onClick={() => setCatFilter(catFilter === SYSTEMS ? null : SYSTEMS)}
              >
                <span className="side-icon">
                  <Globe2 size={18} aria-hidden="true" />
                </span>
                <span className="side-name">Systems</span>
                <span className="side-count">{systemHits.length}</span>
              </button>
            )}
            {catsInResults.length > 0 && <div className="side-divider">Notes</div>}
            {catsInResults.map((c) => (
              <button
                key={c.id}
                className={`side-item ${catFilter === c.id ? 'active' : ''}`}
                style={{ '--c': c.color } as CSSProperties}
                onClick={() => setCatFilter(catFilter === c.id ? null : c.id)}
              >
                <span className="side-icon">
                  <CategoryIcon name={c.icon} size={18} />
                </span>
                <span className="side-name">{c.name}</span>
                <span className="side-count">{results.filter((h) => h.entry.category === c.id).length}</span>
              </button>
            ))}
          </nav>
          </SideSlot>
          <div>
            {showNotes && shown.length > 0 && (
              <section>
                <div className="results-meta">
                  {shown.length} {shown.length === 1 ? 'note' : 'notes'}
                </div>
                <div className="entry-list">
                  {shown.map((h) => (
                    <EntryCard key={h.entry.id} entry={h.entry} terms={h.terms} />
                  ))}
                </div>
              </section>
            )}
            {showItems && itemHits.length > 0 && (
              <section className="game-section">
                <div className="results-meta">Game items{itemHits.length >= ITEM_LIMIT ? ` · top ${ITEM_LIMIT}` : ''}</div>
                <div className="game-list">
                  {itemHits.map((it) => (
                    <ItemRow key={it.id} item={it} terms={queryTerms} price={prices[it.id]} />
                  ))}
                </div>
              </section>
            )}
            {showSystems && systemHits.length > 0 && (
              <section className="game-section">
                <div className="results-meta">Solar systems</div>
                <div className="game-list">
                  {systemHits.map((s) => (
                    <SystemRow key={s.id} system={s} terms={queryTerms} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}
