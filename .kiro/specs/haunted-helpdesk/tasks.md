# Haunted Helpdesk — Tasks

Build order. Each task is one Kiro CLI run unless noted.

- [x] T1 Scaffold: npm workspaces (server, dashboard), TypeScript
      configs, server entry, config, node:sqlite DB layer + schema.
- [x] T2 Demo sources: GhostChain docs, announcements, FAQ markdown;
      source loader + chunker.
- [x] T3 Agent core: TF-IDF retrieval, extractive answer composer with
      citations, confidence gate, ask() service + question logging.
- [x] T4 On-chain reader: viem read-only facts for BSC + Ethereum,
      demo contract config, facts endpoint data shape.
- [x] T5 API + bot + digest: Express routes, discord.js bot
      (env-gated, demo mode), haunted digest generator.
- [x] T6 Dashboard: Vite React app — chat, stats, queue, sources,
      on-chain card, digest card, haunted theme.
- [x] T7 Tests: node:test for retrieval/answering/queue routing and
      API smoke tests.
- [x] T8 Verify: install deps, build, run server, end-to-end checks
      (known question -> cited answer; unknown -> queue; stats move).
- [x] T9 Docs: README, BUILD-LOG.md, SUBMISSION-DRAFT.md.
