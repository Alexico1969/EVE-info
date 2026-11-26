export type EntryStatus = 'ok' | 'to-verify' | 'stub';

export interface EntryLink {
  label: string;
  url: string;
}

export interface Entry {
  id: string;
  title: string;
  category: string;
  tags: string[];
  summary: string;
  body: string;
  status: EntryStatus;
  pinned: boolean;
  links: EntryLink[];
  relatedItems: number[];
  created: string;
  updated: string;
}

/** What the back end found out about a URL. */
export interface LinkInfo {
  url: string;
  title: string;
  abbr: string; // 3 letters
  icon?: string; // data: URL
}

/** A quick-link tile. `null` slots are empty tiles. */
export interface QuickLink extends LinkInfo {
  useAbbr?: boolean; // show the letters even when a logo was found
  label?: string; // full text shown on the tile instead of logo/letters (Dotlan locations)
}

/** Jita 4-4 market snapshot for one item. */
export interface Price {
  sell: number | null; // lowest sell order
  buy: number | null; // highest buy order
  sellVolume: number;
  buyVolume: number;
  sellOrders: number;
  buyOrders: number;
  updated: string; // ISO time
  source: 'Fuzzwork' | 'ESI';
  stale?: boolean; // couldn't refresh; this is the last known price
}

/** Full info for an item page, composed by the back end from the SDE. */
export interface ItemDetail {
  id: number;
  name: string;
  groupId: number;
  group: string;
  categoryId: number;
  category: string;
  metaGroup: string;
  marketable: boolean;
  description: string;
  volume?: number;
  packagedVolume?: number;
  mass?: number;
  capacity?: number;
  skills: { id: number; name: string; level: string }[];
  attributes: { category: string; list: { name: string; value: string }[] }[];
}

/** Compact game data sent to the browser for searching. */
export interface GameBundle {
  meta: {
    build: { buildNumber?: number; releaseDate?: string };
    categories: Record<string, string>;
    groups: Record<string, [string, number]>;
    metaGroups: Record<string, string>;
    regions: Record<string, string>;
    constellations: Record<string, string>;
  };
  items: [number, string, number, number, number][]; // id, name, groupID, metaGroupID, marketable
  systems: [number, string, number, number, number][]; // id, name, security, regionID, constellationID
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  order: number;
  description: string;
}
