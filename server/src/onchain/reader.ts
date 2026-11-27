/**
 * server/src/onchain/reader.ts
 *
 * Read-only on-chain facts via viem public clients.
 * Never a wallet client, never a private key, never a signer.
 *
 * Results are cached for 30 seconds so repeated dashboard polls do not
 * hammer the public RPC endpoints.
 */

import {
  createPublicClient,
  http,
  formatUnits,
  type PublicClient,
  type Chain,
} from 'viem';
import { bsc, mainnet } from 'viem/chains';

import { DEMO_CONTRACTS, BSC_RPC, ETH_RPC, type DemoContract } from '../config.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ChainFact {
  chain: string;
  label: string;
  address: string;
  blockNumber: string;
  name?: string;
  symbol?: string;
  totalSupply?: string;
  /** Always true — these are GhostChain demo reads, labelled for the UI. */
  demo: true;
  /** Set when a read failed; the other fields may be partial. */
  error?: string;
}

// ---------------------------------------------------------------------------
// Minimal ERC-20 ABI (name, symbol, decimals, totalSupply)
// ---------------------------------------------------------------------------

const ERC20_ABI = [
  {
    type: 'function',
    name: 'name',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'string' }],
  },
  {
    type: 'function',
    name: 'symbol',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'string' }],
  },
  {
    type: 'function',
    name: 'decimals',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint8' }],
  },
  {
    type: 'function',
    name: 'totalSupply',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }],
  },
] as const;

// ---------------------------------------------------------------------------
// Client factory
// ---------------------------------------------------------------------------

const READ_TIMEOUT_MS = 10_000;

function makeClient(contract: DemoContract): PublicClient {
  const chainDef: Chain = contract.chain === 'bsc' ? bsc : mainnet;
  const rpcUrl = contract.chain === 'bsc' ? BSC_RPC : ETH_RPC;

  return createPublicClient({
    chain: chainDef,
    transport: http(rpcUrl, { timeout: READ_TIMEOUT_MS }),
  }) as PublicClient;
}

// ---------------------------------------------------------------------------
// Individual contract reader
// ---------------------------------------------------------------------------

/** Race a promise against a 10-second timeout. */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout after ${ms}ms reading ${label}`)), ms),
    ),
  ]);
}

async function readContractFact(contract: DemoContract): Promise<ChainFact> {
  const base: ChainFact = {
    chain: contract.chain,
    label: contract.label,
    address: contract.address,
    blockNumber: 'unknown',
    demo: true,
  };

  const client = makeClient(contract);

  try {
    // Block number
    const rawBlock = await withTimeout(
      client.getBlockNumber(),
      READ_TIMEOUT_MS,
      `blockNumber(${contract.chain})`,
    );
    base.blockNumber = rawBlock.toString();
  } catch (err) {
    base.error = err instanceof Error ? err.message : String(err);
    return base;
  }

  // ERC-20 reads — each wrapped individually so a single failure degrades
  // gracefully rather than dropping the whole fact.

  let decimals = 18;

  try {
    decimals = await withTimeout(
      client.readContract({
        address: contract.address,
        abi: ERC20_ABI,
        functionName: 'decimals',
      }) as Promise<number>,
      READ_TIMEOUT_MS,
      `decimals(${contract.address})`,
    );
  } catch {
    // fall back to 18
  }

  try {
    base.name = (await withTimeout(
      client.readContract({
        address: contract.address,
        abi: ERC20_ABI,
        functionName: 'name',
      }) as Promise<string>,
      READ_TIMEOUT_MS,
      `name(${contract.address})`,
    ));
  } catch {
    // leave undefined
  }

  try {
    base.symbol = (await withTimeout(
      client.readContract({
        address: contract.address,
        abi: ERC20_ABI,
        functionName: 'symbol',
      }) as Promise<string>,
      READ_TIMEOUT_MS,
      `symbol(${contract.address})`,
    ));
  } catch {
    // leave undefined
  }

  try {
    const raw = await withTimeout(
      client.readContract({
        address: contract.address,
        abi: ERC20_ABI,
        functionName: 'totalSupply',
      }) as Promise<bigint>,
      READ_TIMEOUT_MS,
      `totalSupply(${contract.address})`,
    );
    // Format with commas for readability
    const formatted = parseFloat(formatUnits(raw, decimals)).toLocaleString('en-US', {
      maximumFractionDigits: 4,
    });
    base.totalSupply = `${formatted} ${base.symbol ?? ''}`.trim();
  } catch {
    // leave undefined
  }

  return base;
}

// ---------------------------------------------------------------------------
// 30-second module-level cache
// ---------------------------------------------------------------------------

const CACHE_TTL_MS = 30_000;

let cachedFacts: ChainFact[] | null = null;
let cacheExpiry = 0;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Read live facts for all DEMO_CONTRACTS.  Results are cached for 30 s.
 * Individual read failures are caught and surfaced as `ChainFact.error`
 * rather than thrown.
 */
export async function getChainFacts(): Promise<ChainFact[]> {
  const now = Date.now();
  if (cachedFacts && now < cacheExpiry) {
    return cachedFacts;
  }

  const facts = await Promise.all(DEMO_CONTRACTS.map(readContractFact));
  cachedFacts = facts;
  cacheExpiry = now + CACHE_TTL_MS;
  return facts;
}

/**
 * Returns a one-or-two-line human-readable summary of the latest chain facts,
 * suitable for appending to an answer when a question asks about live state.
 * Returns null when every read failed so callers can skip the chain section.
 */
export async function chainFactsSummary(): Promise<string | null> {
  const facts = await getChainFacts();

  const lines = facts
    .filter((f) => !f.error || f.blockNumber !== 'unknown')
    .map((f) => {
      const blockPart = `${capitalise(f.chain)} block ${f.blockNumber}`;
      if (f.totalSupply) {
        return `${blockPart}; ${f.label} total supply ${f.totalSupply}.`;
      }
      if (f.name) {
        return `${blockPart}; ${f.label} (${f.name}).`;
      }
      return `${blockPart}.`;
    });

  return lines.length > 0 ? lines.join(' ') : null;
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
