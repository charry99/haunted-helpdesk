/**
 * server/test/api.test.ts
 *
 * Smoke tests for the Express API layer.  Sets DB_PATH to a temp file BEFORE
 * importing index.ts so each test run gets an isolated DB.  Starts the
 * server on an ephemeral port (listen(0)) and closes it afterward.
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import * as os from 'node:os';
import * as path from 'node:path';
import * as fs from 'node:fs';
import type { Server } from 'node:http';

// ---------------------------------------------------------------------------
// Set DB_PATH to a temp file BEFORE any import of src/index.ts so that the
// module-level bootstrap() call uses the isolated DB.
// ---------------------------------------------------------------------------

const tmpDb = path.join(os.tmpdir(), `haunted-test-${Date.now()}.db`);
process.env['DB_PATH'] = tmpDb;

// Now dynamically import the app.  Using a dynamic import keeps this after
// the env var assignment, even though top-level await is unavailable here.
// We store the app reference in module scope via before().
import type { Express } from 'express';

let app: Express;
let server: Server;
let baseUrl: string;
let queuedQuestionId: number;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function get(route: string) {
  const res = await fetch(`${baseUrl}${route}`);
  return res;
}

async function post(route: string, body: unknown) {
  const res = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res;
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

before(async () => {
  // Dynamic import *after* DB_PATH is set.
  const mod = await import('../src/index.js');
  app = mod.app;

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 8787;
  baseUrl = `http://127.0.0.1:${port}`;
});

after(() => {
  server.close();
  // Clean up temp DB files.
  for (const ext of ['', '-wal', '-shm']) {
    try {
      fs.unlinkSync(`${tmpDb}${ext}`);
    } catch {
      // OK if the file doesn't exist.
    }
  }
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('API smoke tests', () => {
  // GET /api/health
  it('GET /api/health → { ok: true }', async () => {
    const res = await get('/api/health');
    assert.equal(res.status, 200);
    const body = await res.json() as { ok: boolean };
    assert.equal(body.ok, true);
  });

  // POST /api/ask — empty question → 400
  it('POST /api/ask with empty question → 400', async () => {
    const res = await post('/api/ask', { question: '' });
    assert.equal(res.status, 400);
    const body = await res.json() as { error: string };
    assert.ok(body.error, 'should return an error message');
  });

  // POST /api/ask — missing question field → 400
  it('POST /api/ask with missing question field → 400', async () => {
    const res = await post('/api/ask', {});
    assert.equal(res.status, 400);
  });

  // POST /api/ask — known question → answered with citation
  it('POST /api/ask with known question → answered + citation', async () => {
    const res = await post('/api/ask', {
      question: 'How do I mint a GhostChain Genesis NFT?',
    });
    assert.equal(res.status, 200);
    const body = await res.json() as {
      status: string;
      answer?: string;
      citation?: string;
      confidence: number;
      questionId: number;
    };
    assert.equal(body.status, 'answered');
    assert.ok(body.citation, 'citation should be present');
    assert.ok(body.answer, 'answer should be present');
    assert.ok(typeof body.confidence === 'number');
    assert.ok(typeof body.questionId === 'number');
  });

  // POST /api/ask — unknown question → queued
  it('POST /api/ask with unknown question → queued', async () => {
    const res = await post('/api/ask', {
      question: 'Will GHOST 100x tomorrow? Give me financial advice.',
    });
    assert.equal(res.status, 200);
    const body = await res.json() as {
      status: string;
      questionId: number;
    };
    assert.equal(body.status, 'queued');
    assert.ok(typeof body.questionId === 'number');
    // Save for the reply test below.
    queuedQuestionId = body.questionId;
  });

  // GET /api/stats → numbers
  it('GET /api/stats → numeric fields', async () => {
    const res = await get('/api/stats');
    assert.equal(res.status, 200);
    const body = await res.json() as {
      total: number;
      answered: number;
      queued: number;
      answerRate: number;
      topUnanswered: unknown[];
    };
    assert.ok(typeof body.total === 'number');
    assert.ok(typeof body.answered === 'number');
    assert.ok(typeof body.queued === 'number');
    assert.ok(typeof body.answerRate === 'number');
    assert.ok(Array.isArray(body.topUnanswered));
    assert.ok(body.total >= 2, `expected at least 2 questions, got ${body.total}`);
  });

  // GET /api/queue → array
  it('GET /api/queue → array containing the queued question', async () => {
    const res = await get('/api/queue');
    assert.equal(res.status, 200);
    const body = await res.json() as Array<{ id: number }>;
    assert.ok(Array.isArray(body));
    assert.ok(body.length >= 1, 'queue should have at least one item');
    const found = body.some((row) => row.id === queuedQuestionId);
    assert.ok(found, 'queued question should appear in GET /api/queue');
  });

  // POST /api/queue/:id/reply → marks replied, queue shrinks
  it('POST /api/queue/:id/reply → marks replied, question leaves queue', async () => {
    const queueBefore = await get('/api/queue');
    const beforeBody = await queueBefore.json() as Array<{ id: number }>;
    const countBefore = beforeBody.length;

    const replyRes = await post(`/api/queue/${queuedQuestionId}/reply`, {
      text: 'Thanks for your question! Price predictions are not something we can help with.',
    });
    assert.equal(replyRes.status, 200);
    const replyBody = await replyRes.json() as { ok: boolean };
    assert.equal(replyBody.ok, true);

    const queueAfter = await get('/api/queue');
    const afterBody = await queueAfter.json() as Array<{ id: number }>;
    const countAfter = afterBody.length;

    assert.ok(
      countAfter < countBefore,
      `Queue should shrink after reply. Before: ${countBefore}, After: ${countAfter}`,
    );

    const stillQueued = afterBody.some((row) => row.id === queuedQuestionId);
    assert.ok(!stillQueued, 'replied question should no longer be in the queue');
  });

  // GET /api/digest → date and summary
  it('GET /api/digest → returns date and summary', async () => {
    const res = await get('/api/digest');
    assert.equal(res.status, 200);
    const body = await res.json() as {
      date: string;
      summary: string;
      spookiestQuestion: string | null;
    };
    assert.ok(typeof body.date === 'string', 'date should be a string');
    assert.match(body.date, /^\d{4}-\d{2}-\d{2}$/, 'date should be YYYY-MM-DD');
    assert.ok(typeof body.summary === 'string', 'summary should be a string');
    assert.ok(body.summary.length > 0, 'summary should not be empty');
  });
});
