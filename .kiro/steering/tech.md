---
inclusion: always
---

# Haunted Helpdesk — Tech Steering

## Stack
- TypeScript (strict) + Node 24 everywhere. ESM modules.
- Server: Express. One process serves the REST API and the built
  dashboard.
- Dashboard: Vite + React + TypeScript. Plain CSS (no Tailwind).
  Dark haunted theme: near-black background, spectral green/violet
  accents, Orbitron-style display type via system fallbacks or
  self-hosted fonts only (no CDN dependencies at runtime).
- Database: SQLite via the built-in `node:sqlite` module
  (DatabaseSync). No native npm deps.
- On-chain: viem, read-only clients for BSC (56) and Ethereum (1).
  Public RPC endpoints only. Never a signer, never a private key.
- Bot: discord.js. Starts only when DISCORD_TOKEN is set; otherwise
  the server logs demo mode and the dashboard web chat is the surface.
- Retrieval: hand-rolled TF-IDF over chunked source text. No paid
  APIs, no external LLM calls. Answers are extractive: the best
  matching chunk, lightly framed, with a citation.

## Conventions
- Server code in `server/src/`, dashboard in `dashboard/src/`,
  demo source documents in `demo-sources/`.
- All API responses are JSON. Errors return `{ error: string }` with
  a proper HTTP status.
- Confidence threshold for answering lives in one config constant
  (`ANSWER_THRESHOLD`) so it is easy to tune.
- Every answered or queued question is logged to SQLite (`questions`
  table) so stats are real, not mocked.
- Tests use the built-in `node:test` runner. Keep them fast and
  offline (mock chain reads in tests).
- No secrets in the repo. `.env.example` documents every variable.

## Commands
- `npm run dev` — start server (tsx watch) + dashboard (vite).
- `npm run build` — build dashboard + compile server.
- `npm start` — run the built server (serves API + dashboard).
- `npm test` — run node:test suites.
