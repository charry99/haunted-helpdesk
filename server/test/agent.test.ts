/**
 * server/test/agent.test.ts
 *
 * Tests for the agent core: retrieval, answer composition, ask() routing,
 * stats, and queue logging.  Uses an in-memory SQLite DB and the real demo
 * sources loaded via loadFileSources.
 */

import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

import { openDb, getStats, listQueue } from '../src/db/db.js';
import { loadFileSources } from '../src/sources/loader.js';
import { HelpdeskService } from '../src/agent/service.js';
import { RetrievalIndex } from '../src/agent/retrieval.js';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve demo-sources from server/test/ → ../../demo-sources
const DEMO_DIR = path.resolve(__dirname, '../../demo-sources');

// Use in-memory SQLite for isolation.
const db = openDb(':memory:');
const chunks = loadFileSources(DEMO_DIR);
const service = new HelpdeskService(db, chunks);

// Sanity guard: ensure demo sources were actually loaded.
assert.ok(
  chunks.length > 0,
  `Expected demo source chunks but got 0. Check that ${DEMO_DIR} exists.`,
);

// ---------------------------------------------------------------------------
// Test 1 — Mint question answers with a citation to 'ghostchain'
// ---------------------------------------------------------------------------

describe('Agent core', () => {
  it('Test 1: mint question → answered with ghostchain citation', async () => {
    const result = await service.ask('How do I mint a GhostChain Genesis NFT?');

    assert.equal(result.status, 'answered', `Expected 'answered', got '${result.status}'`);
    assert.ok(result.citation, 'citation should be present');
    assert.ok(
      result.citation!.toLowerCase().includes('ghostchain'),
      `Citation should contain 'ghostchain', got: ${result.citation}`,
    );
    assert.ok(result.answer, 'answer should be present');
    assert.ok(
      result.answer!.toLowerCase().includes('mint'),
      `Answer should mention 'mint', got: ${result.answer}`,
    );
  });

  // -------------------------------------------------------------------------
  // Test 2 — Mint closing date
  // -------------------------------------------------------------------------

  it('Test 2: mint end date → answered with December 1 date', async () => {
    const result = await service.ask('When does minting end?');

    assert.equal(result.status, 'answered', `Expected 'answered', got '${result.status}'`);
    assert.ok(result.answer, 'answer should be present');

    const hasDate =
      result.answer!.includes('Dec 1') ||
      result.answer!.includes('December 1') ||
      result.answer!.includes('Dec. 1');

    assert.ok(
      hasDate,
      `Answer should contain 'Dec 1' or 'December 1', got: ${result.answer}`,
    );
  });

  // -------------------------------------------------------------------------
  // Test 3 — Price prediction → queued
  // -------------------------------------------------------------------------

  it('Test 3: price prediction question → queued and appears in listQueue', async () => {
    const result = await service.ask('Will GHOST 100x tomorrow?');

    assert.equal(result.status, 'queued', `Expected 'queued', got '${result.status}'`);

    const queue = listQueue(db);
    const found = queue.some((row) => row.id === result.questionId);
    assert.ok(found, 'queued question should appear in listQueue');
  });

  // -------------------------------------------------------------------------
  // Test 4 — Contract address
  // -------------------------------------------------------------------------

  it('Test 4: contract address question → answered with demo address', async () => {
    const result = await service.ask('What is the contract address?');

    assert.equal(result.status, 'answered', `Expected 'answered', got '${result.status}'`);
    assert.ok(result.answer, 'answer should be present');
    assert.ok(
      result.answer!.includes('0x000000000000000000000000000000000000dEaD'),
      `Answer should contain the demo contract address, got: ${result.answer}`,
    );
  });

  // -------------------------------------------------------------------------
  // Test 5 — Stats after the above questions
  // -------------------------------------------------------------------------

  it('Test 5: stats reflect all asked questions', async () => {
    const stats = getStats(db);

    assert.ok(stats.total >= 4, `total should be >= 4, got ${stats.total}`);
    assert.ok(stats.answered >= 3, `answered should be >= 3, got ${stats.answered}`);
    assert.ok(stats.queued >= 1, `queued should be >= 1, got ${stats.queued}`);
    assert.ok(
      stats.answerRate > 0 && stats.answerRate <= 1,
      `answerRate should be in (0,1], got ${stats.answerRate}`,
    );
  });

  // -------------------------------------------------------------------------
  // Test 6 — RetrievalIndex score properties
  // -------------------------------------------------------------------------

  it('Test 6: RetrievalIndex scores are in [0,1] and empty query returns []', () => {
    const index = new RetrievalIndex(chunks);

    // Empty query must return empty.
    const emptyResult = index.search('', 5);
    assert.deepEqual(emptyResult, [], 'empty query should return []');

    // Whitespace-only query must also return empty.
    const whitespaceResult = index.search('   ', 5);
    assert.deepEqual(whitespaceResult, [], 'whitespace query should return []');

    // Real query: all scores must be in [0, 1].
    const hits = index.search('genesis nft minting ghostchain', 10);
    assert.ok(hits.length > 0, 'should return at least one hit for a known query');

    for (const hit of hits) {
      assert.ok(
        hit.score >= 0 && hit.score <= 1,
        `score should be in [0,1], got ${hit.score}`,
      );
    }
  });
});
