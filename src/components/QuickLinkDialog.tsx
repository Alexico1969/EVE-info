import { useEffect, useState } from 'react';
import { RefreshCw, Trash2, X } from 'lucide-react';
import { dataApi } from '../lib/dataApi';
import { parseDotlan } from '../lib/dotlan';
import type { QuickLink } from '../lib/types';
import { TileFace } from './TileFace';

/** "site": any website, shown by logo or letters. "dotlan": a Dotlan page, shown by location name. */
export type LinkKind = 'site' | 'dotlan';

interface Props {
  kind?: LinkKind;
  initial?: QuickLink;
  onSave(link: QuickLink): Promise<void>;
  onRemove(): Promise<void>;
  onClose(): void;
}

export function QuickLinkDialog({ kind = 'site', initial, onSave, onRemove, onClose }: Props) {
  const isDotlan = kind === 'dotlan';
  const [url, setUrl] = useState(initial?.url ?? '');
  const [link, setLink] = useState<QuickLink | undefined>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  /** Work out how to show the URL: parse Dotlan locally, or ask the back end for a site's logo. */
  const lookUp = async (): Promise<QuickLink | undefined> => {
    if (!url.trim()) {
      setError(isDotlan ? 'Enter a system name or a Dotlan URL.' : 'Enter a URL.');
      return;
    }
    setError(null);
    if (isDotlan) {
      const loc = parseDotlan(url);
      if (!loc) {
        setError('That isn’t a Dotlan link. Enter a system name (e.g. Jita) or an evemaps.dotlan.net URL.');
        return;
      }
      const next: QuickLink = { url: loc.url, title: loc.label, abbr: loc.label.slice(0, 3).toUpperCase(), label: loc.label };
      setLink(next);
      setUrl(loc.url);
      return next;
    }
    setBusy(true);
    try {
      const info = await dataApi.linkInfo(url);
      const next = { ...info, useAbbr: false };
      setLink(next);
      setUrl(info.url);
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    // A new or changed URL is looked up first; otherwise keep the current look.
    const unchanged = link && url.trim() === link.url;
    const toSave = unchanged ? link : await lookUp();
    if (!toSave) return;
    setBusy(true);
    try {
      await onSave({
        ...toSave,
        abbr: (toSave.abbr || '???').toUpperCase().slice(0, 3),
        ...(isDotlan ? { label: toSave.label?.trim() || toSave.title } : {}),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const showPreview = link && url.trim() === link.url;
  const title = `${initial ? 'Edit' : 'Add'} ${isDotlan ? 'Dotlan location' : 'quick link'}`;

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="btn" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="field">
          <label htmlFor="ql-url">{isDotlan ? 'System name or Dotlan URL' : 'URL'}</label>
          <input
            id="ql-url"
            autoFocus
            value={url}
            placeholder={isDotlan ? 'e.g. Jita, or evemaps.dotlan.net/map/The_Forge' : 'e.g. zkillboard.com'}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>

        {showPreview && (
          <div className="ql-preview-row">
            <div className="ql-tile ql-preview">
              <TileFace link={link} />
            </div>
            <div className="ql-preview-fields">
              {isDotlan ? (
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="ql-label">Name on tile</label>
                  <input id="ql-label" value={link.label ?? ''} maxLength={24} onChange={(e) => setLink({ ...link, label: e.target.value })} />
                </div>
              ) : (
                <>
                  <div className="ql-preview-title">{link.title}</div>
                  <div className="field-row" style={{ alignItems: 'center' }}>
                    <div className="field" style={{ marginBottom: 0, maxWidth: 110, minWidth: 0 }}>
                      <label htmlFor="ql-abbr">Letters</label>
                      <input id="ql-abbr" value={link.abbr} maxLength={3} onChange={(e) => setLink({ ...link, abbr: e.target.value.toUpperCase() })} />
                    </div>
                    {link.icon ? (
                      <label className="field-check" style={{ marginBottom: 0, marginTop: 20 }}>
                        <input type="checkbox" checked={!!link.useAbbr} onChange={(e) => setLink({ ...link, useAbbr: e.target.checked })} />
                        Show letters instead of logo
                      </label>
                    ) : (
                      <span className="faint" style={{ fontSize: '0.85rem', marginTop: 20 }}>
                        No logo found, so the letters are shown.
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}

        <div className="modal-actions">
          {initial && (
            <button type="button" className="btn btn-danger" disabled={busy} onClick={() => onRemove()}>
              <Trash2 size={16} /> Remove
            </button>
          )}
          {showPreview && !isDotlan && (
            <button type="button" className="btn" disabled={busy} onClick={() => lookUp()}>
              <RefreshCw size={16} /> Refresh logo
            </button>
          )}
          <button type="submit" className="btn btn-primary push-right" disabled={busy}>
            {busy ? 'Fetching…' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
