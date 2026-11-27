import { useEffect, useState, useCallback } from 'react';
import {
  getStats,
  getQueue,
  getSources,
  getOnchainFacts,
  getDigest,
  type StatsResult,
  type QueueItem,
  type SourceItem,
  type ChainFact,
  type DigestResult,
} from './api.ts';

import { ChatPanel } from './components/ChatPanel.tsx';
import { StatsCards } from './components/StatsCards.tsx';
import { QueuePanel } from './components/QueuePanel.tsx';
import { SourceManager } from './components/SourceManager.tsx';
import { OnchainCard } from './components/OnchainCard.tsx';
import { DigestCard } from './components/DigestCard.tsx';

const POLL_INTERVAL_MS = 10_000;

export default function App() {
  const [stats, setStats] = useState<StatsResult | null>(null);
  const [statsErr, setStatsErr] = useState<string | null>(null);

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [queueErr, setQueueErr] = useState<string | null>(null);

  const [sources, setSources] = useState<SourceItem[]>([]);
  const [sourcesErr, setSourcesErr] = useState<string | null>(null);

  const [facts, setFacts] = useState<ChainFact[]>([]);
  const [factsErr, setFactsErr] = useState<string | null>(null);

  const [digest, setDigest] = useState<DigestResult | null>(null);
  const [digestErr, setDigestErr] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setStats(await getStats());
      setStatsErr(null);
    } catch (e) {
      setStatsErr(e instanceof Error ? e.message : 'Stats unavailable');
    }
  }, []);

  const fetchQueue = useCallback(async () => {
    try {
      setQueue(await getQueue());
      setQueueErr(null);
    } catch (e) {
      setQueueErr(e instanceof Error ? e.message : 'Queue unavailable');
    }
  }, []);

  const fetchSources = useCallback(async () => {
    try {
      setSources(await getSources());
      setSourcesErr(null);
    } catch (e) {
      setSourcesErr(e instanceof Error ? e.message : 'Sources unavailable');
    }
  }, []);

  const fetchFacts = useCallback(async () => {
    try {
      setFacts(await getOnchainFacts());
      setFactsErr(null);
    } catch (e) {
      setFactsErr(e instanceof Error ? e.message : 'Chain facts unavailable');
    }
  }, []);

  const fetchDigest = useCallback(async () => {
    try {
      setDigest(await getDigest());
      setDigestErr(null);
    } catch (e) {
      setDigestErr(e instanceof Error ? e.message : 'Digest unavailable');
    }
  }, []);

  // Initial load — all in parallel.
  useEffect(() => {
    void fetchStats();
    void fetchQueue();
    void fetchSources();
    void fetchFacts();
    void fetchDigest();
  }, [fetchStats, fetchQueue, fetchSources, fetchFacts, fetchDigest]);

  // Poll stats + queue every 10 s.
  useEffect(() => {
    const timer = setInterval(() => {
      void fetchStats();
      void fetchQueue();
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [fetchStats, fetchQueue]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-title-group">
            <span className="app-ghost">👻</span>
            <h1 className="app-title">Haunted Helpdesk</h1>
          </div>
          <span className="project-badge">GhostChain demo project</span>
        </div>
      </header>

      <main className="app-main">
        {/* Top row: chat + stats */}
        <div className="grid-top">
          <ChatPanel />
          <StatsCards stats={stats} error={statsErr} />
        </div>

        {/* Middle row: queue + sources */}
        <div className="grid-mid">
          <QueuePanel
            items={queue}
            error={queueErr}
            onRefresh={() => {
              void fetchQueue();
              void fetchStats();
            }}
          />
          <SourceManager
            sources={sources}
            error={sourcesErr}
            onRefresh={() => void fetchSources()}
          />
        </div>

        {/* Bottom row: on-chain + digest */}
        <div className="grid-bot">
          <OnchainCard
            facts={facts}
            error={factsErr}
            onRefresh={() => void fetchFacts()}
          />
          <DigestCard digest={digest} error={digestErr} />
        </div>
      </main>

      <footer className="app-footer">
        <span>Haunted Helpdesk · Kiroween 2026 · Frankenstein category</span>
        <span className="footer-demo-note">All data is demo data</span>
      </footer>
    </div>
  );
}
