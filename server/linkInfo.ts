// Fetches a web page and works out how to show it on a quick-link tile:
// a logo (as a data: URL, so it works offline) and a 3-letter abbreviation.
// Runs on the back end (Vite dev server now, Electron main later) because
// browsers block reading other sites' pages (CORS).
import type { LinkInfo } from '../src/lib/types';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const MAX_HTML = 1_000_000;
const MAX_ICON = 400_000;

export function normalizeUrl(raw: string): URL {
  const s = raw.trim();
  const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Only http and https links are supported');
  return url;
}

async function get(url: string, accept: string) {
  return fetch(url, {
    headers: { 'User-Agent': UA, Accept: accept },
    redirect: 'follow',
    signal: AbortSignal.timeout(8000),
  });
}

const attr = (tag: string, name: string) =>
  tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined);

const decode = (s: string) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();

interface Candidate {
  href: string;
  score: number;
}

function iconCandidates(html: string, base: URL): Candidate[] {
  const out: Candidate[] = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (attr(tag, 'rel') ?? '').toLowerCase();
    const href = attr(tag, 'href');
    if (!href || !rel.includes('icon') || rel.includes('mask-icon')) continue;
    const size = Math.max(0, ...(attr(tag, 'sizes') ?? '').split(/\s+/).map((s) => parseInt(s, 10) || 0));
    const isSvg = /\.svg(\?|$)/i.test(href) || (attr(tag, 'type') ?? '').includes('svg');
    let score = size || 16;
    if (rel.includes('apple-touch-icon')) score = Math.max(score, 180);
    if (isSvg) score = 150; // scales well, but often a monochrome glyph
    try {
      out.push({ href: new URL(decode(href), base).href, score });
    } catch {
      /* bad href */
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

async function fetchIcon(href: string): Promise<string | undefined> {
  try {
    const res = await get(href, 'image/*');
    if (!res.ok) return;
    const type = (res.headers.get('content-type') ?? '').split(';')[0].trim();
    const buf = Buffer.from(await res.arrayBuffer());
    if (!buf.length || buf.length > MAX_ICON) return;
    const mime = type.startsWith('image/') ? type : /\.ico(\?|$)/i.test(href) ? 'image/x-icon' : '';
    if (!mime) return;
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return;
  }
}

/** "EVE University" → "EUN", "zKillboard" → "ZKI", "DOTLAN EveMaps" → "DEV" */
export function abbreviate(name: string): string {
  // A bare domain ("Anoik.is", "zkillboard.com") → its main label
  if (/^[\w-]+(\.[\w-]+)+$/.test(name.trim())) name = name.trim().split('.').slice(-2)[0];
  const words = name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w && !/^(the|a|an|of|and|for|www|com|net|org|io)$/i.test(w));
  if (!words.length) return '???';
  let abbr: string;
  if (words.length >= 3) abbr = words.slice(0, 3).map((w) => w[0]).join('');
  else if (words.length === 2) abbr = words[0][0] + words[1].slice(0, 2);
  else abbr = words[0].slice(0, 3);
  return abbr.toUpperCase().padEnd(3, abbr.slice(-1).toUpperCase() || '?').slice(0, 3);
}

/** Main domain label: "evemaps.dotlan.net" → "dotlan", "www.eveonline.com" → "eveonline" */
function hostLabel(url: URL) {
  const parts = url.hostname.replace(/^www\./, '').split('.');
  return parts.length >= 2 ? parts[parts.length - 2] : parts[0];
}

/** Pick a site name from the page: og:site_name, application-name, then the <title>. */
function siteName(html: string, url: URL): string | undefined {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = (attr(tag, 'property') ?? attr(tag, 'name') ?? '').toLowerCase();
    if (key === 'og:site_name' || key === 'application-name') {
      const v = attr(tag, 'content');
      if (v && decode(v)) return decode(v);
    }
  }
  const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
  if (!title) return;
  // "Page name - Site name": prefer the segment that mentions the domain, else the last one
  const segs = decode(title).split(/\s+(?:[-|–—:·]|::)\s+/).filter(Boolean);
  const label = hostLabel(url).toLowerCase();
  return segs.find((s) => s.toLowerCase().replace(/\s/g, '').includes(label)) ?? segs[segs.length - 1];
}

export async function getLinkInfo(rawUrl: string): Promise<LinkInfo> {
  const url = normalizeUrl(rawUrl);
  let html = '';
  let finalUrl = url;
  try {
    const res = await get(url.href, 'text/html,application/xhtml+xml');
    finalUrl = new URL(res.url || url.href);
    if ((res.headers.get('content-type') ?? '').includes('html')) html = (await res.text()).slice(0, MAX_HTML);
  } catch {
    /* page unreachable or blocked: fall back to /favicon.ico and the domain name */
  }

  const name = (html && siteName(html, finalUrl)) || hostLabel(finalUrl);
  const candidates = [...iconCandidates(html, finalUrl), { href: new URL('/favicon.ico', finalUrl).href, score: 0 }];

  let icon: string | undefined;
  for (const c of candidates.slice(0, 6)) {
    icon = await fetchIcon(c.href);
    if (icon) break;
  }

  return { url: url.href, title: name, abbr: abbreviate(name), icon };
}
