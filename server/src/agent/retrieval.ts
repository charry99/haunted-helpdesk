import type { SourceChunk } from '../sources/loader.js';

// ---------------------------------------------------------------------------
// Stopwords
// ---------------------------------------------------------------------------

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'up', 'as', 'is', 'it', 'its', 'be', 'was',
  'are', 'were', 'been', 'has', 'have', 'had', 'do', 'does', 'did', 'will',
  'would', 'could', 'should', 'may', 'might', 'can', 'not', 'no', 'so',
  'if', 'then', 'than', 'that', 'this', 'these', 'those', 'we', 'you',
  'he', 'she', 'they', 'i', 'me', 'my', 'our', 'your', 'his', 'her',
  'their', 'what', 'which', 'who', 'how', 'when', 'where', 'why', 'all',
  'any', 'each', 'more', 'also', 'just', 'about', 'into', 'over', 'after',
]);

// ---------------------------------------------------------------------------
// Tokeniser
// ---------------------------------------------------------------------------

/** Lowercase, split on non-alphanumeric, drop stopwords and tokens < 2 chars. */
export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

// ---------------------------------------------------------------------------
// TF helpers
// ---------------------------------------------------------------------------

function termFrequency(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  for (const t of tokens) {
    tf.set(t, (tf.get(t) ?? 0) + 1);
  }
  // Normalise to relative frequency.
  if (tokens.length > 0) {
    for (const [term, count] of tf) {
      tf.set(term, count / tokens.length);
    }
  }
  return tf;
}

// ---------------------------------------------------------------------------
// RetrievalIndex
// ---------------------------------------------------------------------------

interface IndexedChunk {
  chunk: SourceChunk;
  tfidf: Map<string, number>;
  magnitude: number;
}

export class RetrievalIndex {
  private indexed: IndexedChunk[] = [];
  /** term → number of chunks that contain it */
  private df: Map<string, number> = new Map();

  constructor(chunks: SourceChunk[]) {
    this.addChunks(chunks);
  }

  // -------------------------------------------------------------------------
  // Build / extend index
  // -------------------------------------------------------------------------

  addChunks(chunks: SourceChunk[]): void {
    if (chunks.length === 0) return;

    // First pass: compute TF and accumulate DF across *new* chunks so we can
    // update IDF for everyone.
    const newTFs: Array<{ chunk: SourceChunk; tf: Map<string, number> }> = [];

    for (const chunk of chunks) {
      const tokens = tokenize(chunk.text);
      const tf = termFrequency(tokens);
      newTFs.push({ chunk, tf });

      // DF contribution from this new chunk.
      for (const term of tf.keys()) {
        this.df.set(term, (this.df.get(term) ?? 0) + 1);
      }
    }

    // Also update DF for existing chunks (they may introduce new terms we
    // haven't seen yet — but all their terms are already counted. We only
    // need to append the new indexed entries).
    // Recompute every IndexedChunk's TF-IDF vector because IDF values changed.
    const N = this.indexed.length + newTFs.length;

    const computeTfidf = (tf: Map<string, number>): Map<string, number> => {
      const v = new Map<string, number>();
      for (const [term, freq] of tf) {
        const df = this.df.get(term) ?? 1;
        const idf = Math.log(N / df + 1); // smoothed IDF
        v.set(term, freq * idf);
      }
      return v;
    };

    const magnitude = (v: Map<string, number>): number => {
      let sum = 0;
      for (const val of v.values()) sum += val * val;
      return Math.sqrt(sum);
    };

    // Rebuild existing entries with updated IDF.
    for (const entry of this.indexed) {
      // Re-derive TF from the stored chunk text.
      const tf = termFrequency(tokenize(entry.chunk.text));
      entry.tfidf = computeTfidf(tf);
      entry.magnitude = magnitude(entry.tfidf);
    }

    // Append new entries.
    for (const { chunk, tf } of newTFs) {
      const tfidf = computeTfidf(tf);
      this.indexed.push({ chunk, tfidf, magnitude: magnitude(tfidf) });
    }
  }

  // -------------------------------------------------------------------------
  // Search
  // -------------------------------------------------------------------------

  search(
    query: string,
    topK: number = 5,
  ): Array<{ chunk: SourceChunk; score: number }> {
    if (this.indexed.length === 0 || !query.trim()) return [];

    const N = this.indexed.length;
    const qTokens = tokenize(query);
    if (qTokens.length === 0) return [];

    // Build query TF-IDF vector.
    const qTF = termFrequency(qTokens);
    const qVec = new Map<string, number>();
    for (const [term, freq] of qTF) {
      const df = this.df.get(term) ?? 0; // 0 → term unseen in corpus
      const idf = Math.log(N / (df + 1) + 1);
      qVec.set(term, freq * idf);
    }

    const qMag = Math.sqrt([...qVec.values()].reduce((s, v) => s + v * v, 0));
    if (qMag === 0) return [];

    // Score each chunk via cosine similarity.
    const scored: Array<{ chunk: SourceChunk; score: number }> = [];

    for (const entry of this.indexed) {
      if (entry.magnitude === 0) continue;

      let dot = 0;
      for (const [term, qVal] of qVec) {
        const dVal = entry.tfidf.get(term) ?? 0;
        dot += qVal * dVal;
      }

      const cosine = dot / (qMag * entry.magnitude);
      // Clamp to [0,1] — cosine with non-negative TF-IDF vectors is always ≥ 0
      // but floating-point rounding can produce tiny negatives.
      const score = Math.min(1, Math.max(0, cosine));

      if (score > 0) scored.push({ chunk: entry.chunk, score });
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }
}
