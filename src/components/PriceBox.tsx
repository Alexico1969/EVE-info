import { RefreshCw } from 'lucide-react';
import { formatIsk, usePrices } from '../lib/game';

const full = (v: number | null) => (v == null ? '—' : `${v.toLocaleString(undefined, { maximumFractionDigits: 2 })} ISK`);

/** Jita 4-4 sell/buy box for one item. */
export function PriceBox({ id }: { id: number }) {
  const { prices, loading, error, reload } = usePrices([id]);
  const p = prices[id];
  const spread = p?.sell && p?.buy ? ((p.sell - p.buy) / p.sell) * 100 : null;

  return (
    <section className="panel price-box">
      <div className="price-head">
        <h3>Jita 4-4 market</h3>
        <button type="button" className="btn btn-small" onClick={reload} disabled={loading} aria-label="Refresh prices">
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
        </button>
      </div>
      {error && !p ? (
        <div className="faint">Couldn’t load prices: {error}</div>
      ) : !p ? (
        <div className="faint">{loading ? 'Loading prices…' : 'No market data.'}</div>
      ) : (
        <>
          <div className="price-grid">
            <div>
              <div className="price-label">Sell (lowest)</div>
              <div className="price-value sell" title={full(p.sell)}>{formatIsk(p.sell)}</div>
              <div className="price-sub">
                {p.sellOrders} orders · {formatIsk(p.sellVolume)} units
              </div>
            </div>
            <div>
              <div className="price-label">Buy (highest)</div>
              <div className="price-value buy" title={full(p.buy)}>{formatIsk(p.buy)}</div>
              <div className="price-sub">
                {p.buyOrders} orders · {formatIsk(p.buyVolume)} units
              </div>
            </div>
          </div>
          <div className="price-foot">
            {spread != null && <span>Spread {spread.toFixed(1)}%</span>}
            <span>
              {p.stale ? 'Last known · ' : ''}
              {new Date(p.updated).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} via {p.source}
            </span>
          </div>
        </>
      )}
    </section>
  );
}
