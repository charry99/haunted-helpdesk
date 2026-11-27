/**
 * server/src/api/routes.ts
 *
 * All REST API routes for Haunted Helpdesk.
 * Mount with: app.use('/', createApiRouter({ db, service }))
 */

import { Router, type Request, type Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { HelpdeskService } from '../agent/service.js';
import {
  getStats,
  listQueue,
  listSources,
  addSource,
  removeSource,
  markReplied,
} from '../db/db.js';
import { fetchUrlSource } from '../sources/loader.js';
import { getChainFacts } from '../onchain/reader.js';
import { buildDigest } from '../digest.js';

// ---------------------------------------------------------------------------
// Deps interface
// ---------------------------------------------------------------------------

export interface RouterDeps {
  db: DatabaseSync;
  service: HelpdeskService;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createApiRouter(deps: RouterDeps): Router {
  const { db, service } = deps;
  const router = Router();

  // -------------------------------------------------------------------------
  // POST /api/ask
  // -------------------------------------------------------------------------
  router.post('/api/ask', async (req: Request, res: Response) => {
    try {
      const { question, channel } = req.body as {
        question?: unknown;
        channel?: unknown;
      };

      if (typeof question !== 'string' || question.trim() === '') {
        res.status(400).json({ error: '`question` must be a non-empty string.' });
        return;
      }

      const result = await service.ask(question.trim(), channel as string | undefined);
      res.json(result);
    } catch (err) {
      console.error('[POST /api/ask]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // GET /api/stats
  // -------------------------------------------------------------------------
  router.get('/api/stats', (_req: Request, res: Response) => {
    try {
      res.json(getStats(db));
    } catch (err) {
      console.error('[GET /api/stats]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // GET /api/queue
  // -------------------------------------------------------------------------
  router.get('/api/queue', (req: Request, res: Response) => {
    try {
      const rows = listQueue(db);
      const withDrafts = rows.map((row) => ({
        ...row,
        draft: service.suggestDraft(row.text),
      }));
      res.json(withDrafts);
    } catch (err) {
      console.error('[GET /api/queue]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // POST /api/queue/:id/reply
  // -------------------------------------------------------------------------
  router.post('/api/queue/:id/reply', (req: Request, res: Response) => {
    try {
      const id = parseInt(String(req.params['id']), 10);
      if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid question id.' });
        return;
      }

      const { text } = req.body as { text?: unknown };
      if (typeof text !== 'string' || text.trim() === '') {
        res.status(400).json({ error: '`text` must be a non-empty string.' });
        return;
      }

      markReplied(db, id, text.trim());
      res.json({ ok: true });
    } catch (err) {
      console.error('[POST /api/queue/:id/reply]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // GET /api/sources
  // -------------------------------------------------------------------------
  router.get('/api/sources', (_req: Request, res: Response) => {
    try {
      res.json(listSources(db));
    } catch (err) {
      console.error('[GET /api/sources]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // POST /api/sources
  // -------------------------------------------------------------------------
  router.post('/api/sources', async (req: Request, res: Response) => {
    try {
      const { name, url } = req.body as { name?: unknown; url?: unknown };

      if (typeof name !== 'string' || name.trim() === '') {
        res.status(400).json({ error: '`name` must be a non-empty string.' });
        return;
      }
      if (typeof url !== 'string' || url.trim() === '') {
        res.status(400).json({ error: '`url` must be a non-empty string.' });
        return;
      }

      let chunks;
      try {
        chunks = await fetchUrlSource(name.trim(), url.trim());
      } catch (fetchErr) {
        const msg =
          fetchErr instanceof Error ? fetchErr.message : String(fetchErr);
        res.status(502).json({ error: `Failed to fetch source: ${msg}` });
        return;
      }

      service.addChunks(chunks);
      addSource(db, { name: name.trim(), kind: 'url', location: url.trim() });

      res.json({ ok: true, chunks: chunks.length });
    } catch (err) {
      console.error('[POST /api/sources]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // DELETE /api/sources/:id
  // -------------------------------------------------------------------------
  router.delete('/api/sources/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(String(req.params['id']), 10);
      if (isNaN(id)) {
        res.status(400).json({ error: 'Invalid source id.' });
        return;
      }
      removeSource(db, id);
      res.json({ ok: true });
    } catch (err) {
      console.error('[DELETE /api/sources/:id]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // GET /api/onchain/facts
  // -------------------------------------------------------------------------
  router.get('/api/onchain/facts', async (_req: Request, res: Response) => {
    try {
      const facts = await getChainFacts();
      res.json(facts);
    } catch (err) {
      console.error('[GET /api/onchain/facts]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  // -------------------------------------------------------------------------
  // GET /api/digest
  // -------------------------------------------------------------------------
  router.get('/api/digest', (_req: Request, res: Response) => {
    try {
      res.json(buildDigest(db));
    } catch (err) {
      console.error('[GET /api/digest]', err);
      res.status(500).json({ error: 'Internal server error.' });
    }
  });

  return router;
}
