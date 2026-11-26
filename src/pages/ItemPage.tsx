import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { dataApi } from '../lib/dataApi';
import { itemImage, notesMentioning, useGame } from '../lib/game';
import { useData } from '../lib/store';
import type { ItemDetail } from '../lib/types';
import { useRecordView } from '../lib/recent';
import { BackButton } from '../components/BackButton';
import { PriceBox } from '../components/PriceBox';
import { EntryCard } from '../components/EntryCard';

const num = (v?: number, unit = '') => (v == null ? null : `${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}${unit}`);

export function ItemPage() {
  const { id = '' } = useParams();
  const typeId = Number(id);
  const { entries } = useData();
  const { game } = useGame();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [imgFailed, setImgFailed] = useState(false);
  useRecordView('item', item ? String(item.id) : undefined, item?.name);

  useEffect(() => {
    let alive = true;
    setItem(null);
    setError(null);
    setImgFailed(false);
    dataApi
      .itemDetail(typeId)
      .then((d) => {
        if (!alive) return;
        setItem(d);
        // Open the most useful attribute groups by default.
        setOpen(new Set(d.attributes.slice(0, 3).map((a) => a.category)));
      })
      .catch((e) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
  }, [typeId]);

  if (error) {
    return (
      <>
        <BackButton />
        <div className="error-box">{error === 'Unknown item' ? 'No item with that id.' : error}</div>
      </>
    );
  }
  if (!item) return <div className="empty">Loading item…</div>;

  const notes = notesMentioning(entries, item.name, item.id);
  const isShip = item.categoryId === 6;
  const facts = [
    ['Volume', num(item.volume, ' m³')],
    ['Packaged volume', num(item.packagedVolume, ' m³')],
    ['Mass', num(item.mass, ' kg')],
    ['Capacity', num(item.capacity, ' m³')],
  ].filter(([, v]) => v) as [string, string][];
  const sameGroup = game?.items.filter((i) => i.groupId === item.groupId && i.id !== item.id).slice(0, 12) ?? [];

  return (
    <article className="item-page">
      <BackButton />
      <div className="crumbs">
        <Link to="/">Home</Link> / <span>{item.category}</span> / <span>{item.group}</span>
      </div>

      <div className="item-head">
        {!imgFailed && (
          <img
            className={`item-hero ${isShip ? 'ship' : ''}`}
            src={itemImage(item, isShip ? 256 : 64)}
            alt=""
            onError={() => setImgFailed(true)}
          />
        )}
        <div className="item-head-text">
          <h1>{item.name}</h1>
          <div className="chip-row" style={{ marginTop: 8 }}>
            <span className="chip">{item.category}</span>
            <span className="chip badge-stub">{item.group}</span>
            {item.metaGroup && <span className="chip badge-verify">{item.metaGroup}</span>}
          </div>
          <div className="item-links">
            <a href={`https://everef.net/types/${item.id}`} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> EVE Ref
            </a>
            {isShip && (
              <a href={`https://zkillboard.com/ship/${item.id}/`} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> zKillboard
              </a>
            )}
            <a href={`https://wiki.eveuniversity.org/index.php?search=${encodeURIComponent(item.name)}`} target="_blank" rel="noreferrer">
              <ExternalLink size={14} /> EVE University wiki
            </a>
          </div>
        </div>
      </div>

      <div className="item-grid">
        <div className="item-main">
          {item.description && <p className="item-desc">{item.description}</p>}

          {notes.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h2>My notes on this</h2>
              </div>
              <div className="entry-list">
                {notes.map((e) => (
                  <EntryCard key={e.id} entry={e} terms={[item.name.toLowerCase()]} />
                ))}
              </div>
            </section>
          )}

          {item.attributes.length > 0 && (
            <section className="section">
              <div className="section-head">
                <h2>Attributes</h2>
                <span className="meta">From the game files · base values, before skills</span>
              </div>
              <div className="attr-groups">
                {item.attributes.map((g) => {
                  const isOpen = open.has(g.category);
                  return (
                    <div key={g.category} className="attr-group">
                      <button
                        type="button"
                        className="attr-toggle"
                        onClick={() => {
                          const next = new Set(open);
                          if (isOpen) next.delete(g.category);
                          else next.add(g.category);
                          setOpen(next);
                        }}
                      >
                        {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        {g.category}
                        <span className="faint">{g.list.length}</span>
                      </button>
                      {isOpen && (
                        <table className="attr-table">
                          <tbody>
                            {g.list.map((a, i) => (
                              <tr key={i}>
                                <td>{a.name}</td>
                                <td>{a.value}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="item-side">
          {item.marketable && <PriceBox id={item.id} />}

          {facts.length > 0 && (
            <section className="panel">
              <h3 className="panel-title">Basics</h3>
              <table className="attr-table">
                <tbody>
                  {facts.map(([k, v]) => (
                    <tr key={k}>
                      <td>{k}</td>
                      <td>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {item.skills.length > 0 && (
            <section className="panel">
              <h3 className="panel-title">Required skills</h3>
              <ul className="skill-list">
                {item.skills.map((s) => (
                  <li key={s.id}>
                    <Link to={`/item/${s.id}`}>{s.name}</Link> <span className="skill-level">{s.level}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {sameGroup.length > 0 && (
            <section className="panel">
              <h3 className="panel-title">Also in {item.group}</h3>
              <ul className="skill-list">
                {sameGroup.map((i) => (
                  <li key={i.id}>
                    <Link to={`/item/${i.id}`}>{i.name}</Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </article>
  );
}
