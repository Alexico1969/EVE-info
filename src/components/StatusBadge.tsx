import type { EntryStatus } from '../lib/types';

const labels: Record<EntryStatus, [string, string]> = {
  stub: ['Stub', 'badge-stub'],
  'to-verify': ['To verify', 'badge-verify'],
  ok: ['Verified', 'badge-ok'],
};

export function StatusBadge({ status }: { status: EntryStatus }) {
  const [label, cls] = labels[status];
  return <span className={`chip ${cls}`}>{label}</span>;
}
