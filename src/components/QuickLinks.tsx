import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil } from 'lucide-react';
import { useData } from '../lib/store';
import type { QuickLink } from '../lib/types';
import { QuickLinkDialog, type LinkKind } from './QuickLinkDialog';
import { TileFace } from './TileFace';

const MIN_TILE = 56; // px; tiles stretch slightly so the row fills its space exactly
const GAP = 8;

interface Props {
  /** Storage group, e.g. "top" or "dotlan". */
  group: string;
  /** "row": one row that fills the width. "grid": fixed columns that grow downwards. */
  layout?: 'row' | 'grid';
  columns?: number;
  minTiles?: number;
  kind?: LinkKind;
}

/** Square link tiles. Empty tiles ask for a URL; set tiles open it in a new window. */
export function QuickLinks({ group, layout = 'row', columns = 3, minTiles = 12, kind = 'site' }: Props) {
  const { quickLinks, saveQuickLinks } = useData();
  const slots = quickLinks[group] ?? [];
  const ref = useRef<HTMLDivElement>(null);
  const [rowCount, setRowCount] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || layout !== 'row') return;
    const measure = () => setRowCount(Math.max(1, Math.floor((el.clientWidth + GAP) / (MIN_TILE + GAP))));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [layout]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 4000);
    return () => clearTimeout(t);
  }, [error]);

  // Grid: at least `minTiles`, always one free tile, rounded up to full rows.
  const lastUsed = slots.reduce((n, l, i) => (l ? i + 1 : n), 0);
  const count = layout === 'row' ? rowCount : Math.ceil(Math.max(minTiles, lastUsed + 1) / columns) * columns;
  const cols = layout === 'row' ? rowCount || 1 : columns;

  const setSlot = async (i: number, link: QuickLink | null) => {
    const next = slots.slice();
    while (next.length <= i) next.push(null);
    next[i] = link;
    while (next.length && next[next.length - 1] === null) next.pop(); // trim trailing empties
    try {
      await saveQuickLinks(group, next);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div className="quick-links-wrap">
      <div ref={ref} className="quick-links" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: GAP }}>
        {Array.from({ length: count }, (_, i) => {
          const link = slots[i] ?? null;
          if (!link) {
            return (
              <button key={i} type="button" className="ql-tile ql-empty" onClick={() => setEditing(i)} title="Add a link">
                empty
              </button>
            );
          }
          return (
            <div key={i} className="ql-cell">
              <button
                type="button"
                className="ql-tile"
                title={`${link.label ?? link.title}\n${link.url}`}
                onClick={() => window.open(link.url, '_blank', 'noopener,noreferrer')}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setEditing(i);
                }}
              >
                <TileFace link={link} />
              </button>
              <button type="button" className="ql-edit" aria-label={`Edit ${link.label ?? link.title}`} onClick={() => setEditing(i)}>
                <Pencil size={11} />
              </button>
            </div>
          );
        })}
      </div>
      {error && <div className="ql-error">{error}</div>}
      {editing !== null &&
        createPortal(
        <QuickLinkDialog
          kind={kind}
          initial={slots[editing] ?? undefined}
          onClose={() => setEditing(null)}
          onSave={async (link) => {
            await setSlot(editing, link);
            setEditing(null);
          }}
          onRemove={async () => {
            await setSlot(editing, null);
            setEditing(null);
          }}
        />,
          document.body, // outside sticky panels, so the backdrop covers the whole page
        )}
    </div>
  );
}
