import type { QuickLink } from '../lib/types';

/** What a set tile shows: a text label, else the logo, else the 3 letters. */
export function TileFace({ link }: { link: QuickLink }) {
  if (link.label) {
    const len = link.label.length;
    return <span className={`ql-label ${len > 14 ? 'xs' : len > 8 ? 'sm' : ''}`}>{link.label}</span>;
  }
  if (link.icon && !link.useAbbr) return <img src={link.icon} alt={link.title} draggable={false} />;
  return <span className="ql-abbr">{link.abbr}</span>;
}
