# GhostChain Documentation

## Overview

GhostChain is a community-driven Web3 project that combines a fungible
token (GHOST), a Genesis NFT collection, and a staking protocol. It runs
on BNB Chain (BSC, chain ID 56) and Ethereum (chain ID 1). The project is
designed to let early community members earn yield through staking while
celebrating Web3 culture with a haunted aesthetic.

> **Demo notice:** All contract addresses and on-chain figures in this
> documentation are fictional demo values for the Haunted Helpdesk
> demonstration. Do not send real funds to these addresses.

---

## GHOST Token

### Contract Address (Demo)

The GHOST token contract address is
`0x000000000000000000000000000000000000dEaD` (demo/burn address — labelled
as demo data; not a real deployable contract).

### Token Supply

- **Total supply:** 100,000,000 GHOST (one hundred million).
- Tokens are fixed-supply; no additional minting is possible after
  the genesis allocation.

### Token Distribution

| Allocation        | Percentage | Amount          |
|-------------------|-----------|-----------------|
| Community rewards | 40 %       | 40,000,000 GHOST |
| Staking rewards   | 30 %       | 30,000,000 GHOST |
| Team (3-yr vest)  | 15 %       | 15,000,000 GHOST |
| Treasury          | 10 %       | 10,000,000 GHOST |
| Liquidity seed    | 5 %        | 5,000,000 GHOST  |

### Supported Networks

GHOST is bridgeable between BNB Chain and Ethereum. The canonical
(primary) deployment is on BNB Chain; the Ethereum deployment is a
wrapped mirror maintained by the GhostChain bridge.

---

## GhostChain Genesis NFT

### What Is the Genesis NFT?

The GhostChain Genesis NFT is a collection of 3,333 unique ghost-themed
artwork pieces minted on BNB Chain. Each Genesis NFT grants the holder
boosted staking rewards (1.25× multiplier) and future governance voting
rights.

### Minting Details

- **Collection size:** 3,333 NFTs total.
- **Mint price:** Free (zero cost beyond gas).
- **Limit per wallet:** 1 NFT per wallet address.
- **Mint window opens:** November 1, 2026 (00:00 UTC).
- **Mint window closes:** December 1, 2026 (23:59 UTC).
- **Network:** BNB Chain only for minting; NFTs are non-transferable
  cross-chain.

### How to Mint a Genesis NFT

1. Visit [ghostchain.example/mint](https://ghostchain.example/mint).
2. Connect your BNB Chain-compatible wallet (MetaMask, Trust Wallet, etc.).
3. Click **"Summon Your Ghost"**.
4. Approve the transaction (gas only — no mint fee).
5. Your Genesis NFT appears in your wallet within one block confirmation
   (approximately 3 seconds on BNB Chain).

Each wallet may mint exactly one NFT. Attempting to mint a second from
the same address will be rejected by the smart contract.

### NFT Contract Address (Demo)

NFT contract: `0x000000000000000000000000000000000000bEEF`
(demo value; labelled as demo data).

---

## Staking

### How Staking Works

GhostChain staking lets GHOST token holders lock their tokens in the
staking contract to earn yield. Staking operates as follows:

- **Supported token:** GHOST only.
- **Lock period:** 7 days minimum. Tokens cannot be withdrawn before
  the lock period expires.
- **APY (Demo rate):** 12 % annually (demo figure; actual rate is
  subject to on-chain governance votes).
- **Rewards token:** Rewards are paid in GHOST.
- **Compounding:** Rewards do not auto-compound; holders must manually
  claim and re-stake.

### How to Stake

1. Hold GHOST tokens in a BNB Chain wallet.
2. Visit [ghostchain.example/stake](https://ghostchain.example/stake).
3. Connect your wallet.
4. Enter the amount of GHOST to stake and click **"Lock Into the Void"**.
5. Approve the token allowance transaction, then confirm the stake
   transaction.
6. Rewards begin accruing immediately after the transaction confirms.

### How to Unstake

1. Wait until your 7-day lock period has expired.
2. Visit [ghostchain.example/stake](https://ghostchain.example/stake).
3. Click **"Reclaim From the Void"**.
4. Confirm the withdrawal transaction.

Attempting to unstake before 7 days will be rejected by the contract.
There is no early-exit penalty mechanism; early exit is simply blocked.

### Staking Contract Address (Demo)

Staking contract: `0x000000000000000000000000000000000000CAFE`
(demo value; labelled as demo data).

---

## Supported Networks

| Network    | Chain ID | Use Case                        |
|------------|----------|---------------------------------|
| BNB Chain  | 56       | GHOST token, Genesis NFT, staking |
| Ethereum   | 1        | Wrapped GHOST mirror (bridge)   |

Gas fees on BNB Chain are significantly lower than on Ethereum. All
primary GhostChain activities (minting, staking) happen on BNB Chain.

---

## Official Links

- **Website:** [ghostchain.example](https://ghostchain.example)
- **Mint page:** [ghostchain.example/mint](https://ghostchain.example/mint)
- **Staking page:** [ghostchain.example/stake](https://ghostchain.example/stake)
- **X (Twitter):** [@GhostChainDemo](https://x.com/GhostChainDemo)
- **Discord:** [discord.gg/ghostchain-placeholder](https://discord.gg/ghostchain-placeholder)
- **GitHub:** [github.com/ghostchain-demo](https://github.com/ghostchain-demo)

For support, ask in the **#help** channel on Discord or use the
Haunted Helpdesk web chat.

---

## Security and Audits

GhostChain contracts are demo/fictional and have not been audited.
In a real project, audit reports would be linked here. Never interact
with any contract claiming to be GhostChain without verifying the
address against the official documentation.
