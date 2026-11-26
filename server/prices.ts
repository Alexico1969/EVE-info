// Jita 4-4 prices with a 30-minute cache (in memory and in data/cache/prices.json).
// Source: Fuzzwork market aggregates; falls back to CCP's ESI market orders.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Price } from '../src/lib/types';

const JITA_STATION = 60003760;
const THE_FORGE = 10000002;
const TTL = 30 * 60 * 1000;
const UA = 'EVE-Info-desktop-app (personal use)';

export class Prices {
  private cache: Record<string, Price> = {};

  constructor(private cacheFile: string) {
    try {
      if (existsSync(cacheFile)) this.cache = JSON.parse(readFileSync(cacheFile, 'utf8'));
    } catch {
      this.cache = {};
    }
  }

  private persist() {
    try {
      mkdirSync(dirname(this.cacheFile), { recursive: true });
      writeFileSync(this.cacheFile, JSON.stringify(this.cache));
    } catch {
      /* cache is best-effort */
    }
  }

  /** `fresh` skips the cache (the Refresh button). */
  async get(ids: number[], fresh = false): Promise<Record<number, Price>> {
    const now = Date.now();
    const out: Record<number, Price> = {};
    const stale: number[] = [];
    for (const id of ids) {
      const c = this.cache[id];
      if (!fresh && c && !c.stale && now - Date.parse(c.updated) < TTL) out[id] = c;
      else stale.push(id);
    }
    if (stale.length) {
      let fresh: Record<number, Price> = {};
      try {
        fresh = await this.fromFuzzwork(stale);
      } catch {
        for (const id of stale) {
          try {
            fresh[id] = await this.fromEsi(id);
          } catch {
            if (this.cache[id]) fresh[id] = { ...this.cache[id], stale: true }; // keep last known price
          }
        }
      }
      Object.assign(this.cache, fresh);
      Object.assign(out, fresh);
      this.persist();
    }
    return out;
  }

  private async fromFuzzwork(ids: number[]): Promise<Record<number, Price>> {
    const url = `https://market.fuzzwork.co.uk/aggregates/?station=${JITA_STATION}&types=${ids.join(',')}`;
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`Fuzzwork HTTP ${res.status}`);
    const data = (await res.json()) as Record<string, { buy: Record<string, string>; sell: Record<string, string> }>;
    const updated = new Date().toISOString();
    const out: Record<number, Price> = {};
    for (const id of ids) {
      const d = data[id];
      if (!d) continue;
      const sellCount = Number(d.sell.orderCount);
      const buyCount = Number(d.buy.orderCount);
      out[id] = {
        sell: sellCount ? Number(d.sell.min) : null,
        buy: buyCount ? Number(d.buy.max) : null,
        sellVolume: Number(d.sell.volume) || 0,
        buyVolume: Number(d.buy.volume) || 0,
        sellOrders: sellCount,
        buyOrders: buyCount,
        updated,
        source: 'Fuzzwork',
      };
    }
    return out;
  }

  private async fromEsi(id: number): Promise<Price> {
    const url = `https://esi.evetech.net/latest/markets/${THE_FORGE}/orders/?type_id=${id}&order_type=all`;
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(10000) });
    if (!res.ok) throw new Error(`ESI HTTP ${res.status}`);
    const orders = (await res.json()) as { is_buy_order: boolean; price: number; volume_remain: number; location_id: number }[];
    const inJita = orders.filter((o) => o.location_id === JITA_STATION);
    const sells = inJita.filter((o) => !o.is_buy_order);
    const buys = inJita.filter((o) => o.is_buy_order);
    return {
      sell: sells.length ? Math.min(...sells.map((o) => o.price)) : null,
      buy: buys.length ? Math.max(...buys.map((o) => o.price)) : null,
      sellVolume: sells.reduce((n, o) => n + o.volume_remain, 0),
      buyVolume: buys.reduce((n, o) => n + o.volume_remain, 0),
      sellOrders: sells.length,
      buyOrders: buys.length,
      updated: new Date().toISOString(),
      source: 'ESI',
    };
  }
}
