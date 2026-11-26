// Builds the app's game-data files from CCP's official Static Data Export (SDE).
//
//   npm run import-sde             uses data/sde/download/sde.zip, downloading it if missing (~100 MB)
//   npm run import-sde -- --refresh   downloads a fresh copy first
//
// Output (data/sde/):
//   meta.json     groups, categories, meta groups, regions, constellations, attribute names, build info
//   items.json    every published item as [id, name, groupID, metaGroupID, marketable]
//   systems.json  every solar system as [id, name, security, regionID, constellationID]
//   details.json  per-item description, volume and attributes (loaded by the back end on demand)
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { execFileSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SDE_URL = 'https://developers.eveonline.com/static-data/eve-online-static-data-latest-jsonl.zip';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'data', 'sde');
const dlDir = join(outDir, 'download');
const zipPath = join(dlDir, 'sde.zip');
const NEEDED = [
  '_sde', 'types', 'groups', 'categories', 'metaGroups', 'typeDogma', 'dogmaAttributes',
  'dogmaAttributeCategories', 'dogmaUnits', 'mapSolarSystems', 'mapRegions', 'mapConstellations',
];

const en = (v) => (v && typeof v === 'object' ? v.en : v) ?? '';
const mb = (path) => `${(statSync(path).size / 1048576).toFixed(1)} MB`;

async function download() {
  mkdirSync(dlDir, { recursive: true });
  console.log(`Downloading ${SDE_URL} …`);
  const res = await fetch(SDE_URL, { redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`Download failed: HTTP ${res.status}`);
  await pipeline(Readable.fromWeb(res.body), createWriteStream(zipPath));
  console.log(`Saved ${zipPath} (${mb(zipPath)})`);
}

function extract() {
  const files = NEEDED.map((n) => `${n}.jsonl`);
  // Windows' built-in bsdtar reads zip files; elsewhere use unzip.
  if (process.platform === 'win32') {
    execFileSync(join(process.env.WINDIR ?? 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zipPath, '-C', dlDir, ...files], { stdio: 'inherit' });
  } else {
    execFileSync('unzip', ['-o', '-q', zipPath, ...files, '-d', dlDir], { stdio: 'inherit' });
  }
}

/** Stream a .jsonl file line by line (types.jsonl is ~150 MB). */
async function eachLine(name, fn) {
  const rl = createInterface({ input: createReadStream(join(dlDir, `${name}.jsonl`)), crlfDelay: Infinity });
  for await (const line of rl) if (line.trim()) fn(JSON.parse(line));
}

/** Turn CCP's description markup into plain text with line breaks. */
function cleanDescription(s) {
  return en(s)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\r/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const round = (n) => (typeof n === 'number' ? Math.round(n * 1e6) / 1e6 : n);

async function main() {
  if (process.argv.includes('--refresh') || !existsSync(zipPath)) await download();
  console.log('Extracting …');
  extract();

  let build = {};
  await eachLine('_sde', (r) => (build = { buildNumber: r.buildNumber, releaseDate: r.releaseDate }));

  const categories = {};
  await eachLine('categories', (r) => r.published && (categories[r._key] = en(r.name)));

  const groups = {};
  await eachLine('groups', (r) => r.published && categories[r.categoryID] !== undefined && (groups[r._key] = [en(r.name), r.categoryID]));

  const metaGroups = {};
  await eachLine('metaGroups', (r) => (metaGroups[r._key] = en(r.name)));

  const units = {};
  await eachLine('dogmaUnits', (r) => (units[r._key] = en(r.displayName) || ''));

  const attrCategories = {};
  await eachLine('dogmaAttributeCategories', (r) => (attrCategories[r._key] = r.name));

  // Only attributes the game shows to players.
  const attributes = {};
  await eachLine('dogmaAttributes', (r) => {
    const label = en(r.displayName);
    if (r.published && label) {
      attributes[r._key] = { n: label, u: r.unitID ?? 0, c: r.attributeCategoryID ?? 7, h: r.highIsGood ? 1 : 0, z: r.displayWhenZero ? 1 : 0 };
    }
  });

  const items = [];
  const details = {};
  await eachLine('types', (r) => {
    const name = en(r.name);
    if (!r.published || !name || !groups[r.groupID]) return;
    items.push([r._key, name, r.groupID, r.metaGroupID ?? 0, r.marketGroupID ? 1 : 0]);
    const d = { d: cleanDescription(r.description) };
    if (r.volume) d.v = round(r.volume);
    if (r.packagedVolume && r.packagedVolume !== r.volume) d.pv = round(r.packagedVolume);
    if (r.mass) d.m = round(r.mass);
    if (r.capacity) d.c = round(r.capacity);
    if (r.techLevel) d.t = r.techLevel;
    details[r._key] = d;
  });

  await eachLine('typeDogma', (r) => {
    const d = details[r._key];
    if (!d) return;
    const a = (r.dogmaAttributes ?? []).filter((x) => attributes[x.attributeID]).map((x) => [x.attributeID, round(x.value)]);
    if (a.length) d.a = a;
  });

  const regions = {};
  await eachLine('mapRegions', (r) => (regions[r._key] = en(r.name)));
  const constellations = {};
  await eachLine('mapConstellations', (r) => (constellations[r._key] = en(r.name)));
  const systems = [];
  await eachLine('mapSolarSystems', (r) =>
    systems.push([r._key, en(r.name), Math.round((r.securityStatus ?? 0) * 1000) / 1000, r.regionID, r.constellationID]),
  );

  items.sort((a, b) => a[1].localeCompare(b[1]));
  systems.sort((a, b) => a[1].localeCompare(b[1]));

  const meta = { build, categories, groups, metaGroups, regions, constellations, attributes, attrCategories, units };
  const write = (name, value) => {
    const path = join(outDir, name);
    writeFileSync(path, JSON.stringify(value));
    console.log(`  ${name.padEnd(13)} ${mb(path)}`);
  };
  console.log(`Writing data/sde (SDE build ${build.buildNumber}, released ${build.releaseDate}):`);
  write('meta.json', meta);
  write('items.json', items);
  write('systems.json', systems);
  write('details.json', details);
  console.log(`${items.length} items, ${systems.length} systems, ${Object.keys(attributes).length} attributes.`);
  console.log('You can delete data/sde/download/ to free ~250 MB; it is re-downloaded with --refresh.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
