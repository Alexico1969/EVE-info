import type { ReactNode } from 'react';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Wraps matched words in <mark>. Matches whole terms and their prefixes ("merc" in "Mercoxit"). */
export function Highlight({ text, terms }: { text: string; terms?: string[] }): ReactNode {
  const words = (terms ?? []).filter((t) => t.length >= 2);
  if (!words.length || !text) return text;
  const re = new RegExp(`(${words.sort((a, b) => b.length - a.length).map(escape).join('|')})`, 'gi');
  const parts = text.split(re);
  return parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : p));
}
