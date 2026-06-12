import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

const JURISDICTIONS = [
  { id: 'ccpa', label: 'CCPA (California, US)' },
  { id: 'gdpr', label: 'GDPR (EU)' },
  { id: 'generic', label: 'Generic (anywhere)' },
];

export default function Templates() {
  const [jurisdiction, setJurisdiction] = useState('ccpa');
  const [broker, setBroker] = useState('');
  const [brokers, setBrokers] = useState([]);
  const [tpl, setTpl] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Offer email/letter brokers in the dropdown as the natural use case.
    api.brokers().then((list) =>
      setBrokers(list.filter((b) => b.method === 'email' || b.method === 'letter')),
    );
  }, []);

  useEffect(() => {
    setError(null); setCopied(false);
    api.template(jurisdiction, broker || undefined).then(setTpl).catch((e) => setError(e.message));
  }, [jurisdiction, broker]);

  const copy = async () => {
    if (!tpl) return;
    await navigator.clipboard.writeText(`Subject: ${tpl.subject}\n\n${tpl.body}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div>
      <h2 className="mb-1 text-lg font-semibold">Email / Letter Templates</h2>
      <p className="mb-4 text-sm text-slate-600">
        Personalised deletion requests built from your <code>config.yaml</code>.
        Use these for brokers whose method is email or letter.
      </p>

      <div className="mb-4 flex flex-wrap gap-3">
        <select value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)}
          className="rounded border border-slate-300 px-2 py-1.5 text-sm">
          {JURISDICTIONS.map((j) => <option key={j.id} value={j.id}>{j.label}</option>)}
        </select>
        <select value={broker} onChange={(e) => setBroker(e.target.value)}
          className="rounded border border-slate-300 px-2 py-1.5 text-sm">
          <option value="">Generic recipient</option>
          {brokers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button onClick={copy}
          className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700">
          {copied ? 'Copied!' : 'Copy to clipboard'}
        </button>
      </div>

      {error && <div className="text-red-700">Error: {error}</div>}
      {tpl && (
        <div className="rounded-lg border bg-white p-4">
          <div className="mb-2 text-sm">
            <span className="font-semibold">Subject:</span> {tpl.subject}
          </div>
          <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700">{tpl.body}</pre>
        </div>
      )}
    </div>
  );
}
