import type { DatabaseSync } from 'node:sqlite';
import { insertQuestion } from '../db/db.js';
import type { SourceChunk } from '../sources/loader.js';
import { RetrievalIndex } from './retrieval.js';
import { composeAnswer } from './answer.js';
import { ANSWER_THRESHOLD } from '../config.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AskResult {
  status: 'answered' | 'queued';
  answer?: string;
  citation?: string;
  confidence: number;
  questionId: number;
}

/**
 * Optional callback that returns a short string of live chain facts, or null
 * if unavailable.  Kept optional so the service can be constructed in tests
 * without any network access.
 */
export type FactsProvider = () => Promise<string | null>;

/** Keywords that signal a question is about live on-chain state. */
const CHAIN_KEYWORDS = [
  'minted', 'supply', 'totalsupply', 'balance', 'block', 'holders',
  'circulating', 'burned', 'staked', 'locked', 'price',
];

function asksAboutChain(question: string): boolean {
  const lower = question.toLowerCase();
  return CHAIN_KEYWORDS.some((kw) => lower.includes(kw));
}

// ---------------------------------------------------------------------------
// HelpdeskService
// ---------------------------------------------------------------------------

export class HelpdeskService {
  private db: DatabaseSync;
  private index: RetrievalIndex;
  private factsProvider: FactsProvider | undefined;

  constructor(
    db: DatabaseSync,
    chunks: SourceChunk[],
    factsProvider?: FactsProvider,
  ) {
    this.db = db;
    this.index = new RetrievalIndex(chunks);
    this.factsProvider = factsProvider;
  }

  // -------------------------------------------------------------------------
  // ask()
  // -------------------------------------------------------------------------

  async ask(question: string, channel?: string): Promise<AskResult> {
    const hits = this.index.search(question, 5);
    const composed = composeAnswer(question, hits);

    if (composed) {
      let { answer, citation, confidence } = composed;

      // Optionally append live chain facts when the question asks about state.
      if (this.factsProvider && asksAboutChain(question)) {
        try {
          const facts = await this.factsProvider();
          if (facts) {
            answer = `${answer}\n\nLive chain check:\n${facts}`;
          }
        } catch {
          // Chain read failing is not fatal — answer without chain facts.
        }
      }

      const questionId = insertQuestion(this.db, {
        text: question,
        status: 'answered',
        answer,
        citation,
        confidence,
        channel,
      });

      return { status: 'answered', answer, citation, confidence, questionId };
    }

    // Below threshold — log and queue.
    const confidence = hits.length > 0 ? hits[0].score : 0;

    const questionId = insertQuestion(this.db, {
      text: question,
      status: 'queued',
      confidence,
      channel,
    });

    return { status: 'queued', confidence, questionId };
  }

  // -------------------------------------------------------------------------
  // addChunks()
  // -------------------------------------------------------------------------

  /** Extend the index with chunks from a newly added URL source. */
  addChunks(chunks: SourceChunk[]): void {
    this.index.addChunks(chunks);
  }

  // -------------------------------------------------------------------------
  // suggestDraft()
  // -------------------------------------------------------------------------

  /**
   * Return the best sub-threshold chunk text as a starting draft reply for
   * a human operator.  If nothing is in the index at all, returns a polite
   * placeholder.
   */
  suggestDraft(question: string): string {
    const hits = this.index.search(question, 1);

    if (hits.length === 0 || hits[0].score === 0) {
      return (
        "Thanks for reaching out to GhostChain support! We're looking into " +
        'your question and will get back to you shortly. 👻'
      );
    }

    const { chunk, score } = hits[0];

    // Even if the score is below threshold, the chunk may still be useful as
    // a starting point for the human operator.
    const header =
      score >= ANSWER_THRESHOLD
        ? '(Suggested reply — high confidence):\n\n'
        : '(Suggested starting point — please review before sending):\n\n';

    return header + chunk.text.trim();
  }
}
