import { useState } from 'react';
import { getOnchainFacts, type ChainFact } from '../api.ts';

interface Props {
  facts: ChainFact[];
  error: string | null;
  onRefresh: () => void;
}

export function OnchainCard({ facts, error, onRefresh }: Props) {
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await getOnchainFacts();
      onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section className="panel onchain-panel">
      <div className="panel-header-row">
        <h2 className="panel-title">
          ⛓️ On-chain Facts
          <span className="demo-badge">DEMO DATA</span>
        </h2>
        <button
          className="btn btn--ghost"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
        >
          {refreshing ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      <p className="muted-text onchain-disclaimer">
        Live read-only reads from public contracts used as GhostChain demo data.
        No signing, no transactions.
      </p>

      {error && <p className="error-text">{error}</p>}

      {!error && facts.length === 0 && (
        <p className="muted-text">Loading chain facts…</p>
      )}

      <ul className="onchain-list">
        {facts.map((fact, i) => (
          <li key={i} className="onchain-item">
            <div className="onchain-item-header">
              <span className="onchain-label">{fact.label}</span>
              <span className="onchain-chain-badge">{fact.chain.toUpperCase()}</span>
            </div>

            {fact.error ? (
              <p className="error-text">Read error: {fact.error}</p>
            ) : (
              <dl className="onchain-facts-dl">
                {fact.name && (
                  <>
                    <dt>Name</dt>
                    <dd>{fact.name}</dd>
                  </>
                )}
                {fact.symbol && (
                  <>
                    <dt>Symbol</dt>
                    <dd>{fact.symbol}</dd>
                  </>
                )}
                {fact.totalSupply && (
                  <>
                    <dt>Total Supply</dt>
                    <dd>{fact.totalSupply}</dd>
                  </>
                )}
                <dt>Block</dt>
                <dd>{fact.blockNumber}</dd>
                <dt>Address</dt>
                <dd className="onchain-address">{fact.address}</dd>
              </dl>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
