---
inclusion: always
---

# Haunted Helpdesk — Product Steering

## What this is
Haunted Helpdesk is a haunted-themed AI support agent for small Web3
projects (2–10 person teams). A team connects its docs, announcements,
FAQ, and contract addresses. The agent answers repeat community
questions instantly, cites the exact source for every answer, reads
live on-chain facts (read-only), and routes anything it cannot answer
with confidence to a human queue. A web dashboard shows answer rate,
top unanswered questions, the human queue, and a source manager.

This is the Kiroween 2026 entry (Frankenstein category): Discord bot +
web dashboard + retrieval agent + on-chain reader stitched into one app.

## Non-negotiable product rules
1. **Never invent facts.** The agent answers ONLY from connected
   sources (docs, announcements, FAQ, on-chain reads). It must never
   make up a contract address, date, price, or eligibility rule.
2. **Every answer carries a citation** — source name plus a pointer
   (file/section or URL).
3. **Unsure means queue, not guess.** If retrieval confidence is below
   threshold, the question goes to the human queue with full context.
4. **Read-only chain access.** The agent reads chain state with viem.
   It never signs, sends, approves, or moves anything.
5. **Demo-first.** The bundled demo project is the fictional
   "GhostChain". Judges must be able to run everything with no real
   credentials. The Discord bot runs in simulated mode (web chat)
   when no DISCORD_TOKEN is set; a real token drops in via env var.

## Users
- Web3 founders / community managers drowning in repeat support DMs.
- Their community members, who ask the questions.

## Tone
Spooky but functional. Ghost/haunting flavor in copy and visuals;
never at the expense of a correct, cited answer.
