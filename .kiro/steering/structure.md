---
inclusion: always
---

# Haunted Helpdesk — Structure Steering

## Layout
```
haunted-helpdesk/
  .kiro/                  Kiro steering, specs, agents, hooks
  demo-sources/           GhostChain demo docs (markdown)
    ghostchain-docs.md
    ghostchain-announcements.md
    ghostchain-faq.md
  server/
    src/
      index.ts            entry: builds app, starts bot if token set
      config.ts           env + constants (threshold, ports, RPCs)
      db/db.ts            node:sqlite setup + schema + queries
      sources/loader.ts   load + chunk demo sources; fetch URL sources
      agent/retrieval.ts  TF-IDF index + search
      agent/answer.ts     answer composer (extractive + citation)
      agent/service.ts    ask() orchestration: retrieve -> answer|queue
      onchain/reader.ts   viem read-only facts (BSC + Ethereum)
      api/routes.ts       Express routes
      bot/discord.ts      discord.js bot (env-gated)
      digest.ts           daily haunted digest generator
    test/                 node:test suites
  dashboard/
    src/
      main.tsx, App.tsx
      components/         ChatPanel, StatsCards, QueuePanel,
                          SourceManager, OnchainCard, DigestCard
      api.ts              fetch wrappers
      styles.css          haunted theme
  package.json            workspaces: server + dashboard
  README.md, BUILD-LOG.md, SUBMISSION-DRAFT.md
```

## Data model (SQLite)
- `sources(id, name, kind, location, created_at)` — kind: file|url.
- `questions(id, text, asked_at, status, answer, citation,
  confidence, channel)` — status: answered|queued|replied.
- `queue_replies(id, question_id, draft, sent_at)` — human replies.

## API
- `POST /api/ask { question, channel? }` -> `{ status, answer?,
  citation?, confidence, questionId }`
- `GET /api/stats` -> answer rate, totals, top unanswered
- `GET /api/queue` -> queued questions with drafts
- `POST /api/queue/:id/reply { text }` -> mark replied
- `GET/POST/DELETE /api/sources`
- `GET /api/onchain/facts` -> live read-only chain facts
- `GET /api/digest` -> today's haunted digest

## Rules for new code
- New server features go in the matching `server/src/` folder; new
  dashboard UI goes in `dashboard/src/components/`.
- Anything user-facing must work in demo mode with zero env vars set.
