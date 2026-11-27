# Haunted Helpdesk — Build Log (honest Kiro-usage record)

Build date: 2026-11-25 (IST). Builder: Muse (agent) driving
Kiro CLI 3.5.0 on a Linux VM, logged in with AWS Builder ID
(prasad.kalyanreddy@gmail.com). Project built Oct 30 – Dec 4 window;
this build ran 2026-11-25.

## How Kiro was driven

Kiro CLI was run non-interactively, one task per run:

```
kiro-cli chat --no-interactive --trust-all-tools --trust-workspace \
  --agent <agent> "<task prompt>"
```

A smoke test first confirmed the flow (Kiro created a test file in
~17s). Each build task below was a separate Kiro run with a
self-contained prompt naming exact files and acceptance criteria.
Results were verified after every run (files on disk, type checks,
tests, live server checks).

## Kiro features used

1. **Spec-driven development** — the build followed
   `.kiro/specs/haunted-helpdesk/` (requirements.md, design.md,
   tasks.md), derived from the pre-written `SPEC.md`. Tasks T1–T7
   were executed in order; Kiro checked tasks off as it finished.
2. **Steering docs** — `.kiro/steering/product.md` (product rules:
   never invent facts, cite everything, queue when unsure, read-only
   chain access), `tech.md` (stack + conventions), `structure.md`
   (layout, data model, API). Written by the human-side agent before
   the build; Kiro read them at the start of every run.
3. **Custom agents** — three workspace agents created with
   `kiro-cli agent create` and configured with prompts + file
   resources:
   - `researcher` — read-only fact-checking against spec/docs.
   - `support-agent` — built the server: scaffold, sources, agent
     core, on-chain reader, API, bot, digest, tests (T1–T5, T7).
   - `dashboard-builder` — built the Vite + React dashboard (T6).
4. **Hooks** — `.kiro/hooks/auto-test-on-save.json` (ask agent to run
   tests when server files change) and `auto-format-on-save.json`
   (run prettier on edited TS files), in the Kiro IDE hook format.
   Honest note: kiro-cli 3.5.0 has no hook subcommand and the hooks
   were not observed firing during non-interactive CLI runs; they are
   provided for IDE use. Tests were instead run explicitly (T7, T8).
5. **Kiro Crew** — not used. The CLI exposes `kiro-cli crew`, but the
   multi-agent coordination was done by the driving agent assigning
   one custom agent per task. Not claimed in the submission.

## Task-by-task record

| Task | Who | Result |
|---|---|---|
| Smoke test | Kiro (default agent) | Created hello.txt; flow confirmed |
| Steering + spec files | Direct (human-side agent) | product/tech/structure + requirements/design/tasks written before build |
| Agent configs | `kiro-cli agent create` + direct prompt/resource edits | 3 agents discovered by `agent list` |
| T1 Scaffold | Kiro (support-agent) | Workspaces, tsconfigs, config, node:sqlite DB layer, server entry |
| T2 Demo sources | Kiro (support-agent) | GhostChain docs/announcements/FAQ + source loader/chunker |
| T3 Agent core | Kiro (support-agent) | TF-IDF retrieval, extractive answer + citation, confidence gate, ask() service |
| T4 On-chain reader | Kiro (support-agent) | viem read-only facts (BSC + Ethereum), 30s cache |
| T5 API + bot + digest | Kiro (support-agent) | 9 REST endpoints, env-gated discord.js bot, haunted digest; also fixed pre-existing type-cast warnings (tsc clean) |
| T6 Dashboard | Kiro (dashboard-builder) | All dashboard files written; run was interrupted by a runtime restart before its final summary/check-off, but every file was on disk |
| T7 Tests | Kiro (support-agent) | 15 node:test tests (6 agent + 9 API), all green; found + fixed a chunker bug (heading-only chunks inflating TF-IDF scores) |
| npm install | Direct | 71 packages |
| Dashboard build fix | Direct | Added `dashboard/src/vite-env.d.ts` (missing vite/client types) after the interrupted T6 run |
| Static path fix | Direct | `server/src/index.ts` served `dashboard/dist` but Vite builds to `server/public`; corrected to `../public` |
| T8 Verify | Direct | `npm run build` clean; server run; live curl checks (below); dashboard screenshot |
| T9 Docs | Direct | README.md, this BUILD-LOG.md, SUBMISSION-DRAFT.md |

## Verification evidence (T8, 2026-11-25)

- `npm run build` — dashboard (34 modules) + server (tsc) clean.
- `npm test` — 15 pass, 0 fail.
- Live server on :8787:
  - "How do I mint a GhostChain Genesis NFT?" → answered, citation
    `ghostchain-docs — ghostchain-docs.md → How to Mint a Genesis NFT`,
    confidence 0.45.
  - "When does minting end?" → answered, "December 1, 2026 at 23:59
    UTC", confidence 0.38.
  - "Will GHOST 100x tomorrow?" → queued, confidence 0.025 (< 0.16).
  - "What is the total supply of GHOST?" → answered (100,000,000
    GHOST from docs) + live chain check appended.
  - `GET /api/onchain/facts` → live reads: BSC block 135695399
    (WBNB supply 1,562,327.7335), Ethereum block 26493712 (WETH
    supply 2,230,922.8988). Demo-labelled.
  - Stats, queue (with draft), digest, sources endpoints all correct.
  - Dashboard served at `/` and rendered (screenshot checked):
    chat panel, stats, queue, sources all live.
  - Bot log on boot: "Discord bot: demo mode — DISCORD_TOKEN not
    set." (by design; no token available).

## Pre-existing code disclosure

- The builder's own MCP servers (Taskmarket MCP server, Cloudflare
  Workers MCP server, both pre-existing open-source projects) were
  **not** used inside this app; they are disclosed here because the
  original plan considered them. No pre-existing application code was
  copied into Haunted Helpdesk; all app code was written during this
  build (by Kiro, per the table above).
- The concept spec (`specs/haunted-helpdesk/SPEC.md`) and build plan
  were drafted 2026-11-24, inside the Oct 30 – Dec 4 window.
