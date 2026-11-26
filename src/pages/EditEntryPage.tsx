import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Plus, Save, X } from 'lucide-react';
import { Markdown } from '../components/Markdown';
import { ItemPicker } from '../components/ItemPicker';
import { emptyEntry, today, uniqueId } from '../lib/data';
import { useData } from '../lib/store';
import type { Entry, EntryStatus } from '../lib/types';
import { NotFoundPage } from './NotFoundPage';

const statusOptions: { value: EntryStatus; label: string }[] = [
  { value: 'stub', label: 'Stub (no real content yet)' },
  { value: 'to-verify', label: 'To verify' },
  { value: 'ok', label: 'Verified' },
];

export function EditEntryPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { entries, categories, getEntry, saveEntry } = useData();
  const isNew = !id;
  const existing = id ? getEntry(id) : undefined;

  const initial = useMemo<Entry>(
    () => existing ?? emptyEntry(params.get('category') ?? categories[0]?.id ?? ''),
    [id], // only reset the form when switching entries, not on every data change
  );
  const [draft, setDraft] = useState<Entry>(initial);
  const [tagsText, setTagsText] = useState(initial.tags.join(', '));
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof Entry>(key: K, value: Entry[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const save = async () => {
    const title = draft.title.trim();
    if (!title) return setError('Give the entry a title.');
    if (!draft.category) return setError('Pick a category.');
    setSaving(true);
    setError(null);
    try {
      const entry: Entry = {
        ...draft,
        id: isNew ? uniqueId(title, new Set(entries.map((e) => e.id))) : draft.id,
        title,
        summary: draft.summary.trim(),
        tags: [...new Set(tagsText.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))],
        links: draft.links.filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim(), url: l.url.trim() })),
        updated: today(),
        created: draft.created || today(),
      };
      await saveEntry(entry);
      navigate(`/entry/${entry.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };

  // Ctrl+S saves.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!isNew && !existing) return <NotFoundPage />;
  const cancelTo = isNew ? (params.get('category') ? `/category/${params.get('category')}` : '/') : `/entry/${draft.id}`;

  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="editor-head">
        <h1>{isNew ? 'New entry' : 'Edit entry'}</h1>
        <div className="entry-actions">
          <Link to={cancelTo} className="btn">
            <X size={16} /> Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
      {error && <div className="error-box">{error}</div>}

      <div className="field">
        <label htmlFor="f-title">Title</label>
        <input id="f-title" value={draft.title} onChange={(e) => set('title', e.target.value)} autoFocus={isNew} />
      </div>

      <div className="field-row">
        <div className="field">
          <label htmlFor="f-cat">Category</label>
          <select id="f-cat" value={draft.category} onChange={(e) => set('category', e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="f-status">Status</label>
          <select id="f-status" value={draft.status} onChange={(e) => set('status', e.target.value as EntryStatus)}>
            {statusOptions.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <label className="field-check">
          <input type="checkbox" checked={draft.pinned} onChange={(e) => set('pinned', e.target.checked)} />
          Pinned
        </label>
      </div>

      <div className="field">
        <label htmlFor="f-summary">Summary</label>
        <input
          id="f-summary"
          value={draft.summary}
          placeholder="One line shown in lists and search results"
          onChange={(e) => set('summary', e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="f-tags">Tags</label>
        <input id="f-tags" value={tagsText} placeholder="Comma separated, e.g. tengu, probing, covert ops" onChange={(e) => setTagsText(e.target.value)} />
      </div>

      <div className="field">
        <div className="tabs">
          <span className="tabs-label">Details</span>
          <button type="button" className={tab === 'write' ? 'active' : ''} onClick={() => setTab('write')}>
            Write
          </button>
          <button type="button" className={tab === 'preview' ? 'active' : ''} onClick={() => setTab('preview')}>
            Preview
          </button>
          <span className="tabs-hint">Markdown: **bold**, - lists, | tables |, ``` fits ```</span>
        </div>
        {tab === 'write' ? (
          <textarea
            aria-label="Details (Markdown)"
            value={draft.body}
            rows={18}
            spellCheck
            onChange={(e) => set('body', e.target.value)}
            placeholder={'## Key points\n- …\n\n## Fit\n```\n[Tengu, Cloaky hunter]\n…\n```'}
          />
        ) : (
          <div className="panel preview">{draft.body ? <Markdown text={draft.body} /> : <span className="faint">Nothing to preview.</span>}</div>
        )}
      </div>

      <div className="field">
        <label>Game items</label>
        <ItemPicker value={draft.relatedItems} onChange={(ids) => set('relatedItems', ids)} />
      </div>

      <div className="field">
        <label>Links</label>
        <div className="link-rows">
          {draft.links.map((l, i) => (
            <div key={i} className="link-row">
              <input
                aria-label="Link label"
                placeholder="Label"
                value={l.label}
                onChange={(e) => set('links', draft.links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
              />
              <input
                aria-label="Link URL"
                placeholder="https://…"
                value={l.url}
                onChange={(e) => set('links', draft.links.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))}
              />
              <button type="button" className="btn" aria-label="Remove link" onClick={() => set('links', draft.links.filter((_, j) => j !== i))}>
                <X size={16} />
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost" onClick={() => set('links', [...draft.links, { label: '', url: '' }])}>
            <Plus size={16} /> Add link
          </button>
        </div>
      </div>
      <p className="faint" style={{ fontSize: '0.85rem' }}>
        Tip: <kbd>Ctrl S</kbd> saves.
      </p>
    </form>
  );
}
