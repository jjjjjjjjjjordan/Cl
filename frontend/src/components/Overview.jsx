import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import LinkChecker from './LinkChecker.jsx';

const CARDS = [
  { key: 'total_brokers', label: 'Total brokers', color: 'bg-slate-800' },
  { key: 'contacted', label: 'Contacted', color: 'bg-blue-600' },
  { key: 'confirmed', label: 'Confirmed removed', color: 'bg-green-600' },
  { key: 'pending', label: 'Pending', color: 'bg-slate-500' },
  { key: 'manual_required', label: 'Manual action needed', color: 'bg-amber-600', tab: 'manual' },
  { key: 'reappeared', label: 'Reappeared', color: 'bg-red-600' },
  { key: 'due_for_recheck', label: 'Due for recheck', color: 'bg-purple-600' },
];

export default function Overview({ onJump }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.stats().then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) return <Error msg={error} />;
  if (!stats) return <Loading />;

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Overview</h2>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {CARDS.map((c) => (
          <button
            key={c.key}
            onClick={() => c.tab && onJump?.(c.tab)}
            className={`rounded-lg ${c.color} p-4 text-left text-white shadow ${
              c.tab ? 'cursor-pointer hover:opacity-90' : 'cursor-default'
            }`}
          >
            <div className="text-3xl font-bold">{stats[c.key] ?? 0}</div>
            <div className="text-sm opacity-90">{c.label}</div>
          </button>
        ))}
      </div>

      <div className="mt-8 rounded-lg border bg-white p-4 text-sm text-slate-600">
        <h3 className="mb-2 font-semibold text-slate-800">How to use this (Phase 1)</h3>
        <ol className="ml-5 list-decimal space-y-1">
          <li>Open the <strong>Broker List</strong> tab.</li>
          <li>For each broker, open its opt-out link and submit your request.</li>
          <li>Use the <strong>Email Templates</strong> tab for email/letter brokers.</li>
          <li>Mark each broker's status as you go (Submitted → Confirmed).</li>
          <li>Handle <strong>Manual Queue</strong> brokers (they need a photo ID).</li>
        </ol>
      </div>

      <LinkChecker />
    </div>
  );
}

function Loading() {
  return <div className="text-slate-500">Loading…</div>;
}
function Error({ msg }) {
  return (
    <div className="rounded border border-red-300 bg-red-50 p-3 text-red-800">
      Could not reach the backend: {msg}
    </div>
  );
}
