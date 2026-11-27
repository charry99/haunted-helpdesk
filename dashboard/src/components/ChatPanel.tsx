import { useState, useRef, useEffect } from 'react';
import { ask, type AskResult } from '../api.ts';

interface Message {
  id: number;
  role: 'user' | 'agent';
  text: string;
  citation?: string;
  status?: 'answered' | 'queued';
  confidence?: number;
}

const SAMPLE_CHIPS = [
  'How do I mint?',
  'When does minting end?',
  'What is the contract address?',
  'Will GHOST 100x tomorrow?',
];

let msgId = 0;

export function ChatPanel() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: ++msgId,
      role: 'agent',
      text: "👻 Welcome to the GhostChain support portal. Ask me anything about GhostChain, or pick a sample question below.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendQuestion(question: string) {
    if (!question.trim() || loading) return;

    const userMsg: Message = { id: ++msgId, role: 'user', text: question };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const result: AskResult = await ask(question, 'web');
      let agentText: string;

      if (result.status === 'answered' && result.answer) {
        agentText = result.answer;
      } else {
        agentText =
          "🕯️ I'm not confident enough to answer that directly. Your question has been added to the human queue — a team member will follow up.";
      }

      const agentMsg: Message = {
        id: ++msgId,
        role: 'agent',
        text: agentText,
        citation: result.citation ?? undefined,
        status: result.status,
        confidence: result.confidence,
      };
      setMessages((prev) => [...prev, agentMsg]);
    } catch (err) {
      const errMsg: Message = {
        id: ++msgId,
        role: 'agent',
        text: `⚠️ Could not reach the server: ${err instanceof Error ? err.message : 'unknown error'}`,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  return (
    <section className="panel chat-panel">
      <h2 className="panel-title">💬 Ask the Agent</h2>

      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-bubble chat-bubble--${msg.role}`}>
            <p className="chat-text">{msg.text}</p>
            {msg.citation && (
              <p className="chat-citation">
                <span className="label-muted">Source:</span> {msg.citation}
              </p>
            )}
            {msg.status === 'queued' && (
              <span className="badge badge--queued">Queued for human</span>
            )}
            {msg.status === 'answered' && msg.confidence !== undefined && (
              <span className="badge badge--answered">
                {Math.round(msg.confidence * 100)}% confidence
              </span>
            )}
          </div>
        ))}
        {loading && (
          <div className="chat-bubble chat-bubble--agent">
            <span className="chat-loading">👻 thinking…</span>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="chat-chips">
        {SAMPLE_CHIPS.map((chip) => (
          <button
            key={chip}
            className="chip"
            onClick={() => void sendQuestion(chip)}
            disabled={loading}
          >
            {chip}
          </button>
        ))}
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          className="chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a question about GhostChain…"
          disabled={loading}
        />
        <button
          className="btn btn--primary"
          type="submit"
          disabled={loading || !input.trim()}
        >
          Send
        </button>
      </form>
    </section>
  );
}
