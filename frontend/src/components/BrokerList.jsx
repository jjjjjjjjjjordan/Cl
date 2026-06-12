import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { StatusBadge, STATUS_OPTIONS, STATUS_LABELS, difficultyClasses, fmtDate } from '../lib.jsx';

export default function BrokerList({ onChanged }) {
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = () => api.submissions().then(setRows).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    return rows.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (q && !r.broker_name.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [rows, filter, q]);

  if (error) return <div className="text-red-700">Error: {error}</div>;
  if (!rows) return <div className="text-slate-500">Loading…</div>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold">Broker List</h2>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search brokers…"
          className="rounded border border-slate-300 px-2 py-1 text-sm"
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded border border-slate-300 px-2 py-1 text-sm"
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <span className="text-sm text-slate-500">{filtered.length} shown</span>
      </div>

      <div className="overflow-x-auto rounded-lg border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-3 py-2">Broker</th>
              <th className="px-3 py-2">Method</th>
              <th className="px-3 py-2">Difficulty</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Submitted</th>
              <th className="px-3 py-2">Next check</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.broker_id} className="border-t">
                <td className="px-3 py-2">
                  <a href={r.opt_out_url} target="_blank" rel="noreferrer"
                     className="font-medium text-blue-700 hover:underline">
                    {r.broker_name}
                  </a>
                  {r.captcha && <span title="Has CAPTCHA" className="ml-1">🔒</span>}
                  {r.requires_id && <span title="Requires photo ID" className="ml-1">🪪</span>}
                </td>
                <td className="px-3 py-2 capitalize">{r.method}</td>
                <td className={`px-3 py-2 capitalize ${difficultyClasses(r.difficulty)}`}>{r.difficulty}</td>
                <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                <td className="px-3 py-2 text-slate-500">{fmtDate(r.submitted_at)}</td>
                <td className="px-3 py-2 text-slate-500">{fmtDate(r.next_check_date)}</td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => setEditing(r)}
                    className="rounded bg-slate-800 px-2 py-1 text-xs text-white hover:bg-slate-700">
                    Update
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <EditModal
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); load(); onChanged?.(); }}
        />
      )}
    </div>
  );
}

function EditModal({ row, onClose, onSaved }) {
  const [status, setStatus] = useState(row.status);
  const [listingUrl, setListingUrl] = useState(row.listing_url || '');
  const [notes, setNotes] = useState(row.notes || '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState(null);

  const save = async () => {
    setSaving(true); setErr(null);
    try {
      await api.updateSubmission(row.broker_id, { status, listing_url: listingUrl, notes });
      onSaved();
    } catch (e) {
      setErr(e.message); setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-1 text-lg font-semibold">{row.broker_name}</h3>
        <a href={row.opt_out_url} target="_blank" rel="noreferrer"
           className="text-sm text-blue-700 hover:underline">{row.opt_out_url}</a>
        {row.broker_notes && <p className="mt-2 text-sm text-slate-600">{row.broker_notes}</p>}
        <p className="mt-2 text-xs text-slate-500">
          Needs: {row.required_fields.join(', ') || 'n/a'}
        </p>

        <label className="mt-4 block text-sm font-medium">Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm">
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>

        <label className="mt-3 block text-sm font-medium">Listing URL</label>
        <input value={listingUrl} onChange={(e) => setListingUrl(e.target.value)}
          placeholder="Paste your profile URL on this broker"
          className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />

        <label className="mt-3 block text-sm font-medium">Notes</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3}
          className="mt-1 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />

        {err && <p className="mt-2 text-sm text-red-700">{err}</p>}

        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="rounded px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100">Cancel</button>
          <button onClick={save} disabled={saving}
            className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
