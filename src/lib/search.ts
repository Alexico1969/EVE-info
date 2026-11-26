// Full-text search over entries with MiniSearch: prefix matching ("merc" → Mercoxit),
// typo tolerance ("mercoxyt" → Mercoxit) and field boosts (title beats body text).
import MiniSearch, { type SearchResult } from 'minisearch';
import { useMemo } from 'react';
import { useData } from './store';
import type { Category, Entry } from './types';

interface Doc {
  id: string;
  title: string;
  tags: string;
  summary: string;
  body: string;
  category: string;
}

export interface Hit {
  entry: Entry;
  score: number;
  /** Words from the entry that matched, for highlighting. */
  terms: string[];
}

const fuzzy = (term: string) => (term.length >= 5 ? 0.2 : term.length >= 4 ? 1 : false);
const prefix = (term: string) => term.length >= 2;

export function buildIndex(entries: Entry[], categories: Category[]) {
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const index = new MiniSearch<Doc>({
    fields: ['title', 'tags', 'summary', 'body', 'category'],
    storeFields: [],
    searchOptions: {
      boost: { title: 4, tags: 3, summary: 2, category: 1.5, body: 1 },
      prefix,
      fuzzy,
      combineWith: 'AND',
    },
  });
  index.addAll(
    entries.map((e) => ({
      id: e.id,
      title: e.title,
      tags: e.tags.join(' '),
      summary: e.summary,
      body: e.body,
      category: catName.get(e.category) ?? '',
    })),
  );
  const byId = new Map(entries.map((e) => [e.id, e]));

  return {
    /** All words must match; if that finds nothing, fall back to any word matching. */
    search(query: string): Hit[] {
      const q = query.trim();
      if (!q) return [];
      let results: SearchResult[] = index.search(q);
      if (!results.length && /\s/.test(q)) results = index.search(q, { combineWith: 'OR' });
      return results.flatMap((r) => {
        const entry = byId.get(r.id as string);
        return entry ? [{ entry, score: r.score, terms: r.terms }] : [];
      });
    },
  };
}

export type SearchIndex = ReturnType<typeof buildIndex>;

/** Index rebuilt whenever entries change (cheap at this size). */
export function useSearchIndex(): SearchIndex {
  const { entries, categories } = useData();
  return useMemo(() => buildIndex(entries, categories), [entries, categories]);
}

/** A short piece of the body around the first matched word, for results that match in the text. */
export function snippet(text: string, terms: string[], radius = 70): string | null {
  if (!text || !terms.length) return null;
  const plain = text
    .split('\n')
    .filter((line) => !/^\s*#/.test(line) && !/^\s*\|?[\s:|-]+\|?\s*$/.test(line)) // drop headings and table rules
    .join(' ')
    .replace(/[*_`]/g, '')
    .replace(/[>|]/g, ' ')
    .replace(/(^|\s)-\s/g, ' · ')
    .replace(/\s+/g, ' ')
    .replace(/^ · /, '')
    .trim();
  const lower = plain.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const i = lower.indexOf(t.toLowerCase());
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  if (at < 0) return null;
  // Widen to whole words on both sides.
  let start = Math.max(0, at - radius);
  if (start > 0) start = plain.indexOf(' ', start) + 1 || start;
  let end = Math.min(plain.length, at + radius);
  if (end < plain.length) end = plain.lastIndexOf(' ', end) > at ? plain.lastIndexOf(' ', end) : end;
  return `${start > 0 ? '…' : ''}${plain.slice(start, end).trim()}${end < plain.length ? '…' : ''}`;
}
