import { useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { EntryCard } from '../components/EntryCard';
import { byTitle, byUpdatedDesc } from '../lib/data';
import { useData } from '../lib/store';
import { NotFoundPage } from './NotFoundPage';
import { BackButton } from '../components/BackButton';

type Sort = 'updated' | 'title';

export function CategoryPage() {
  const { id = '' } = useParams();
  const { entries, getCategory } = useData();
  const [sort, setSort] = useState<Sort>('updated');
  const [tag, setTag] = useState<string | null>(null);
  const cat = getCategory(id);

  const inCat = useMemo(() => entries.filter((e) => e.category === id), [entries, id]);
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of inCat) for (const t of e.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
  }, [inCat]);

  if (!cat) return <NotFoundPage />;
  const list = (tag ? inCat.filter((e) => e.tags.includes(tag)) : inCat.slice()).sort(sort === 'title' ? byTitle : byUpdatedDesc);

  return (
    <>
      <BackButton />
      <div className="crumbs">
        <Link to="/">Home</Link> / <span>{cat.name}</span>
      </div>
      <div className="page-head" style={{ '--c': cat.color } as CSSProperties}>
        <div className="tile-icon">
          <CategoryIcon name={cat.icon} size={24} />
        </div>
        <div>
          <h1>{cat.name}</h1>
          <p>
            {cat.description} · {inCat.length} {inCat.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>
        <Link to={`/new?category=${cat.id}`} className="btn btn-primary push-right">
          <Plus size={16} aria-hidden="true" /> New entry
        </Link>
      </div>

      {inCat.length > 0 && (
        <div className="toolbar">
          {tags.length > 0 && (
            <div className="chip-row">
              {tags.slice(0, 16).map((t) => (
                <button key={t} className={`chip ${tag === t ? '' : 'off'}`} onClick={() => setTag(tag === t ? null : t)}>
                  #{t}
                </button>
              ))}
            </div>
          )}
          <label className="sort-select push-right">
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="updated">Recently updated</option>
              <option value="title">Title A–Z</option>
            </select>
          </label>
        </div>
      )}

      {list.length ? (
        <div className="entry-list">
          {list.map((e) => (
            <EntryCard key={e.id} entry={e} showCategory={false} />
          ))}
        </div>
      ) : (
        <div className="empty">
          No entries here yet. <Link to={`/new?category=${cat.id}`}>Add the first one</Link>
        </div>
      )}
    </>
  );
}
