import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { StatusBadge } from '../lib.jsx';

// Brokers that require a government ID upload — shown with explicit instructions
// so the user can handle them by hand.
export default function ManualQueue({ onChanged }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  const load = () => api.submissions('manual_required').then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const markDone = async (brokerId) => {
    await api.updateSubmission(brokerId, { status: 'submitted' });
    load(); onChanged?.();
  };

  if (error) return <div className="text-red-700">Error: {error}</div>;
  if (!rows) return <div className="text-slate-500">Loading…</div>;

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold">Manual Queue</h2>
      <p className="mb-4 text-sm text-slate-600">
        These brokers require a photo ID or a phone call and can't be fully automated.
        Handle them yourself, then mark them as submitted.
        <strong> Tip: redact everything except your name and photo on any ID you upload.</strong>
      </p>

      {rows.length === 0 && (
        <div className="rounded border bg-white p-4 text-slate-500">
          Nothing in the manual queue. 🎉
        </div>
      )}

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.broker_id} className="rounded-lg border bg-white p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold">{r.broker_name}</h3>
                  <StatusBadge status={r.status} />
                </div>
                <a href={r.opt_out_url} target="_blank" rel="noreferrer"
                   className="text-sm text-blue-700 hover:underline">{r.opt_out_url}</a>
                <p className="mt-2 text-sm text-slate-600">{r.broker_notes}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Required: {r.required_fields.join(', ')}
                </p>
              </div>
              <button onClick={() => markDone(r.broker_id)}
                className="shrink-0 rounded bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700">
                Mark submitted
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
