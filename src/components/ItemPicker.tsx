import { useState } from 'react';
import { X } from 'lucide-react';
import { useGame } from '../lib/game';
import { ItemIcon } from './GameRows';

/** Pick game items to link to a note: type to search, click to add. */
export function ItemPicker({ value, onChange }: { value: number[]; onChange(ids: number[]): void }) {
  const { game, status } = useGame();
  const [q, setQ] = useState('');
  const suggestions = game && q.trim() ? game.searchItems(q, 8).filter((i) => !value.includes(i.id)) : [];

  return (
    <div className="item-picker">
      {value.length > 0 && (
        <div className="chip-row" style={{ marginBottom: 8 }}>
          {value.map((id) => {
            const it = game?.item(id);
            return (
              <span key={id} className="chip picker-chip">
                {it && <ItemIcon item={it} size={16} />}
                {it?.name ?? `Item ${id}`}
                <button type="button" aria-label={`Remove ${it?.name ?? id}`} onClick={() => onChange(value.filter((v) => v !== id))}>
                  <X size={12} />
                </button>
              </span>
            );
          })}
        </div>
      )}
      <input
        value={q}
        placeholder={status === 'missing' ? 'No game data (run npm run import-sde)' : 'Search items to link, e.g. Tengu, Hulk, Bitumens'}
        disabled={status === 'missing'}
        aria-label="Search game items to link"
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault(); // don't submit the form
            if (suggestions[0]) {
              onChange([...value, suggestions[0].id]);
              setQ('');
            }
          }
        }}
      />
      {suggestions.length > 0 && (
        <div className="picker-list">
          {suggestions.map((it) => (
            <button
              key={it.id}
              type="button"
              className="picker-item"
              onClick={() => {
                onChange([...value, it.id]);
                setQ('');
              }}
            >
              <ItemIcon item={it} size={24} />
              <span>{it.name}</span>
              <span className="faint">{it.group}</span>
            </button>
          ))}
        </div>
      )}
      <p className="faint" style={{ fontSize: '0.8rem', margin: '6px 0 0' }}>
        Tags that are exact item names (like “tengu”) are linked automatically.
      </p>
    </div>
  );
}
