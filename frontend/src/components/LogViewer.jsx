import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import { StatusBadge } from '../lib.jsx';

export default function LogViewer() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.logs().then(setRows).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="text-red-700">Error: {error}</div>;
  if (!rows) return <div className="text-slate-500">Loading…</div>;

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">Activity Log</h2>
      {rows.length === 0 && (
        <div className="rounded border bg-white p-4 text-slate-500">
          No activity yet. Status changes you make will appear here.
        </div>
      )}
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Broker</th>
                <th className="px-3 py-2">Change</th>
                <th className="px-3 py-2">By</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2 text-slate-500">
                    {new Date(r.timestamp).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 font-medium">{r.broker_name}</td>
                  <td className="px-3 py-2">
                    <span className="text-slate-400">{r.old_status || 'new'}</span>
                    <span className="mx-1">→</span>
                    <StatusBadge status={r.new_status} />
                  </td>
                  <td className="px-3 py-2 text-slate-500">{r.triggered_by}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
