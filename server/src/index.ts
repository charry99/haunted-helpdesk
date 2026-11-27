/**
 * server/src/index.ts
 *
 * Entry point for Haunted Helpdesk server.
 *
 * - Opens the SQLite DB.
 * - Loads demo file sources from ../../demo-sources and seeds the sources
 *   table on first run.
 * - Builds the HelpdeskService with the chain-facts provider.
 * - Mounts the API router.
 * - Starts the Discord bot (env-gated).
 * - Serves the built dashboard (production / npm start).
 *
 * When imported as a module (e.g. in tests) the app is exported without
 * binding to a port.  The server only listens when the file is run directly.
 */

import express from 'express';
import * as path from 'node:path';
import * as fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { PORT, DB_PATH } from './config.js';
import { openDb, addSource, listSources } from './db/db.js';
import { loadFileSources } from './sources/loader.js';
import { HelpdeskService } from './agent/service.js';
import { chainFactsSummary } from './onchain/reader.js';
import { createApiRouter } from './api/routes.js';
import { startBot } from './bot/discord.js';

// ---------------------------------------------------------------------------
// Module-level dirname (ESM)
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Bootstrap — build and wire everything
// ---------------------------------------------------------------------------

function bootstrap() {
  // ---- DB ------------------------------------------------------------------
  const db = openDb(DB_PATH);

  // ---- Demo file sources ---------------------------------------------------
  // Resolve demo-sources relative to the server package root (two levels up
  // from server/src/).
  const demoSourcesDir = path.resolve(__dirname, '../../demo-sources');

  const demoFiles = [
    'ghostchain-docs.md',
    'ghostchain-announcements.md',
    'ghostchain-faq.md',
  ];

  // Seed the sources table with the three demo files if the table is empty.
  const existingSources = listSources(db);
  const seeded = new Set(existingSources.map((s) => s.location));

  for (const filename of demoFiles) {
    const fullPath = path.join(demoSourcesDir, filename);
    if (!seeded.has(fullPath) && fs.existsSync(fullPath)) {
      const name = filename.replace('.md', '');
      addSource(db, { name, kind: 'file', location: fullPath });
    }
  }

  // Load and chunk all file sources for the index.
  const chunks = loadFileSources(demoSourcesDir);

  // ---- Service -------------------------------------------------------------
  const service = new HelpdeskService(db, chunks, chainFactsSummary);

  // ---- Express app ---------------------------------------------------------
  const app = express();
  app.use(express.json());

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, demo: true });
  });

  // API routes
  app.use('/', createApiRouter({ db, service }));

  // ---- Dashboard (production) ----------------------------------------------
  const dashboardDist = path.resolve(__dirname, '../public');
  if (fs.existsSync(dashboardDist)) {
    app.use(express.static(dashboardDist));

    // SPA fallback — all non-API routes return index.html
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(dashboardDist, 'index.html'));
    });
  } else {
    console.log(
      '   Dashboard not built yet — run `npm run build` or `npm run dev`.',
    );
  }

  return { app, db, service };
}

// ---------------------------------------------------------------------------
// Export app (for tests and imports)
// ---------------------------------------------------------------------------

const { app, service } = bootstrap();

export { app };

// ---------------------------------------------------------------------------
// Listen only when run directly (node dist/index.js  or  tsx src/index.ts)
// ---------------------------------------------------------------------------

// ESM: compare the resolved file URL against the process entry point.
const isMain =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMain) {
  app.listen(PORT, () => {
    console.log(`👻 Haunted Helpdesk server running → http://localhost:${PORT}`);
  });

  // Start Discord bot (logs "demo mode" and returns if no token set).
  startBot(service).catch((err) => {
    console.error('Discord bot failed to start:', err);
  });
}
