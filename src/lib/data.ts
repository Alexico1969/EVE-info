// Pure helpers over entries (no state here; see store.tsx, and search.ts for searching).
import type { Entry } from './types';

/** Newest first; entries without a date go last. */
export const byUpdatedDesc = (a: Entry, b: Entry) => (b.updated || '').localeCompare(a.updated || '');
export const byTitle = (a: Entry, b: Entry) => a.title.localeCompare(b.title);

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function formatDate(iso: string): string {
  if (!iso) return 'No date';
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'entry';

export function uniqueId(base: string, taken: Set<string>) {
  let id = slugify(base);
  for (let n = 2; taken.has(id); n++) id = `${slugify(base)}-${n}`;
  return id;
}

export const emptyEntry = (category = ''): Entry => ({
  id: '',
  title: '',
  category,
  tags: [],
  summary: '',
  body: '',
  status: 'ok', // your own notes start as verified; starter write-ups are seeded as 'to-verify'
  pinned: false,
  links: [],
  relatedItems: [],
  created: today(),
  updated: today(),
});
