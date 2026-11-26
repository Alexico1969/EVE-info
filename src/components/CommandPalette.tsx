import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { CornerDownLeft, FileText, Globe2, Search } from 'lucide-react';
import { displaySec, secColor, useGame } from '../lib/game';
import { ItemIcon } from './GameRows';
import { byUpdatedDesc } from '../lib/data';
import { useSearchIndex } from '../lib/search';
import { useData } from '../lib/store';
import { CategoryIcon } from './CategoryIcon';
import { Highlight } from './Highlight';

interface Item {
  key: string;
  to: string;
  icon: ReactNode;
  title: string;
  sub?: string;
  color?: string;
  terms?: string[];
  kind: string;
}

/** Ctrl+K quick search: jump to any entry or category from anywhere. */
export function CommandPalette({ onClose }: { onClose(): void }) {
  const { entries, categories, getCategory } = useData();
  const index = useSearchIndex();
  const { game } = useGame();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const items = useMemo<Item[]>(() => {
    const query = q.trim();
    const entryItem = (e: (typeof entries)[number], terms?: string[]): Item => {
      const cat = getCategory(e.category);
      return {
        key: `e:${e.id}`,
        to: `/entry/${e.id}`,
        icon: <FileText size={16} />,
        title: e.title,
        sub: e.summary || cat?.name,
        color: cat?.color,
        terms,
        kind: cat?.name ?? 'Entry',
      };
    };

    if (!query) {
      // No query yet: pinned first, then recently updated.
      const pinned = entries.filter((e) => e.pinned).sort(byUpdatedDesc);
      const recent = entries.filter((e) => !e.pinned).sort(byUpdatedDesc);
      return [...pinned, ...recent].slice(0, 7).map((e) => entryItem(e));
    }

    const ql = query.toLowerCase();
    const cats: Item[] = categories
      .filter((c) => c.name.toLowerCase().split(/[\s&]+/).some((w) => w.startsWith(ql)) || c.name.toLowerCase().includes(ql))
      .slice(0, 3)
      .map((c) => ({
        key: `c:${c.id}`,
        to: `/category/${c.id}`,
        icon: <CategoryIcon name={c.icon} size={16} />,
        title: c.name,
        sub: c.description,
        color: c.color,
        terms: [query],
        kind: 'Category',
      }));
    const hits = index.search(query).slice(0, 6).map((h) => entryItem(h.entry, h.terms));
    const words = query.toLowerCase().split(/\s+/);
    const gameItems: Item[] = (game?.searchItems(query, 4) ?? []).map((it) => ({
      key: `i:${it.id}`,
      to: `/item/${it.id}`,
      icon: <ItemIcon item={it} size={24} />,
      title: it.name,
      sub: it.group,
      terms: words,
      kind: 'Game item',
    }));
    const systems: Item[] = (game?.searchSystems(query, 3) ?? []).map((s) => ({
      key: `s:${s.id}`,
      to: `/system/${s.id}`,
      icon: <Globe2 size={16} />,
      title: s.name,
      sub: `${displaySec(s.security).toFixed(1)} · ${s.region}`,
      color: secColor(s.security),
      terms: words,
      kind: 'System',
    }));
    const all: Item = {
      key: 'all',
      to: `/search?q=${encodeURIComponent(query)}`,
      icon: <Search size={16} />,
      title: `Search everything for “${query}”`,
      kind: 'All results',
    };
    return [...cats, ...hits, ...gameItems, ...systems, all];
  }, [q, entries, categories, index, getCategory, game]);

  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const go = (item?: Item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  return createPortal(
    <div className="modal-backdrop palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Quick search">
        <div className="palette-input">
          <Search size={18} aria-hidden="true" />
          <input
            autoFocus
            value={q}
            placeholder="Jump to a note, category, item or system…"
            aria-label="Quick search"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(items.length - 1, a + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                // Shift+Enter always opens the full results page.
                go(e.shiftKey && q.trim() ? items[items.length - 1] : items[active]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="palette-list" ref={listRef}>
          {!q.trim() && <div className="palette-group">Pinned & recent</div>}
          {items.length === 1 && q.trim() && <div className="palette-none">No direct matches.</div>}
          {items.map((it, i) => (
            <button
              key={it.key}
              data-idx={i}
              type="button"
              className={`palette-item ${i === active ? 'active' : ''}`}
              style={it.color ? ({ '--c': it.color } as CSSProperties) : undefined}
              onMouseMove={() => setActive(i)}
              onClick={() => go(it)}
            >
              <span className="palette-icon">{it.icon}</span>
              <span className="palette-text">
                <span className="palette-title">
                  <Highlight text={it.title} terms={it.terms} />
                </span>
                {it.sub && (
                  <span className="palette-sub">
                    <Highlight text={it.sub} terms={it.terms} />
                  </span>
                )}
              </span>
              <span className="palette-kind">{it.kind}</span>
              {i === active && <CornerDownLeft size={14} className="palette-enter" aria-hidden="true" />}
            </button>
          ))}
        </div>

        <div className="palette-foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> move
          </span>
          <span>
            <kbd>Enter</kbd> open
          </span>
          <span>
            <kbd>Shift Enter</kbd> all results
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
