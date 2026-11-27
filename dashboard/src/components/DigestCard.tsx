import type { DigestResult } from '../api.ts';

interface Props {
  digest: DigestResult | null;
  error: string | null;
}

export function DigestCard({ digest, error }: Props) {
  return (
    <section className="panel digest-panel">
      <h2 className="panel-title">🕸️ Haunted Digest</h2>

      {error && <p className="error-text">{error}</p>}

      {!digest && !error && <p className="muted-text">Loading digest…</p>}

      {digest && (
        <>
          <p className="digest-date">{digest.date}</p>

          <p className="digest-summary">{digest.summary}</p>

          {digest.spookiestQuestion ? (
            <div className="digest-spooky">
              <span className="digest-spooky-label">Today's spookiest question:</span>
              <blockquote className="digest-quote">
                "{digest.spookiestQuestion}"
              </blockquote>
            </div>
          ) : (
            <p className="muted-text">
              No unanswered questions today. The crypts are peaceful. 🕯️
            </p>
          )}
        </>
      )}
    </section>
  );
}
