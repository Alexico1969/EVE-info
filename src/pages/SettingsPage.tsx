import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp, Download, FolderOpen, Plus, RotateCcw, Save, Trash2, Upload, X } from 'lucide-react';
import { dataApi, type AppInfo } from '../lib/dataApi';
import { CategoryIcon, categoryIconNames } from '../components/CategoryIcon';
import { useData } from '../lib/store';
import { useGame } from '../lib/game';
import { clearRecent } from '../lib/recent';
import { slugify, today } from '../lib/data';
import type { Category } from '../lib/types';
import { SHORTCUTS } from '../components/ShortcutsHelp';

const PALETTE = ['#d4a24c', '#6fcfb4', '#4fc3f7', '#e57373', '#ef8354', '#9fa8ff', '#f06292', '#81c784', '#b0bec5', '#ba68c8', '#ffb74d', '#e6d36a', '#64b5f6', '#f48fb1'];

export function SettingsPage() {
  return (
    <div className="settings">
      <h1 style={{ marginBottom: 6 }}>Settings</h1>
      <p className="faint" style={{ marginTop: 0 }}>
        Everything here is saved to files in the app's data folder.
      </p>
      <CategoryManager />
      <DataSection />
      {dataApi.appInfo && <DataFolderSection />}
      <GameDataSection />
      <ShortcutsSection />
    </div>
  );
}

// ---------------- Categories ----------------

