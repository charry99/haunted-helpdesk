# Haunted Helpdesk 👻

A haunted-themed AI support agent for small Web3 projects. Connect your
docs, announcements, and FAQ; the agent answers repeat community
questions instantly, cites the exact source for every answer, reads
live on-chain facts (read-only), and routes anything it cannot answer
with confidence to a human queue. A web dashboard shows answer rate,
top unanswered questions, the human queue, and a source manager.

**Kiroween 2026 entry — Frankenstein category.** Discord bot + web
dashboard + retrieval agent + on-chain reader, stitched into one app
and built with Kiro CLI (see `BUILD-LOG.md` for the honest record).

## Why it exists

Small Web3 teams drown in repeat support questions spread across
Discord, Telegram, and X DMs: mint status, claim eligibility, contract
addresses, listing dates. The answers already live in the team's docs
and old announcements — nobody on a 2-person team has time to answer
them twice. Haunted Helpdesk answers from those sources only, with
citations, and never invents an address, date, or price. Unsure
questions go to a human instead of getting a confident guess.

## Quick start (demo, zero credentials)

```bash
npm install
npm run build
npm start          # http://localhost:8787
```

Open the dashboard and ask the agent about the bundled fictional
project **GhostChain**:

- "How do I mint a GhostChain Genesis NFT?" → cited answer from the docs
- "When does minting end?" → cited answer (December 1, 2026)
- "What is the total supply of GHOST?" → cited answer + live chain check
- "Will GHOST 100x tomorrow?" → no source covers price predictions, so
  it lands in the human queue with a suggested draft

For development with hot reload:

```bash
npm run dev        # server (tsx watch) + dashboard (vite, /api proxied)
```

Tests (offline, built-in node:test):

```bash
npm test           # 15 tests: agent core + API smoke
```

## Configuration

Copy `.env.example` to `.env`. Everything is optional — demo mode
needs no variables at all.

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `8787` | Server port |
| `DB_PATH` | `./data/haunted.db` | SQLite database (queue + logs) |
| `BSC_RPC` | public BSC RPC | Read-only BNB Chain endpoint |
| `ETH_RPC` | public Ethereum RPC | Read-only Ethereum endpoint |
| `DISCORD_TOKEN` | — | Set to enable the Discord bot |
| `DISCORD_CHANNEL_ID` | — | Optional: limit guild replies to one channel |

### Discord bot

Without `DISCORD_TOKEN` the bot stays off and the dashboard web chat
is the demo surface. With a token, the bot answers in DMs and when
mentioned (or in `DISCORD_CHANNEL_ID`), using the same agent core.
No code changes needed — env var only.

## Architecture

```
demo-sources/            GhostChain docs, announcements, FAQ (markdown)
server/src/
  sources/loader.ts      load + chunk sources (files and URLs)
  agent/retrieval.ts     TF-IDF index, cosine scoring
  agent/answer.ts        extractive answer + citation, confidence gate
  agent/service.ts       ask(): retrieve → answer or queue; logs to DB
  onchain/reader.ts      viem read-only facts (BSC + Ethereum)
  db/db.ts               node:sqlite — sources, questions, replies
  api/routes.ts          REST API (ask, stats, queue, sources, facts, digest)
  bot/discord.ts         discord.js bot (env-gated)
  digest.ts              daily "haunted digest"
dashboard/src/           Vite + React: chat, stats, queue, sources,
                         on-chain card, digest card — haunted dark theme
```

Key design choices:

- **Extractive answers, no LLM.** The agent can only repeat what the
  sources say. That enforces "never invent facts" by construction and
  needs no paid APIs.
- **Confidence gate.** TF-IDF cosine below `ANSWER_THRESHOLD` (0.16)
  means "I don't know" + human queue, never a guess.
- **Read-only chain access.** viem public clients only. The agent
  never signs, sends, or approves anything.
- **Demo chain reads** use public, well-known contracts (WBNB on BSC,
  WETH on Ethereum) as the "GhostChain demo contracts" so judges see
  live numbers. They are labelled DEMO in the UI and API.
- **Zero native dependencies.** SQLite via Node's built-in
  `node:sqlite`.

## API

| Endpoint | Description |
|---|---|
| `POST /api/ask` | Ask a question → answered (with citation) or queued |
| `GET /api/stats` | Answer rate, totals, top unanswered |
| `GET /api/queue` | Human queue with suggested reply drafts |
| `POST /api/queue/:id/reply` | Send a human reply, close the item |
| `GET/POST/DELETE /api/sources` | Source manager (add by URL) |
| `GET /api/onchain/facts` | Live read-only chain facts (demo-labelled) |
| `GET /api/digest` | Today's haunted digest |

## Built with Kiro

This project was built with **Kiro CLI 3.5.0** using spec-driven
development: steering docs (`.kiro/steering/`), a spec
(`.kiro/specs/haunted-helpdesk/` — requirements, design, tasks),
three custom agents (researcher, support-agent, dashboard-builder),
and hooks (`.kiro/hooks/`). `BUILD-LOG.md` records exactly which
steps Kiro ran and which were done directly.

## License

MIT
