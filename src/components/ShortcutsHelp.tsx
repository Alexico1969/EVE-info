import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/** [keys, what it does]. Alternatives are separated by " / ". */
export const SHORTCUTS: [string, string][] = [
  ['Ctrl K', 'Quick search: jump to a note, category, item or system'],
  ['/', 'Jump to the search box on this page'],
  ['H', 'Go to the home page'],
  ['N', 'New entry'],
  ['E', 'Edit the entry you are viewing'],
  ['Ctrl S', 'Save (in the entry editor)'],
  ['Esc', 'Close a dialog or the quick search'],
  ['?', 'Show this list'],
];

export function ShortcutsHelp({ onClose }: { onClose(): void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === '?') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
        <div className="modal-head">
          <h2>Keyboard shortcuts</h2>
          <button type="button" className="btn" aria-label="Close" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <table className="attr-table shortcut-table">
          <tbody>
            {SHORTCUTS.map(([keys, what]) => (
              <tr key={keys}>
                <td>
                  <kbd>{keys}</kbd>
                </td>
                <td>{what}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="faint" style={{ fontSize: '0.8rem', marginBottom: 0 }}>
          Single-letter keys work when you're not typing in a field.
        </p>
      </div>
    </div>,
    document.body,
  );
}