function CategoryManager() {
  const { categories, counts, saveCategories, deleteCategory } = useData();
  const [draft, setDraft] = useState<Category[] | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [moveTo, setMoveTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [iconFor, setIconFor] = useState<string | null>(null);

  const list = draft ?? categories;
  const dirty = draft !== null;
  const update = (id: string, patch: Partial<Category>) => setDraft(list.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const move = (i: number, d: -1 | 1) => {
    const next = list.slice();
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setDraft(next.map((c, k) => ({ ...c, order: k + 1 })));
  };
  const add = () => {
    const taken = new Set(list.map((c) => c.id));
    let id = 'new-category';
    for (let n = 2; taken.has(id); n++) id = `new-category-${n}`;
    setDraft([...list, { id, name: 'New category', icon: 'star', color: PALETTE[list.length % PALETTE.length], order: list.length + 1, description: '' }]);
  };

  const run = async (fn: () => Promise<void>) => {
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

  const save = () =>
    run(async () => {
      if (list.some((c) => !c.name.trim())) throw new Error('Every category needs a name.');
      // New categories get an id from their name the first time they're saved.
      const known = new Set(categories.map((c) => c.id));
      const used = new Set<string>();
      const fixed = list.map((c, k) => {
        let id = c.id;
        if (!known.has(c.id)) {
          const base = slugify(c.name);
          id = base;
          for (let n = 2; used.has(id) || known.has(id); n++) id = `${base}-${n}`;
        }
        used.add(id);
        return { ...c, id, name: c.name.trim(), description: c.description.trim(), order: k + 1 };
      });
      await saveCategories(fixed);
      setDraft(null);
    });

  return (
    <section className="section">
      <div className="section-head">
        <h2>Categories</h2>
        <div className="entry-actions">
          <button type="button" className="btn btn-ghost" onClick={add} disabled={busy}>
            <Plus size={16} /> Add category
          </button>
          {dirty && (
            <>
              <button type="button" className="btn" onClick={() => setDraft(null)} disabled={busy}>
                <X size={16} /> Discard
              </button>
              <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>
                <Save size={16} /> Save categories
              </button>
            </>
          )}
        </div>
      </div>
      {error && <div className="error-box">{error}</div>}

      <div className="cat-list">
        {list.map((c, i) => {
          const isNew = !categories.some((x) => x.id === c.id);
          return (
            <div key={c.id} className="cat-row" style={{ '--c': c.color } as CSSProperties}>
              <div className="cat-order">
                <button type="button" aria-label={`Move ${c.name} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={14} />
                </button>
                <button type="button" aria-label={`Move ${c.name} down`} disabled={i === list.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={14} />
                </button>
              </div>

              <div className="cat-icon-wrap">
                <button type="button" className="tile-icon cat-icon-btn" aria-label={`Change icon for ${c.name}`} onClick={() => setIconFor(iconFor === c.id ? null : c.id)}>
                  <CategoryIcon name={c.icon} size={20} />
                </button>
                {iconFor === c.id && (
                  <div className="icon-pop">
                    {categoryIconNames.map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`icon-choice ${n === c.icon ? 'active' : ''}`}
                        aria-label={n}
                        onClick={() => {
                          update(c.id, { icon: n });
                          setIconFor(null);
                        }}
                      >
                        <CategoryIcon name={n} size={18} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="cat-fields">
                <input aria-label="Category name" value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} />
                <input
                  aria-label="Category description"
                  value={c.description}
                  placeholder="Short description shown on the home page"
                  onChange={(e) => update(c.id, { description: e.target.value })}
                />
              </div>

              <div className="cat-colors">
                <input type="color" aria-label={`Colour for ${c.name}`} value={c.color} onChange={(e) => update(c.id, { color: e.target.value })} />
              </div>

              <span className="cat-count">{isNew ? 'new' : `${counts.get(c.id) ?? 0} entries`}</span>

              <button
                type="button"
                className="btn btn-danger"
                aria-label={`Delete ${c.name}`}
                disabled={busy || list.length <= 1}
                onClick={() => {
                  if (isNew) setDraft(list.filter((x) => x.id !== c.id));
                  else if (dirty) setError('Save or discard your other category changes first.');
                  else {
                    setDeleting(c);
                    setMoveTo(categories.find((x) => x.id !== c.id)?.id ?? '');
                  }
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>

      {deleting && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setDeleting(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Delete category">
            <div className="modal-head">
              <h2>Delete “{deleting.name}”?</h2>
            </div>
            {(counts.get(deleting.id) ?? 0) > 0 ? (
              <div className="field">
                <label htmlFor="move-to">Move its {counts.get(deleting.id)} entries to</label>
                <select id="move-to" value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
                  {categories
                    .filter((x) => x.id !== deleting.id)
                    .map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="faint">It has no entries.</p>
            )}
            <p className="faint" style={{ fontSize: '0.85rem' }}>
              A backup of the old files is kept in data/backups.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setDeleting(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger push-right"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await deleteCategory(deleting.id, moveTo);
                    setDeleting(null);
                  })
                }
              >
                <Trash2 size={16} /> Delete category
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------- Export / import ----------------

function DataSection() {
  const { entries, categories, quickLinks, importData } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ name: string; data: { entries?: unknown[]; categories?: unknown[] } } | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const exportAll = () => {
    const data = { app: 'eve-info', version: 1, exportedAt: new Date().toISOString(), entries, categories, quickLinks };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `eve-info-export-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg({ ok: true, text: `Exported ${entries.length} entries and ${categories.length} categories.` });
  };

  const pick = async (file: File) => {
    setMsg(null);
    try {
      const data = JSON.parse(await file.text());
      if (data?.app !== 'eve-info' || !Array.isArray(data.entries)) throw new Error('This is not an EVE Info export file.');
      setPending({ name: file.name, data });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not read that file.' });
    }
  };

  return (
    <section className="section">
      <div className="section-head">
        <h2>Your data</h2>
      </div>
      <div className="panel settings-panel">
        <p style={{ marginTop: 0 }}>
          <strong>{entries.length}</strong> entries · <strong>{categories.length}</strong> categories. Every save keeps a backup of the previous version
          in the data folder's <code>backups</code> folder (last 30).
        </p>
        <div className="entry-actions" style={{ marginLeft: 0 }}>
          <button type="button" className="btn btn-primary" onClick={exportAll}>
            <Download size={16} /> Export everything (.json)
          </button>
          <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Import from file…
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) pick(f);
              e.target.value = '';
            }}
          />
        </div>
        {msg && <div className={msg.ok ? 'ok-box' : 'error-box'} style={{ marginTop: 12, marginBottom: 0 }}>{msg.text}</div>}
      </div>

      {pending && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && setPending(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Import data">
            <div className="modal-head">
              <h2>Import “{pending.name}”</h2>
            </div>
            <p>
              The file has <strong>{pending.data.entries?.length ?? 0}</strong> entries and <strong>{pending.data.categories?.length ?? 0}</strong>{' '}
              categories.
            </p>
            <label className="radio-row">
              <input type="radio" name="mode" checked={mode === 'merge'} onChange={() => setMode('merge')} />
              <span>
                <strong>Merge</strong>: add what's new, update entries with the same id, keep everything else.
              </span>
            </label>
            <label className="radio-row">
              <input type="radio" name="mode" checked={mode === 'replace'} onChange={() => setMode('replace')} />
              <span>
                <strong>Replace</strong>: your current entries, categories and tiles are swapped for the file's.
              </span>
            </label>
            <p className="faint" style={{ fontSize: '0.85rem' }}>
              Either way, the current files are backed up first.
            </p>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setPending(null)}>
                Cancel
              </button>
              <button
                type="button"
                className={`btn push-right ${mode === 'replace' ? 'btn-danger' : 'btn-primary'}`}
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await importData(pending.data, mode);
                    setMsg({ ok: true, text: `Imported “${pending.name}” (${mode}).` });
                    setPending(null);
                  } catch (e) {
                    setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
                    setPending(null);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Upload size={16} /> {mode === 'replace' ? 'Replace my data' : 'Merge'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------- Data folder (desktop app) ----------------

function DataFolderSection() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [pendingRestart, setPendingRestart] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    dataApi.appInfo?.().then(setInfo).catch((e) => setError(String(e)));
  }, []);

  const choose = async () => {
    setError(null);
    try {
      const r = await dataApi.chooseDataDir!();
      if (r.changed) setPendingRestart(r.copied ? `Your data was copied to ${r.dir}.` : `${r.dir} already had EVE Info data; it will be used as it is.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const reset = async () => {
    const r = await dataApi.resetDataDir!();
    if (r.changed) setPendingRestart('The app will go back to its default data folder.');
  };

  return (
    <section className="section">
      <div className="section-head">
        <h2>Data folder</h2>
        {info && <span className="meta">EVE Info {info.version}</span>}
      </div>
      <div className="panel settings-panel">
        {info ? (
          <>
            <p style={{ marginTop: 0 }}>
              Your notes, categories and tiles are stored in
              <br />
              <code>{info.dataDir}</code>
              {info.isDefaultDataDir && <span className="faint"> (default)</span>}
            </p>
            <p className="faint" style={{ fontSize: '0.88rem' }}>
              Pick another folder to keep your data somewhere else, for example a synced folder. An empty folder gets a copy of your current data; a
              folder that already has EVE Info data is used as it is.
            </p>
            <div className="entry-actions" style={{ marginLeft: 0 }}>
              <button type="button" className="btn" onClick={choose}>
                <FolderOpen size={16} /> Choose folder…
              </button>
              {!info.isDefaultDataDir && (
                <button type="button" className="btn" onClick={reset}>
                  Use default folder
                </button>
              )}
            </div>
          </>
        ) : (
          <p style={{ margin: 0 }}>Loading…</p>
        )}
        {error && <div className="error-box" style={{ marginTop: 12, marginBottom: 0 }}>{error}</div>}
        {pendingRestart && (
          <div className="ok-box" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span>{pendingRestart} Restart to switch.</span>
            <button type="button" className="btn btn-primary push-right" onClick={() => dataApi.relaunch?.()}>
              <RotateCcw size={16} /> Restart now
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

// ---------------- Game data ----------------

function GameDataSection() {
  const { game, status } = useGame();
  return (
    <section className="section">
      <div className="section-head">
        <h2>Game data</h2>
      </div>
      <div className="panel settings-panel">
        {status === 'missing' ? (
          <p style={{ margin: 0 }}>
            No game data yet. Run <code>npm run import-sde</code> in the project folder.
          </p>
        ) : !game ? (
          <p style={{ margin: 0 }}>Loading…</p>
        ) : (
          <>
            <p style={{ marginTop: 0 }}>
              <strong>{game.items.length.toLocaleString()}</strong> items and <strong>{game.systems.length.toLocaleString()}</strong> solar systems from
              CCP's Static Data Export, build <strong>{game.build.buildNumber}</strong>
              {game.build.releaseDate && <> released {new Date(game.build.releaseDate).toLocaleDateString()}</>}.
            </p>
            <p style={{ marginBottom: 0 }} className="faint">
              After a game patch, update with <code>npm run import-sde -- --refresh</code>. Jita prices come live from Fuzzwork (ESI as a fallback) and
              are cached for 30 minutes.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

// ---------------- Shortcuts ----------------

function ShortcutsSection() {
  const [cleared, setCleared] = useState(false);
  return (
    <section className="section">
      <div className="section-head">
        <h2>Keyboard shortcuts</h2>
        <span className="meta">
          Press <kbd>?</kbd> anywhere to see these
        </span>
      </div>
      <div className="panel settings-panel">
        <table className="attr-table shortcut-table">
          <tbody>
            {SHORTCUTS.map(([keys, what]) => (
              <tr key={keys}>
                <td>
                  {keys.split(' / ').map((k, i) => (
                    <span key={k}>
                      {i > 0 && ' or '}
                      <kbd>{k}</kbd>
                    </span>
                  ))}
                </td>
                <td>{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <button
          type="button"
          className="btn"
          style={{ marginTop: 14 }}
          onClick={() => {
            clearRecent();
            setCleared(true);
          }}
        >
          {cleared ? 'Cleared' : 'Clear “Recently viewed”'}
        </button>
      </div>
    </section>
  );
}
