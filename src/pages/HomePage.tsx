import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Box, FileText, Globe2, History, Pin } from 'lucide-react';
import { useRecent } from '../lib/recent';
import { SearchBox } from '../components/SearchBox';
import { CategoryIcon } from '../components/CategoryIcon';
import { EntryCard } from '../components/EntryCard';
import { byUpdatedDesc } from '../lib/data';
import { useData } from '../lib/store';

export function HomePage() {
  const { entries, categories, counts } = useData();
  const recent = useRecent();
  const recentlyUpdated = entries.slice().sort(byUpdatedDesc).slice(0, 6);
  const pinned = entries.filter((e) => e.pinned).sort(byUpdatedDesc);
  const stubs = entries.filter((e) => e.status === 'stub').length;
  const toVerify = entries.filter((e) => e.status === 'to-verify').length;

  return (
    <>
      <section className="hero">
        <h1>
          EVE <span>Info</span>
        </h1>
        <p>Your notes, fits and game knowledge in one place.</p>
        <SearchBox size="lg" autoFocus />
        <div className="hero-hint">
          <kbd>/</kbd> jumps to the search box · <kbd>Ctrl K</kbd> opens quick search from any page
        </div>
      </section>

      {recent.length > 0 && (
        <section className="recent-row" aria-label="Recently viewed">
          <span className="recent-label">
            <History size={15} aria-hidden="true" /> Recently viewed
          </span>
          {recent.slice(0, 10).map((r) => (
            <Link key={`${r.kind}:${r.id}`} to={`/${r.kind}/${r.id}`} className="recent-pill">
              {r.kind === 'entry' ? <FileText size={13} /> : r.kind === 'item' ? <Box size={13} /> : <Globe2 size={13} />}
              {r.title}
            </Link>
          ))}
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2>Categories</h2>
          <span className="meta">{entries.length} entries</span>
        </div>
        <div className="tile-grid">
          {categories.map((c) => (
            <Link key={c.id} to={`/category/${c.id}`} className="tile" style={{ '--c': c.color } as CSSProperties}>
              <div className="tile-icon">
                <CategoryIcon name={c.icon} />
              </div>
              <div className="tile-body">
                <div className="tile-name">
                  {c.name}
                  <span className="tile-count">{counts.get(c.id) ?? 0}</span>
                </div>
                <div className="tile-desc">{c.description}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {(stubs > 0 || toVerify > 0) && (
        <section className="section">
          <div className="stub-banner">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>
              {toVerify > 0 && (
                <>
                  <Link to="/search?status=to-verify">{toVerify} to verify</Link>
                  {stubs > 0 && ' · '}
                </>
              )}
              {stubs > 0 && <Link to="/search?status=stub">{stubs} stubs</Link>}
              <span className="banner-note"> · starter write-ups need a check before you rely on them</span>
            </span>
          </div>
        </section>
      )}

      <div className="two-col section">
        <section>
          <div className="section-head">
            <h2>Pinned</h2>
          </div>
          {pinned.length ? (
            <div className="entry-list">
              {pinned.map((e) => (
                <EntryCard key={e.id} entry={e} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <Pin size={16} aria-hidden="true" style={{ verticalAlign: '-3px', marginRight: 6 }} />
              Pin entries from their page to keep them here.
            </div>
          )}
        </section>
        <section>
          <div className="section-head">
            <h2>Recently updated</h2>
          </div>
          <div className="entry-list">
            {recentlyUpdated.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
