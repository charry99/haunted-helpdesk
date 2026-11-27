/**
 * dashboard/src/api.ts
 *
 * Typed fetch wrappers for every Haunted Helpdesk API endpoint.
 * Base path is /api (relative), so this works both behind the Vite
 * dev-server proxy and when served directly from Express in production.
 */

const BASE = '/api';

// ---------------------------------------------------------------------------
// Shared helper
// ---------------------------------------------------------------------------

async function apiFetch<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = (await res.json()) as T | { error: string };
  if (!res.ok) {
    const msg = (json as { error: string }).error ?? `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return json as T;
}

// ---------------------------------------------------------------------------
// Types (mirroring the server shapes)
// ---------------------------------------------------------------------------

export interface AskResult {
  status: 'answered' | 'queued';
  answer?: string;
  citation?: string;
  confidence: number;
  questionId: number;
}

export interface StatsResult {
  total: number;
  answered: number;
  queued: number;
  answerRate: number;
  topUnanswered: Array<{ text: string; count: number }>;
}

export interface QueueItem {
  id: number;
  text: string;
  asked_at: string;
  status: 'queued' | 'replied';
  confidence?: number | null;
  channel?: string | null;
  draft?: string | null;
}

export interface SourceItem {
  id: number;
  name: string;
  kind: 'file' | 'url';
  location: string;
  created_at: string;
}

export interface ChainFact {
  chain: string;
  label: string;
  address: string;
  blockNumber: string;
  name?: string;
  symbol?: string;
  totalSupply?: string;
  demo: true;
  error?: string;
}

export interface DigestResult {
  date: string;
  spookiestQuestion: string | null;
  summary: string;
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export function ask(question: string, channel?: string): Promise<AskResult> {
  return apiFetch<AskResult>('/ask', {
    method: 'POST',
    body: JSON.stringify({ question, channel }),
  });
}

export function getStats(): Promise<StatsResult> {
  return apiFetch<StatsResult>('/stats');
}

export function getQueue(): Promise<QueueItem[]> {
  return apiFetch<QueueItem[]>('/queue');
}

export function replyToQueue(id: number, text: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/queue/${id}/reply`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export function getSources(): Promise<SourceItem[]> {
  return apiFetch<SourceItem[]>('/sources');
}

export function addSource(
  name: string,
  url: string,
): Promise<{ ok: boolean; chunks: number }> {
  return apiFetch<{ ok: boolean; chunks: number }>('/sources', {
    method: 'POST',
    body: JSON.stringify({ name, url }),
  });
}

export function deleteSource(id: number): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/sources/${id}`, { method: 'DELETE' });
}

export function getOnchainFacts(): Promise<ChainFact[]> {
  return apiFetch<ChainFact[]>('/onchain/facts');
}

export function getDigest(): Promise<DigestResult> {
  return apiFetch<DigestResult>('/digest');
}
