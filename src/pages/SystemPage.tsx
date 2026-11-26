import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, ExternalLink, Plus } from 'lucide-react';
import { dotlanSystemUrl, isWormholeSystem, notesMentioning, secClass, useGame } from '../lib/game';
import { useData } from '../lib/store';
import { SecBadge } from '../components/GameRows';
import { EntryCard } from '../components/EntryCard';
import { useRecordView } from '../lib/recent';
import { BackButton } from '../components/BackButton';

export function SystemPage() {
  const { id = '' } = useParams();
  const { game, status } = useGame();
  const { entries, quickLinks, saveQuickLinks } = useData();
  const [added, setAdded] = useState(false);
  const sys = game?.system(Number(id));
  useRecordView('system', sys ? String(sys.id) : undefined, sys?.name);

  if (status === 'missing') return <div className="error-box">No game data yet. Run: npm run import-sde</div>;
  if (!game) return <div className="empty">Loading…</div>;
  if (!sys) return <div className="empty">No system with that id.</div>;

  const wh = isWormholeSystem(sys.name);
  const dotlanUrl = dotlanSystemUrl(sys.name);
  const tiles = quickLinks.dotlan ?? [];
  const alreadyTile = tiles.some((l) => l?.url === dotlanUrl);
  const notes = notesMentioning(entries, sys.name);

  const addTile = async () => {
    const next = tiles.slice();
    const free = next.findIndex((l) => l === null);
    const link = { url: dotlanUrl, title: sys.name, abbr: sys.name.slice(0, 3).toUpperCase(), label: sys.name };
    if (free >= 0) next[free] = link;
    else next.push(link);
    await saveQuickLinks('dotlan', next);
    setAdded(true);
  };

  return (
    <article>
      <BackButton />
      <div className="crumbs">
        <Link to="/">Home</Link> / <span>{sys.region}</span> / <span>{sys.constellation}</span>
      </div>
      <div className="item-head">
        <div className="item-head-text">
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {sys.name} <SecBadge security={sys.security} />
          </h1>
          <p className="faint" style={{ margin: '6px 0 0' }}>
            {wh ? 'Wormhole space' : secClass(sys.security)} · {sys.region} region · {sys.constellation} constellation · true security{' '}
            {sys.security.toFixed(3)}
          </p>
          <div className="item-links">
            <a href={dotlanUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> Dotlan
            </a>
            <a href={`https://zkillboard.com/system/${sys.id}/`} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> zKillboard
            </a>
            {wh && (
              <a href={`https://anoik.is/systems/${encodeURIComponent(sys.name)}`} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> Anoik.is
              </a>
            )}
          </div>
          <div style={{ marginTop: 14 }}>
            {alreadyTile || added ? (
              <span className="chip badge-ok">
                <Check size={13} /> In your Dotlan tiles
              </span>
            ) : (
              <button type="button" className="btn" onClick={addTile}>
                <Plus size={16} /> Add to Dotlan tiles
              </button>
            )}
          </div>
        </div>
      </div>

      {notes.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>My notes mentioning {sys.name}</h2>
          </div>
          <div className="entry-list">
            {notes.map((e) => (
              <EntryCard key={e.id} entry={e} terms={[sys.name.toLowerCase()]} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
