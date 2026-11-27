import { DatabaseSync } from 'node:sqlite';
import * as fs from 'node:fs';
import * as path from 'node:path';

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sources (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL CHECK(kind IN ('file', 'url')),
  location   TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  text       TEXT NOT NULL,
  asked_at   TEXT NOT NULL,
  status     TEXT NOT NULL CHECK(status IN ('answered', 'queued', 'replied')),
  answer     TEXT,
  citation   TEXT,
  confidence REAL,
  channel    TEXT
);

CREATE TABLE IF NOT EXISTS queue_replies (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id INTEGER NOT NULL REFERENCES questions(id),
  draft       TEXT,
  sent_at     TEXT
);
`;

// ---------------------------------------------------------------------------
// Open / init
// ---------------------------------------------------------------------------

export function openDb(dbPath: string): DatabaseSync {
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new DatabaseSync(dbPath);
  // Enable WAL for better concurrent read performance.
  db.exec('PRAGMA journal_mode=WAL;');
  db.exec(SCHEMA);
  return db;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface QuestionRow {
  id: number;
  text: string;
  asked_at: string;
  status: 'answered' | 'queued' | 'replied';
  answer?: string | null;
  citation?: string | null;
  confidence?: number | null;
  channel?: string | null;
}

export interface SourceRow {
  id: number;
  name: string;
  kind: 'file' | 'url';
  location: string;
  created_at: string;
}

export interface QueueReplyRow {
  id: number;
  question_id: number;
  draft?: string | null;
  sent_at?: string | null;
}

export interface InsertQuestionInput {
  text: string;
  status: 'answered' | 'queued';
  answer?: string;
  citation?: string;
  confidence?: number;
  channel?: string;
}

export interface InsertSourceInput {
  name: string;
  kind: 'file' | 'url';
  location: string;
}

export interface StatsResult {
  total: number;
  answered: number;
  queued: number;
  answerRate: number;
  topUnanswered: Array<{ text: string; count: number }>;
}

// ---------------------------------------------------------------------------
// Questions
// ---------------------------------------------------------------------------

export function insertQuestion(
  db: DatabaseSync,
  q: InsertQuestionInput,
): number {
  const stmt = db.prepare(`
    INSERT INTO questions (text, asked_at, status, answer, citation, confidence, channel)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const result = stmt.run(
    q.text,
    new Date().toISOString(),
    q.status,
    q.answer ?? null,
    q.citation ?? null,
    q.confidence ?? null,
    q.channel ?? null,
  );
  return Number(result.lastInsertRowid);
}

export function listQuestions(db: DatabaseSync): QuestionRow[] {
  return db
    .prepare('SELECT * FROM questions ORDER BY asked_at DESC')
    .all() as unknown as QuestionRow[];
}

export function listQueue(db: DatabaseSync): QuestionRow[] {
  return db
    .prepare(
      `SELECT q.*, r.draft
       FROM questions q
       LEFT JOIN queue_replies r ON r.question_id = q.id
       WHERE q.status = 'queued'
       ORDER BY q.asked_at DESC`,
    )
    .all() as unknown as QuestionRow[];
}

export function markReplied(
  db: DatabaseSync,
  id: number,
  text: string,
): void {
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO queue_replies (question_id, draft, sent_at) VALUES (?, ?, ?)`,
  ).run(id, text, now);
  db.prepare(
    `UPDATE questions SET status = 'replied' WHERE id = ?`,
  ).run(id);
}

// ---------------------------------------------------------------------------
// Stats
// ---------------------------------------------------------------------------

export function getStats(db: DatabaseSync): StatsResult {
  const totals = db
    .prepare(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status IN ('answered') THEN 1 ELSE 0 END) as answered,
         SUM(CASE WHEN status IN ('queued', 'replied') THEN 1 ELSE 0 END) as queued
       FROM questions`,
    )
    .get() as { total: number; answered: number; queued: number };

  const total = Number(totals.total ?? 0);
  const answered = Number(totals.answered ?? 0);
  const queued = Number(totals.queued ?? 0);
  const answerRate = total > 0 ? answered / total : 0;

  const topUnanswered = db
    .prepare(
      `SELECT text, COUNT(*) as count
       FROM questions
       WHERE status IN ('queued', 'replied')
       GROUP BY text
       ORDER BY count DESC, asked_at DESC
       LIMIT 5`,
    )
    .all() as Array<{ text: string; count: number }>;

  return { total, answered, queued, answerRate, topUnanswered };
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------

export function listSources(db: DatabaseSync): SourceRow[] {
  return db
    .prepare('SELECT * FROM sources ORDER BY created_at ASC')
    .all() as unknown as SourceRow[];
}

export function addSource(
  db: DatabaseSync,
  s: InsertSourceInput,
): number {
  const result = db
    .prepare(
      `INSERT INTO sources (name, kind, location, created_at) VALUES (?, ?, ?, ?)`,
    )
    .run(s.name, s.kind, s.location, new Date().toISOString());
  return Number(result.lastInsertRowid);
}

export function removeSource(db: DatabaseSync, id: number): void {
  db.prepare('DELETE FROM sources WHERE id = ?').run(id);
}
