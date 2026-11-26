import { useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, FileText, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { Markdown } from '../components/Markdown';
import { formatDate } from '../lib/data';
import { useData } from '../lib/store';
import { NotFoundPage } from './NotFoundPage';
import { ItemRow } from '../components/GameRows';
import { itemsForEntry, useGame, usePrices } from '../lib/game';
import type { Entry } from '../lib/types';
import { useRecordView } from '../lib/recent';
import { BackButton } from '../components/BackButton';

/** Items linked from this note (explicitly, or via a tag that is an item name), with Jita prices. */
function RelatedItems({ entry }: { entry: Entry }) {
  const { game } = useGame();
  const items = itemsForEntry(game, entry);
  const { prices } = usePrices(items.filter((i) => i.marketable).map((i) => i.id));
  if (!items.length) return null;
  return (
    <section className="section" style={{ maxWidth: '75ch' }}>
      <div className="section-head">
        <h3>Game items</h3>
        <span className="meta">Jita sell price</span>
      </div>
      <div className="game-list">
        {items.map((it) => (
          <ItemRow key={it.id} item={it} price={prices[it.id]} />
        ))}
      </div>
    </section>
  );
}

export function EntryPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { getEntry, getCategory, saveEntry, deleteEntry } = useData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entry = getEntry(id);
  useRecordView('entry', entry?.id, entry?.title);
  if (!entry) return <NotFoundPage />;
  const cat = getCategory(entry.category);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article>
      <BackButton fallback={cat ? `/category/${cat.id}` : '/'} />
      <div className="crumbs">
        <Link to="/">Home</Link> /{' '}
        {cat ? <Link to={`/category/${cat.id}`}>{cat.name}</Link> : <span>Uncategorized</span>}
      </div>

      <div className="entry-head">
        <div className="chip-row">
          {cat && (
            <Link to={`/category/${cat.id}`} className="chip" style={{ '--c': cat.color } as CSSProperties}>
              {cat.name}
            </Link>
          )}
          <StatusBadge status={entry.status} />
          {entry.tags.map((t) => (
            <Link key={t} to={`/search?q=${encodeURIComponent(t)}`} className="chip badge-stub">
              #{t}
            </Link>
          ))}
        </div>
        <div className="entry-actions">
          <button className="btn" disabled={busy} onClick={() => run(() => saveEntry({ ...entry, pinned: !entry.pinned }))}>
            {entry.pinned ? <PinOff size={16} /> : <Pin size={16} />}
            {entry.pinned ? 'Unpin' : 'Pin'}
          </button>
          <Link to={`/entry/${entry.id}/edit`} className="btn btn-primary">
            <Pencil size={16} /> Edit
          </Link>
          <button
            className="btn btn-danger"
            disabled={busy}
            onClick={() => {
              if (!window.confirm(`Delete “${entry.title}”? A backup copy is kept in data/backups.`)) return;
              run(async () => {
                await deleteEntry(entry.id);
                navigate(cat ? `/category/${cat.id}` : '/');
              });
            }}
            aria-label="Delete entry"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      <h1 className="entry-title">{entry.title}</h1>
      {entry.summary && <p className="entry-summary">{entry.summary}</p>}

      {entry.status === 'to-verify' && (
        <div className="stub-banner" style={{ marginBottom: 16, maxWidth: '75ch' }}>
          Not checked yet. Starter write-ups come from general EVE knowledge, so confirm the details in game or on the wiki, then set the status to Verified.
        </div>
      )}

      <div className="entry-body">
        {entry.body ? (
          <Markdown text={entry.body} />
        ) : (
          <div className="empty">
            No details written yet. <Link to={`/entry/${entry.id}/edit`}>Add some</Link>
          </div>
        )}
      </div>

      <RelatedItems entry={entry} />

      {entry.links.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h3>Sources</h3>
          </div>
          <ul className="link-list">
            {entry.links.map((l, i) =>
              /^https?:/.test(l.url) ? (
                <li key={i}>
                  <ExternalLink size={15} aria-hidden="true" />
                  <a href={l.url} target="_blank" rel="noreferrer">
                    {l.label || l.url}
                  </a>
                </li>
              ) : (
                <li key={i}>
                  <FileText size={15} aria-hidden="true" />
                  <span>{l.label}:</span> <code>{l.url}</code>
                </li>
              ),
            )}
          </ul>
        </section>
      )}

      <p className="entry-dates">
        Updated {formatDate(entry.updated)}
        {entry.created && entry.created !== entry.updated && <> · Created {formatDate(entry.created)}</>}
      </p>
    </article>
  );
}
