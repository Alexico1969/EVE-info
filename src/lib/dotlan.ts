// Turns Dotlan input into a URL plus a readable location name.
// Accepts full Dotlan URLs or just a system name ("Jita" → /system/Jita).

const BASE = 'https://evemaps.dotlan.net';

const pretty = (seg: string) => decodeURIComponent(seg).replace(/_/g, ' ').trim();

export interface DotlanLocation {
  url: string;
  label: string; // e.g. "Jita", "The Forge", "Jita → Amarr"
}

export function parseDotlan(input: string): DotlanLocation | null {
  const s = input.trim();
  if (!s) return null;

  // Plain name with no dots or slashes: treat it as a system name.
  if (!/[./:]/.test(s)) {
    const seg = s.replace(/\s+/g, '_');
    return { url: `${BASE}/system/${encodeURIComponent(seg)}`, label: pretty(seg) };
  }

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  if (!/(^|\.)dotlan\.net$/i.test(url.hostname)) return null;

  const parts = url.pathname.split('/').filter(Boolean);
  const [kind, a, b] = parts;
  let label: string | undefined;
  if (kind === 'route' && a) label = a.split(':').filter(Boolean).map(pretty).join(' → ');
  else if (kind === 'map' && a) label = b ? pretty(b) : pretty(a); // /map/Region[/System]
  else if (a) label = pretty(a); // /system/X, /region/X, /corp/X, /alliance/X, /universe/X …
  else label = 'Dotlan';

  return { url: url.href, label };
}
