import type { StatsResult } from '../api.ts';

interface Props {
  stats: StatsResult | null;
  error: string | null;
}

export function StatsCards({ stats, error }: Props) {
  if (error) {
    return (
      <section className="panel stats-panel">
        <h2 className="panel-title">📊 Stats</h2>
        <p className="error-text">{error}</p>
      </section>
    );
  }

  if (!stats) {
    return (
      <section className="panel stats-panel">
        <h2 className="panel-title">📊 Stats</h2>
        <p className="muted-text">Loading…</p>
      </section>
    );
  }

  const pct = Math.round(stats.answerRate * 100);

  return (
    <section className="panel stats-panel">
      <h2 className="panel-title">📊 Stats</h2>

      <div className="stats-cards">
        <div className="stat-card">
          <span className="stat-value stat-value--green">{pct}%</span>
          <span className="stat-label">Answer Rate</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.answered}</span>
          <span className="stat-label">Answered</span>
        </div>
        <div className="stat-card">
          <span className="stat-value stat-value--violet">{stats.queued}</span>
          <span className="stat-label">Queued</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total</span>
        </div>
      </div>

      {stats.topUnanswered.length > 0 && (
        <div className="stats-unanswered">
          <h3 className="subsection-title">Top unanswered</h3>
          <ul className="unanswered-list">
            {stats.topUnanswered.map((q, i) => (
              <li key={i} className="unanswered-item">
                <span className="unanswered-text">{q.text}</span>
                {q.count > 1 && (
                  <span className="unanswered-count">×{q.count}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
