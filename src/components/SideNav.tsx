import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useLocation } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useData } from '../lib/store';
import { CategoryIcon } from './CategoryIcon';

// The left column is shared by every page. By default it shows the category menu;
// a page can take it over (the search page puts its result filters there).

interface SlotState {
  el: HTMLElement | null;
  claim(): () => void;
}
const SlotContext = createContext<SlotState>({ el: null, claim: () => () => {} });

export function SideSlotProvider({ el, onClaims, children }: { el: HTMLElement | null; onClaims(n: number): void; children: ReactNode }) {
  const [claims, setClaims] = useState(0);
  useEffect(() => onClaims(claims), [claims, onClaims]);
  return (
    <SlotContext.Provider
      value={{
        el,
        claim: () => {
          setClaims((n) => n + 1);
          return () => setClaims((n) => n - 1);
        },
      }}
    >
      {children}
    </SlotContext.Provider>
  );
}

/** Render `content` in the left column instead of the category menu (while `active`). */
export function SideSlot({ active, children }: { active: boolean; children: ReactNode }) {
  const { el, claim } = useContext(SlotContext);
  useEffect(() => (active ? claim() : undefined), [active]); // eslint-disable-line react-hooks/exhaustive-deps
  return active && el ? createPortal(children, el) : null;
}

/** Default left menu: all notes plus every category, with the current one highlighted. */
export function CategoryNav() {
  const { categories, counts, entries, getEntry } = useData();
  const { pathname } = useLocation();
  // On an entry page (or its editor) highlight that entry's category.
  const entryId = pathname.match(/^\/entry\/([^/]+)/)?.[1];
  const current = entryId ? getEntry(decodeURIComponent(entryId))?.category : pathname.match(/^\/category\/([^/]+)/)?.[1];

  return (
    <nav className="filter-side" aria-label="Categories">
      <NavLink to="/search" className={({ isActive }) => `side-item ${isActive ? 'active' : ''}`}>
        <span className="side-icon">
          <Layers size={18} aria-hidden="true" />
        </span>
        <span className="side-name">All notes</span>
        <span className="side-count">{entries.length}</span>
      </NavLink>
      <div className="side-divider">Categories</div>
      {categories.map((c) => (
        <NavLink
          key={c.id}
          to={`/category/${c.id}`}
          className={`side-item ${current === c.id ? 'active' : ''}`}
          style={{ '--c': c.color } as CSSProperties}
        >
          <span className="side-icon">
            <CategoryIcon name={c.icon} size={18} />
          </span>
          <span className="side-name">{c.name}</span>
          <span className="side-count">{counts.get(c.id) ?? 0}</span>
        </NavLink>
      ))}
    </nav>
  );
}
