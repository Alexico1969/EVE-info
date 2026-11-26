import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Plus, Settings } from 'lucide-react';
import { SearchBox } from './SearchBox';
import { CommandPalette } from './CommandPalette';
import { ShortcutsHelp } from './ShortcutsHelp';
import { QuickLinks } from './QuickLinks';
import { CategoryNav, SideSlotProvider } from './SideNav';
import { Starfield } from './Starfield';
import { useData } from '../lib/store';

export function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { loading, error } = useData();
  const onHome = pathname === '/';

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [slotEl, setSlotEl] = useState<HTMLDivElement | null>(null);
  const [slotClaims, setSlotClaims] = useState(0);

  // Global shortcuts (see ShortcutsHelp for the list).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
      const dialogOpen = !!document.querySelector('.modal-backdrop');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (typing || dialogOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      // Some keyboard layouts report "?" as Shift + "/".
      const key = e.key === '/' && e.shiftKey ? '?' : e.key;
      if (key === '/') {
        e.preventDefault();
        const input = document.querySelector<HTMLInputElement>('[data-search-input]');
        if (input) {
          input.focus();
          input.select();
        } else setPaletteOpen(true);
      } else if (key === '?') {
        e.preventDefault();
        setHelpOpen(true);
      } else if (key === 'h' || key === 'H') {
        navigate('/');
      } else if (key === 'n' || key === 'N') {
        navigate('/new');
      } else if (key === 'e' || key === 'E') {
        const m = window.location.hash.match(/^#\/entry\/([^/?]+)$/);
        if (m) navigate(`/entry/${m[1]}/edit`);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Starfield />
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand">
            <img src="./icon.svg" alt="" />
            <span>EVE INFO</span>
          </Link>
          {!onHome && !pathname.startsWith('/search') && (
            <div className="topbar-search">
              <SearchBox />
            </div>
          )}
          <nav className="topbar-nav">
            <NavLink to="/" end className="icon-btn">
              <Home size={17} aria-hidden="true" />
              <span>Home</span>
            </NavLink>
            <NavLink to="/new" className="icon-btn">
              <Plus size={17} aria-hidden="true" />
              <span>New</span>
            </NavLink>
            <NavLink to="/settings" className="icon-btn">
              <Settings size={17} aria-hidden="true" />
              <span>Settings</span>
            </NavLink>
          </nav>
        </div>
      </header>
      <main>
        {error ? (
          <div className="error-box">
            <strong>Couldn’t load your data.</strong> {error}
          </div>
        ) : loading ? (
          <div className="empty">Loading…</div>
        ) : (
          // Same frame on every page: menu on the left, tiles on top, Dotlan panel on the right.
          <SideSlotProvider el={slotEl} onClaims={setSlotClaims}>
            <div className="shell">
              <aside className="shell-side">
                <div ref={setSlotEl} className="side-slot" />
                {slotClaims === 0 && <CategoryNav />}
              </aside>
              <div className="shell-top">
                <QuickLinks group="top" />
              </div>
              <div className="shell-main">
                <Outlet />
              </div>
              <aside className="dotlan-panel" aria-label="Dotlan locations">
                <h3 className="panel-title">Dotlan locations</h3>
                <QuickLinks group="dotlan" kind="dotlan" layout="grid" columns={3} minTiles={12} />
              </aside>
            </div>
          </SideSlotProvider>
        )}
      </main>
      {paletteOpen && !loading && !error && <CommandPalette onClose={() => setPaletteOpen(false)} />}
      {helpOpen && <ShortcutsHelp onClose={() => setHelpOpen(false)} />}
    </>
  );
}
