import { ANSWER_THRESHOLD } from '../config.js';
import type { SourceChunk } from '../sources/loader.js';

export interface AnswerResult {
  answer: string;
  citation: string;
  confidence: number;
}

// ---------------------------------------------------------------------------
// Sentence-boundary trimmer
// ---------------------------------------------------------------------------

/**
 * Trim `text` to at most `maxChars` characters, cutting at the last sentence
 * boundary (`.`, `!`, `?`) within the limit.  Falls back to a word boundary
 * if no sentence boundary is found.
 */
function trimToSentence(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;

  const slice = text.slice(0, maxChars);

  // Try sentence boundary: last occurrence of '.', '!', or '?'.
  const sentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? '),
    slice.lastIndexOf('.\n'),
  );

  if (sentenceEnd > maxChars * 0.4) {
    // +1 to include the punctuation mark.
    return slice.slice(0, sentenceEnd + 1).trim();
  }

  // Fall back to last word boundary.
  const wordEnd = slice.lastIndexOf(' ');
  if (wordEnd > 0) return slice.slice(0, wordEnd).trim() + '…';

  return slice.trim() + '…';
}

// ---------------------------------------------------------------------------
// Lead-ins — varied slightly to avoid repetition
// ---------------------------------------------------------------------------

const LEAD_INS = [
  "Here's what our docs say:",
  'According to our documentation:',
  'From the archives of GhostChain lore:',
  "The spirits whisper the following from our docs:",
  'Our records reveal:',
];

function pickLeadIn(question: string): string {
  // Deterministic pick based on question length so it stays stable for the
  // same question but varies across different questions.
  return LEAD_INS[question.length % LEAD_INS.length];
}

// ---------------------------------------------------------------------------
// composeAnswer
// ---------------------------------------------------------------------------

/**
 * Build an extractive answer from ranked retrieval hits.
 *
 * Returns `null` when no hits are provided or the top score is below
 * `ANSWER_THRESHOLD`, signalling the caller to route to the human queue.
 */
export function composeAnswer(
  question: string,
  hits: Array<{ chunk: SourceChunk; score: number }>,
): AnswerResult | null {
  if (hits.length === 0) return null;

  const top = hits[0];
  if (top.score < ANSWER_THRESHOLD) return null;

  const excerpt = trimToSentence(top.chunk.text.trim(), 500);
  const leadIn = pickLeadIn(question);

  const answer = `${leadIn}\n\n${excerpt}`;
  const citation = `${top.chunk.sourceName} — ${top.chunk.pointer}`;

  return {
    answer,
    citation,
    confidence: top.score,
  };
}
