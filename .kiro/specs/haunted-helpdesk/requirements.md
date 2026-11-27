# Haunted Helpdesk — Requirements

Source spec: `specs/haunted-helpdesk/SPEC.md` (2026-11-24). Frankenstein
category, Kiroween 2026.

## R1 — Answer from team sources
- WHEN a community member asks a question, THE agent SHALL answer only
  from connected sources (docs, announcements, FAQ, on-chain reads).
- THE agent SHALL attach a citation (source name + pointer) to every
  answer.
- IF retrieval confidence is below `ANSWER_THRESHOLD`, THEN THE agent
  SHALL say it does not know and route the question to the human queue
  instead of guessing.
- THE agent SHALL never invent a contract address, date, or price.

## R2 — Discord bot
- THE bot SHALL reply in a support channel and in DMs using the same
  agent core as the web chat.
- WHEN no `DISCORD_TOKEN` is configured, THE app SHALL run in demo
  mode: the dashboard web chat is the chat surface, and the bot module
  logs that it is disabled.
- A real token SHALL drop in via env var with no code changes.

## R3 — On-chain awareness
- THE agent SHALL read live facts (total minted / total supply, token
  balances, block number) for configured contracts on BSC and Ethereum
  using viem read-only clients.
- THE agent SHALL never sign, send, or approve any transaction.
- Chain facts SHALL be includable in answers when a question asks
  about live state (e.g. "how many minted?").

## R4 — Dashboard
- THE dashboard SHALL show: answer rate, total questions, top
  unanswered questions, the human queue with one-click reply drafts,
  a source manager (add/remove sources), live on-chain facts, and the
  daily haunted digest.
- THE dashboard SHALL include a web chat panel so judges can ask the
  agent questions without Discord.

## R5 — Daily haunting
- THE app SHALL generate a daily "haunted digest": the spookiest
  unanswered question of the day plus a short stats summary.

## R6 — Demo data
- THE repo SHALL bundle a fictional project ("GhostChain") with docs,
  announcements, and FAQ so the full flow runs with zero credentials.
- Demo on-chain reads SHALL use public contracts/RPCs and be labelled
  as demo data in the UI.

## R7 — Kiro usage
- The build SHALL run under Kiro CLI: spec-driven workflow (this
  spec), steering docs, custom agents (researcher, support-agent,
  dashboard-builder), and hooks where the CLI supports them.
- BUILD-LOG.md SHALL honestly record what Kiro did vs. direct work.
