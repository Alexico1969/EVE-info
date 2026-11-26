// Builds data/entries.json from chat-topic-index-EVE.csv.
// Usage: npm run seed            (refuses to overwrite an existing entries.json)
//        npm run seed -- --force (overwrite)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const csvPath = join(root, 'chat-topic-index-EVE.csv');
const outPath = join(root, 'data', 'entries.json');

if (existsSync(outPath) && !process.argv.includes('--force')) {
  console.error(`${outPath} already exists. Re-run with --force to overwrite it.`);
  process.exit(1);
}

// Minimal RFC 4180 parser: handles quoted fields with commas and "" escapes.
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const categoryIds = {
  'Mining': 'mining',
  'Gas': 'gas',
  'Ship fits': 'ship-fits',
  'Ships & weapons': 'ships-weapons',
  'Combat sites': 'combat-sites',
  'Exploration & travel': 'exploration-travel',
  'PvP & mechanics': 'pvp-mechanics',
  'Market & items': 'market-trading',
  'Trading': 'market-trading',
  'Industry': 'industry',
  'Skills & training': 'skills-training',
  'Standings & missions': 'standings-missions',
  'Strategy': 'strategy',
  'Tools & apps': 'tools-apps',
  'Cosmetics & media': 'cosmetics-media',
};

const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const [header, ...rows] = parseCsv(readFileSync(csvPath, 'utf8'));
const col = Object.fromEntries(header.map((h, i) => [h.trim(), i]));
const used = new Set();
const entries = [];

for (const r of rows) {
  const source = r[col.Source];
  if (!source.startsWith('EVE')) continue; // skip "Other area" rows
  const category = categoryIds[r[col.Category]];
  if (!category) { console.warn(`Unknown category "${r[col.Category]}", skipped: ${r[col.Topic]}`); continue; }

  const title = r[col.Topic].trim();
  let id = slugify(title), n = 2;
  while (used.has(id)) id = `${slugify(title)}-${n++}`;
  used.add(id);

  const link = r[col.Link].trim();
  const isDoc = source === 'EVE project doc';
  const date = r[col.Date].trim();
  const summary = r[col.Summary].trim();

  entries.push({
    id,
    title,
    category,
    tags: [],
    summary,
    body: '',
    status: 'stub',
    pinned: false,
    links: link ? [{ label: isDoc ? 'Project doc' : 'Claude chat', url: link }] : [],
    relatedItems: [],
    created: date,
    updated: date,
  });
}

// ---- Apply starter content (merges, tags, write-ups) ----
const { merges, content } = await import('./seed-content.mjs');
const byId = new Map(entries.map((e) => [e.id, e]));

for (const [keepId, dropId] of merges) {
  const keep = byId.get(keepId), drop = byId.get(dropId);
  if (!keep || !drop) { console.warn(`Merge skipped, missing entry: ${keepId} <- ${dropId}`); continue; }
  keep.links.push(...drop.links);
  keep.summary ||= drop.summary;
  const dates = [keep.created, drop.created].filter(Boolean).sort();
  keep.created = dates[0] ?? '';
  keep.updated = dates.at(-1) ?? '';
  byId.delete(dropId);
}

for (const [id, c] of Object.entries(content)) {
  const e = byId.get(id);
  if (!e) { console.warn(`Content for unknown entry "${id}" skipped`); continue; }
  if (c.title) e.title = c.title;
  if (c.summary && !e.summary) e.summary = c.summary;
  if (c.tags) e.tags = c.tags;
  if (c.body) e.body = c.body;
  if (c.links) e.links.push(...c.links);
  e.status = c.status ?? (c.body ? 'to-verify' : 'stub');
}

const result = [...byId.values()];
writeFileSync(outPath, JSON.stringify(result, null, 2) + '\n');
console.log(`Wrote ${result.length} entries to ${outPath} (${merges.length} merged)`);
