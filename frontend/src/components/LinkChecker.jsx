import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';

const LEVEL_ORDER = { error: 0, warning: 1, ok: 2 };
const LEVEL_STYLE = {
  ok: 'bg-green-100 text-green-800 border-green-300',
  warning: 'bg-amber-100 text-amber-800 border-amber-300',
  error: 'bg-red-100 text-red-800 border-red-300',
};

const COLUMNS = [
  { key: 'broker_name', label: 'Broker' },
  { key: 'url', label: 'URL checked' },
  { key: 'status', label: 'Status' },
  { key: 'level', label: 'Flag' },
];

export default function LinkChecker() {
  const [state, setState] = useState(null);
  const [error, setError] = useState(null);
  // Default sort floats errors, then warnings, to the top.
  const [sort, setSort] = useState({ key: 'level', dir: 'asc' });
  const pollRef = useRef(null);

  const load = async () => {
    try {
      const s = await api.linkCheck();
      setState(s);
      return s;
    } catch (e) {
      setError(e.message);
      return null;
    }
  };

  useEffect(() => {
    load();
    return () => clearInterval(pollRef.current);
  }, []);

  const running = state?.status === 'running';

  const start = async () => {
    setError(null);
    try {
      await api.runLinkCheck();
      setState((s) => ({ ...(s || {}), status: 'running', progress: { done: 0, total: 0 } }));
      clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        const s = await load();
        if (s && s.status !== 'running') clearInterval(pollRef.current);
      }, 2000);
    } catch (e) {
      setError(e.message);
    }
  };

  const report = state?.report;
  const rows = report?.results || [];

  const sorted = useMemo(() => {
    const copy = [...rows];
    const { key, dir } = sort;
    const mul = dir === 'asc' ? 1 : -1;
    copy.sort((a, b) => {
      let av;
      let bv;
      if (key === 'level') {
        av = LEVEL_ORDER[a.level];
        bv = LEVEL_ORDER[b.level];
      } else if (key === 'status') {
        av = a.status ?? -1;
        bv = b.status ?? -1;
      } else {
        av = (a[key] || '').toString().toLowerCase();
        bv = (b[key] || '').toString().toLowerCase();
      }
      if (av < bv) return -1 * mul;
      if (av > bv) return 1 * mul;
      // Stable tiebreak: severity then broker name.
      return (
        LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] ||
        a.broker_name.localeCompare(b.broker_name)
      );
    });
    return copy;
  }, [rows, sort]);

  const toggleSort = (key) =>
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' },
    );

  const arrow = (key) => (sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '');

  return (
    <div className="mt-8 rounded-lg border bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-semibold text-slate-800">Broker link health</h3>
        <button
          onClick={start}
          disabled={running}
          className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {running ? 'Checking…' : 'Check broker links'}
        </button>
        {running && (
          <span className="text-sm text-slate-500">
            {state.progress?.done || 0}/{state.progress?.total || '…'} checked
          </span>
        )}
        {!running && report && (
          <span className="text-sm text-slate-500">
            <Pill level="error">{report.summary.error} error</Pill>{' '}
            <Pill level="warning">{report.summary.warning} warning</Pill>{' '}
            <Pill level="ok">{report.summary.ok} ok</Pill>{' '}
            <span className="ml-1 text-slate-400">
              · checked {new Date(report.generated_at).toLocaleString()}
            </span>
          </span>
        )}
      </div>

      <p className="mt-1 text-sm text-slate-600">
        Verifies every broker's opt-out and search URL still works. 403/429 are
        flagged as “may be working” because some sites block automated traffic.
      </p>

      {error && <p className="mt-2 text-sm text-red-700">Error: {error}</p>}
      {state?.status === 'error' && (
        <p className="mt-2 text-sm text-red-700">Last run failed: {state.error}</p>
      )}

      {sorted.length > 0 && (
        <div className="mt-3 max-h-[28rem] overflow-auto rounded border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-slate-50 text-left text-slate-500">
              <tr>
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    onClick={() => toggleSort(c.key)}
                    className="cursor-pointer select-none px-3 py-2 hover:text-slate-800"
                  >
                    {c.label}
                    {arrow(c.key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((r, i) => (
                <tr key={`${r.broker_id}-${r.url_type}-${i}`} className="border-t align-top">
                  <td className="px-3 py-2 font-medium">
                    {r.broker_name}
                    <span className="ml-1 text-xs text-slate-400">({r.url_type.replace('_url', '')})</span>
                  </td>
                  <td className="px-3 py-2">
                    <a href={r.url} target="_blank" rel="noreferrer" className="text-blue-700 hover:underline break-all">
                      {r.url}
                    </a>
                    {r.final_url && r.final_url !== r.url && (
                      <div className="text-xs text-slate-400 break-all">→ {r.final_url}</div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{r.status ?? '—'}</td>
                  <td className="px-3 py-2">
                    <Pill level={r.level}>{r.flag}</Pill>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!report && !running && (
        <p className="mt-3 text-sm text-slate-400">
          No report yet — click “Check broker links” to run one.
        </p>
      )}
    </div>
  );
}

function Pill({ level, children }) {
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${LEVEL_STYLE[level]}`}>
      {children}
    </span>
  );
}
