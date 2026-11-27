# Haunted Helpdesk — Design

## Architecture
One Node/TypeScript server process:
- **Agent core** (`server/src/agent/`): TF-IDF retrieval over chunked
  source text; extractive answer composer; confidence gate. `ask()`
  returns an answered result with citation or a queued result.
- **Sources** (`server/src/sources/`): loads `demo-sources/*.md` at
  boot, chunks by heading/paragraph, indexes. URL sources added via
  the dashboard are fetched, stripped to text, chunked, indexed.
- **On-chain reader** (`server/src/onchain/`): viem public clients
  (BSC, Ethereum). Reads configured contract facts (name, symbol,
  totalSupply/totalMinted-style reads, block number). Read-only.
- **DB** (`server/src/db/`): node:sqlite. Tables: sources, questions,
  queue_replies. All stats computed from real rows.
- **API** (`server/src/api/`): Express JSON routes (see structure
  steering). Serves the built dashboard in production mode.
- **Bot** (`server/src/bot/`): discord.js. Env-gated. Shares the
  agent core; channel = "discord".
- **Digest** (`server/src/digest.ts`): picks the day's spookiest
  unanswered question (longest queued, keyword-weighted) + stats.

## Dashboard (Vite + React)
Single page, haunted dark theme:
- Header with project name + demo badge.
- Chat panel (ask the agent; shows answer + citation or queued state).
- Stats cards: answer rate, answered, queued.
- Top unanswered questions list.
- Human queue: each item with a suggested reply draft (built from the
  best sub-threshold chunk) and a reply box.
- Source manager: list + add URL + remove.
- On-chain facts card (live, labelled demo).
- Haunted digest card.

## Key decisions
- **Extractive answers, no LLM.** No paid APIs; the agent can only
  repeat what sources say, which enforces R1 by construction.
- **TF-IDF with a threshold.** Simple, deterministic, testable.
  Threshold tuned so GhostChain FAQ questions answer and off-topic
  questions queue.
- **node:sqlite.** Zero native dependencies; Node 24 built-in.
- **Demo chain reads** use public, well-known contracts (WBNB on BSC,
  WETH on Ethereum) as the "GhostChain demo contracts" so judges see
  live numbers; labelled clearly in UI and README.
