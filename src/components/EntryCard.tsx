import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Pin } from 'lucide-react';
import type { Entry } from '../lib/types';
import { formatDate } from '../lib/data';
import { snippet } from '../lib/search';
import { useData } from '../lib/store';
import { StatusBadge } from './StatusBadge';
import { Highlight } from './Highlight';

interface Props {
  entry: Entry;
  showCategory?: boolean;
  /** Matched words from a search: highlighted, and used to show a snippet from the details. */
  terms?: string[];
}

export function EntryCard({ entry, showCategory = true, terms }: Props) {
  const { getCategory } = useData();
  const cat = getCategory(entry.category);
  const lowerSummary = entry.summary.toLowerCase();
  const summaryMatches = terms?.some((t) => lowerSummary.includes(t.toLowerCase()));
  const bodySnippet = terms?.length && !summaryMatches ? snippet(entry.body, terms) : null;

  return (
    <Link to={`/entry/${entry.id}`} className="entry-card">
      <div className="entry-card-top">
        {entry.pinned && <Pin size={14} className="pin-mark" aria-label="Pinned" />}
        <span className="entry-card-title">
          <Highlight text={entry.title} terms={terms} />
        </span>
        {showCategory && cat && (
          <span className="chip" style={{ '--c': cat.color } as CSSProperties}>
            {cat.name}
          </span>
        )}
        {entry.status !== 'ok' && <StatusBadge status={entry.status} />}
        <span className="entry-card-meta">{formatDate(entry.updated)}</span>
      </div>
      {entry.summary ? (
        <div className="entry-card-summary">
          <Highlight text={entry.summary} terms={terms} />
        </div>
      ) : (
        !bodySnippet && <div className="entry-card-summary none">No details yet</div>
      )}
      {bodySnippet && (
        <div className="entry-card-snippet">
          <Highlight text={bodySnippet} terms={terms} />
        </div>
      )}
      {entry.tags.length > 0 && (
        <div className="entry-card-tags">
          {entry.tags.slice(0, 6).map((t) => (
            <span key={t}>
              #<Highlight text={t} terms={terms} />
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
