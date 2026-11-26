import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2 } from 'lucide-react';
import { displaySec, formatIsk, itemImage, secColor, type GameItem, type SolarSystem } from '../lib/game';
import type { Price } from '../lib/types';
import { Highlight } from './Highlight';

/** Item icon from CCP's image server, with a quiet fallback when offline. */
export function ItemIcon({ item, size = 32 }: { item: GameItem; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="item-icon fallback" style={{ width: size, height: size }} />;
  return (
    <img
      className="item-icon"
      src={itemImage(item, size <= 32 ? 32 : 64)}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function SecBadge({ security }: { security: number }) {
  const s = displaySec(security);
  return (
    <span className="sec-badge" style={{ color: secColor(security), borderColor: `${secColor(security)}55` }}>
      {s.toFixed(1)}
    </span>
  );
}

export function ItemRow({ item, terms, price }: { item: GameItem; terms?: string[]; price?: Price }) {
  return (
    <Link to={`/item/${item.id}`} className="game-row">
      <ItemIcon item={item} />
      <span className="game-row-text">
        <span className="game-row-title">
          <Highlight text={item.name} terms={terms} />
        </span>
        <span className="game-row-sub">
          {item.group}
          {item.metaGroup && item.metaGroup !== 'Tech I' ? ` · ${item.metaGroup}` : ''}
        </span>
      </span>
      {price && <span className="game-row-price">{formatIsk(price.sell)}</span>}
    </Link>
  );
}

export function SystemRow({ system, terms }: { system: SolarSystem; terms?: string[] }) {
  return (
    <Link to={`/system/${system.id}`} className="game-row">
      <span className="item-icon sys-icon">
        <Globe2 size={18} />
      </span>
      <span className="game-row-text">
        <span className="game-row-title">
          <Highlight text={system.name} terms={terms} />
        </span>
        <span className="game-row-sub">
          {system.region} · {system.constellation}
        </span>
      </span>
      <SecBadge security={system.security} />
    </Link>
  );
}
