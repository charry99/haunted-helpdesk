/**
 * server/src/digest.ts
 *
 * Generates the daily "haunted digest": the spookiest unanswered question
 * of the day plus a one-line stats summary.  Facts come from the DB only —
 * no invented content.
 */

import type { DatabaseSync } from 'node:sqlite';
import { getStats } from './db/db.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface DigestResult {
  date: string;
  spookiestQuestion: string | null;
  summary: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Keywords that bump a queued question up the spookiness ranking. */
const SPOOKY_KEYWORDS = [
  'ghost', 'haunted', 'dead', 'lost', 'stuck', 'help',
  'missing', 'disappeared', 'vanished', 'cursed', 'broken',
  'failed', 'error', 'wrong', 'gone', 'can\'t', 'cannot',
];

function spookinessScore(text: string): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of SPOOKY_KEYWORDS) {
    if (lower.includes(kw)) score++;
  }
  return score;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Build the haunted digest for today.
 *
 * "Spookiest" question selection:
 *   1. Among questions with status 'queued' asked today (UTC), score by
 *      spooky keyword count.
 *   2. Ties broken by text length (longer = more desperate = spookier).
 *   3. If no questions were asked today, fall back to all queued questions.
 *   4. If the queue is empty, spookiestQuestion is null.
 */
export function buildDigest(db: DatabaseSync): DigestResult {
  const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD

  // Try today's queued questions first.
  let candidates = db
    .prepare(
      `SELECT text FROM questions
       WHERE status IN ('queued', 'replied')
         AND asked_at LIKE ?
       ORDER BY asked_at DESC`,
    )
    .all(`${today}%`) as Array<{ text: string }>;

  // Fall back to all queued if nothing was asked today.
  if (candidates.length === 0) {
    candidates = db
      .prepare(
        `SELECT text FROM questions
         WHERE status IN ('queued', 'replied')
         ORDER BY asked_at DESC
         LIMIT 50`,
      )
      .all() as Array<{ text: string }>;
  }

  let spookiestQuestion: string | null = null;

  if (candidates.length > 0) {
    // Sort by spookiness desc, then length desc.
    const ranked = [...candidates].sort((a, b) => {
      const diff = spookinessScore(b.text) - spookinessScore(a.text);
      if (diff !== 0) return diff;
      return b.text.length - a.text.length;
    });
    spookiestQuestion = ranked[0].text;
  }

  // Build a one-line stats summary from real DB data.
  const stats = getStats(db);
  const pct = Math.round(stats.answerRate * 100);
  const summary =
    `${stats.total} question${stats.total !== 1 ? 's' : ''} summoned today — ` +
    `${stats.answered} answered (${pct}%), ${stats.queued} awaiting a human.`;

  return {
    date: today,
    spookiestQuestion,
    summary,
  };
}
