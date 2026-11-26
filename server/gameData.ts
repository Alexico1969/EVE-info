// Serves the game data built by scripts/import-sde.mjs.
// Shared by the Vite dev plugin and (later) the Electron main process.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ItemDetail } from '../src/lib/types';

interface Attr {
  n: string; // display name
  u: number; // unit id
  c: number; // attribute category id
  h: 0 | 1; // high is good
  z?: 0 | 1; // show even when the value is 0
}

// Attribute groups in the order a player usually wants them; anything else goes after, "Other" last.
const CATEGORY_ORDER = [
  'Fitting', 'Structure', 'Armor', 'Shield', 'Capacitor', 'Targeting', 'Speed and Travel', 'Drones',
  'Hangars & Bays', 'Mining', 'Turrets', 'Missile', 'Bonuses', 'Heat', 'EW - Resistance', 'Miscellaneous', 'Other',
];
const catRank = (c: string) => {
  const i = CATEGORY_ORDER.indexOf(c);
  return i < 0 ? CATEGORY_ORDER.length - 3 : i; // unknown groups sit before the catch-all groups
};
interface Meta {
  build: { buildNumber?: number; releaseDate?: string };
  categories: Record<string, string>;
  groups: Record<string, [string, number]>;
  metaGroups: Record<string, string>;
  regions: Record<string, string>;
  constellations: Record<string, string>;
  attributes: Record<string, Attr>;
  attrCategories: Record<string, string>;
  units: Record<string, string>;
}
interface RawDetail {
  d: string;
  v?: number;
  pv?: number;
  m?: number;
  c?: number;
  t?: number;
  a?: [number, number][];
}

// requiredSkillN (typeID) → requiredSkillNLevel
const SKILL_PAIRS: [number, number][] = [
  [182, 277], [183, 278], [184, 279], [1285, 1286], [1289, 1287], [1290, 1288],
];
const SKILL_LEVEL_IDS = new Set(SKILL_PAIRS.map((p) => p[1]));
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V'];

const num = (v: number, digits = 2) => v.toLocaleString('en-US', { maximumFractionDigits: digits });

export class GameData {
  private meta?: Meta;
  private details?: Record<string, RawDetail>;
  private names?: Map<number, string>;
  private rows?: Map<number, [number, string, number, number, number]>; // [id, name, groupID, metaGroupID, marketable]

  constructor(private dir: string) {}

  available() {
    return existsSync(join(this.dir, 'meta.json')) && existsSync(join(this.dir, 'items.json'));
  }

  /** One payload for the browser: metadata (minus attribute tables), items and systems. Sent as raw JSON. */
  bundle(): string {
    if (!this.available()) throw new Error('No game data yet. Run: npm run import-sde');
    const meta = this.loadMeta();
    const { attributes: _a, attrCategories: _c, units: _u, ...clientMeta } = meta;
    const items = readFileSync(join(this.dir, 'items.json'), 'utf8');
    const systems = readFileSync(join(this.dir, 'systems.json'), 'utf8');
    return `{"meta":${JSON.stringify(clientMeta)},"items":${items},"systems":${systems}}`;
  }

  private loadMeta(): Meta {
    return (this.meta ??= JSON.parse(readFileSync(join(this.dir, 'meta.json'), 'utf8')));
  }

  /** details.json (~10 MB) is only read the first time an item page is opened. */
  private loadDetails() {
    if (!this.details) {
      this.details = JSON.parse(readFileSync(join(this.dir, 'details.json'), 'utf8'));
      const items: [number, string, number, number, number][] = JSON.parse(readFileSync(join(this.dir, 'items.json'), 'utf8'));
      this.names = new Map(items.map((r) => [r[0], r[1]]));
      this.rows = new Map(items.map((r) => [r[0], r]));
    }
    return this.details!;
  }

  private format(value: number, unit: number): string {
    const meta = this.loadMeta();
    const label = meta.units[unit] ?? '';
    switch (unit) {
      case 101: return `${num(value / 1000)} s`; // milliseconds
      case 108: return `${num((1 - value) * 100, 1)} %`; // inverse absolute percent (resists)
      case 109: return `${num((value - 1) * 100, 1)} %`; // modifier percent
      case 111: return `${num((1 - value) * 100, 1)} %`; // inversed modifier percent
      case 127: return `${num(value * 100, 1)} %`; // absolute percent
      case 115: return meta.groups[value]?.[0] ?? `Group ${value}`;
      case 116: return this.names?.get(value) ?? `Type ${value}`;
      case 117: return ['', 'Small', 'Medium', 'Large', 'X-Large'][value] ?? String(value);
      case 119: return meta.attributes[value]?.n ?? `Attribute ${value}`;
      case 137: return value ? 'Yes' : 'No';
      case 139: return `+${num(value)}`;
      case 140: return `Level ${num(value)}`;
      case 142: return ['', 'Male', 'Unisex', 'Female'][value] ?? String(value);
      case 0: case 122: case 136: case 141: return num(value); // plain counts (slots, hardpoints)
      default:
        return label && !label.includes('=') ? `${num(value)} ${label}` : num(value);
    }
  }

  type(id: number): ItemDetail | null {
    if (!this.available()) return null;
    const meta = this.loadMeta();
    const raw = this.loadDetails()[id];
    const name = this.names!.get(id);
    if (!raw || !name) return null;
    const row = this.rows!.get(id);
    const group = row ? meta.groups[row[2]] : undefined;

    const values = new Map(raw.a ?? []);
    const skills = SKILL_PAIRS.flatMap(([s, l]) => {
      const skillId = values.get(s);
      if (!skillId) return [];
      const level = values.get(l) ?? 1;
      return [{ id: skillId, name: this.names!.get(skillId) ?? `Skill ${skillId}`, level: ROMAN[level] ?? String(level) }];
    });
    const skipIds = new Set([...SKILL_PAIRS.map((p) => p[0]), ...SKILL_LEVEL_IDS]);

    const byCat = new Map<string, { name: string; value: string }[]>();
    for (const [attrId, value] of raw.a ?? []) {
      if (skipIds.has(attrId)) continue;
      const a = meta.attributes[attrId];
      if (!a || (value === 0 && !a.z)) continue;
      const cat = meta.attrCategories[a.c];
      const catName = !cat || cat === 'NULL' ? 'Other' : cat;
      if (!byCat.has(catName)) byCat.set(catName, []);
      byCat.get(catName)!.push({ name: a.n, value: this.format(value, a.u) });
    }

    return {
      id,
      name,
      groupId: row?.[2] ?? 0,
      group: group?.[0] ?? '',
      categoryId: group?.[1] ?? 0,
      category: group ? meta.categories[group[1]] ?? '' : '',
      metaGroup: row && row[3] ? meta.metaGroups[row[3]] ?? '' : '',
      marketable: !!row?.[4],
      description: raw.d,
      volume: raw.v,
      packagedVolume: raw.pv,
      mass: raw.m,
      capacity: raw.c,
      skills,
      attributes: [...byCat.entries()]
        .sort((x, y) => catRank(x[0]) - catRank(y[0]))
        .map(([category, list]) => ({ category, list })),
    };
  }
}
