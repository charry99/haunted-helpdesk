export const PORT = parseInt(process.env.PORT ?? '8787', 10);

/** Minimum TF-IDF cosine similarity score to return an answer vs queuing. */
export const ANSWER_THRESHOLD = 0.16;

export const DB_PATH = process.env.DB_PATH ?? './data/haunted.db';

export const BSC_RPC =
  process.env.BSC_RPC ?? 'https://bsc-dataseed.bnbchain.org';

export const ETH_RPC =
  process.env.ETH_RPC ?? 'https://ethereum-rpc.publicnode.com';

/** Undefined when DISCORD_TOKEN is not set → demo mode (web chat only). */
export const DISCORD_TOKEN: string | undefined = process.env.DISCORD_TOKEN;

export const DISCORD_CHANNEL_ID: string | undefined =
  process.env.DISCORD_CHANNEL_ID;

export interface DemoContract {
  chain: 'bsc' | 'ethereum';
  label: string;
  address: `0x${string}`;
}

export const DEMO_CONTRACTS: DemoContract[] = [
  {
    chain: 'bsc',
    label: 'GhostChain demo token (WBNB stand-in)',
    address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c',
  },
  {
    chain: 'ethereum',
    label: 'GhostChain demo token (WETH stand-in)',
    address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2',
  },
];
