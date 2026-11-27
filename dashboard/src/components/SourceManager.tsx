import { useState } from 'react';
import { addSource, deleteSource, type SourceItem } from '../api.ts';

interface Props {
  sources: SourceItem[];
  error: string | null;
  onRefresh: () => void;
}

export function SourceManager({ sources, error, onRefresh }: Props) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !url.trim() || adding) return;
    setAdding(true);
    setAddError(null);
    setAddSuccess(null);
    try {
      const result = await addSource(name.trim(), url.trim());
      setAddSuccess(`Added — ${result.chunks} chunk${result.chunks !== 1 ? 's' : ''} indexed.`);
      setName('');
      setUrl('');
      onRefresh();
    } catch (e) {
      setAddError(e instanceof Error ? e.message : 'Add failed');
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(id: number) {
    try {
      await deleteSource(id);
      onRefresh();
    } catch (e) {
      console.error('Delete failed', e);
    }
  }

  return (
    <section className="panel source-panel">
      <h2 className="panel-title">📄 Sources</h2>

      {error && <p className="error-text">{error}</p>}

      <ul className="source-list">
        {sources.map((s) => (
          <li key={s.id} className="source-item">
            <div className="source-item-info">
              <span className="source-name">{s.name}</span>
              <span className={`source-kind-badge source-kind-badge--${s.kind}`}>
                {s.kind}
              </span>
              {s.kind === 'url' && (
                <a
                  className="source-location"
                  href={s.location}
                  target="_blank"
                  rel="noreferrer"
                >
                  {s.location}
                </a>
              )}
              {s.kind === 'file' && (
                <span className="source-location source-location--file">
                  {s.location}
                </span>
              )}
            </div>
            {s.kind === 'url' && (
              <button
                className="btn btn--danger"
                onClick={() => void handleDelete(s.id)}
              >
                Remove
              </button>
            )}
            {s.kind === 'file' && (
              <span className="source-builtin-label">built-in</span>
            )}
          </li>
        ))}
        {sources.length === 0 && !error && (
          <li className="muted-text">No sources loaded yet.</li>
        )}
      </ul>

      <form className="source-add-form" onSubmit={(e) => void handleAdd(e)}>
        <h3 className="subsection-title">Add URL source</h3>
        <div className="source-form-fields">
          <input
            className="text-input"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name (e.g. GhostChain Blog)"
            disabled={adding}
          />
          <input
            className="text-input"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/page"
            disabled={adding}
          />
        </div>
        {addError && <p className="error-text">{addError}</p>}
        {addSuccess && <p className="success-text">{addSuccess}</p>}
        <button
          className="btn btn--primary"
          type="submit"
          disabled={adding || !name.trim() || !url.trim()}
        >
          {adding ? 'Fetching…' : 'Add source'}
        </button>
      </form>
    </section>
  );
}
