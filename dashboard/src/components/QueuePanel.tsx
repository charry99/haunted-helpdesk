import { useState } from 'react';
import { replyToQueue, type QueueItem } from '../api.ts';

interface Props {
  items: QueueItem[];
  error: string | null;
  onRefresh: () => void;
}

function QueueEntry({
  item,
  onReplied,
}: {
  item: QueueItem;
  onReplied: () => void;
}) {
  const [replyText, setReplyText] = useState(item.draft ?? '');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSend() {
    if (!replyText.trim() || sending) return;
    setSending(true);
    setErr(null);
    try {
      await replyToQueue(item.id, replyText);
      setSent(true);
      onReplied();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Send failed');
    } finally {
      setSending(false);
    }
  }

  if (sent) return null;

  return (
    <li className="queue-item">
      <div className="queue-item-header">
        <span className="queue-question">{item.text}</span>
        <span className="queue-meta">
          {new Date(item.asked_at).toLocaleString()}
          {item.channel && ` · ${item.channel}`}
        </span>
      </div>
      <textarea
        className="queue-reply-box"
        value={replyText}
        onChange={(e) => setReplyText(e.target.value)}
        rows={4}
        placeholder="Type a reply…"
        disabled={sending}
      />
      {err && <p className="error-text">{err}</p>}
      <div className="queue-item-actions">
        <button
          className="btn btn--primary"
          onClick={() => void handleSend()}
          disabled={sending || !replyText.trim()}
        >
          {sending ? 'Sending…' : 'Send reply'}
        </button>
      </div>
    </li>
  );
}

export function QueuePanel({ items, error, onRefresh }: Props) {
  return (
    <section className="panel queue-panel">
      <div className="panel-header-row">
        <h2 className="panel-title">🕯️ Human Queue</h2>
        <button className="btn btn--ghost" onClick={onRefresh}>
          Refresh
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {!error && items.length === 0 && (
        <p className="muted-text">No questions waiting. The spirits are quiet. 👻</p>
      )}

      {items.length > 0 && (
        <ul className="queue-list">
          {items.map((item) => (
            <QueueEntry key={item.id} item={item} onReplied={onRefresh} />
          ))}
        </ul>
      )}
    </section>
  );
}
