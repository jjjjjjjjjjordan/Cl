import React, { useState } from 'react';
import { api } from '../api.js';

// Read-only view of config.yaml. Editing is done by changing the file on disk;
// the Reload button re-reads it without restarting the container.
export default function ProfileViewer({ profile, onReload }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const reload = async () => {
    setBusy(true); setMsg(null);
    try {
      await api.reloadProfile();
      setMsg('Reloaded from config.yaml.');
      onReload?.();
    } catch (e) {
      setMsg('Error: ' + e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!profile) return <div className="text-slate-500">Loading…</div>;
  const u = profile.user;

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <h2 className="text-lg font-semibold">My Profile</h2>
        <button onClick={reload} disabled={busy}
          className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white hover:bg-slate-700 disabled:opacity-50">
          {busy ? 'Reloading…' : 'Reload config.yaml'}
        </button>
        {msg && <span className="text-sm text-slate-600">{msg}</span>}
      </div>

      <p className="mb-4 text-sm text-slate-600">
        This is read-only. To change anything, edit <code>config.yaml</code> in the
        project folder and click Reload.
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Identity">
          <Row label="Full name" value={u.full_name} />
          <Row label="Aliases" value={u.aliases.join(', ')} />
          <Row label="Date of birth" value={u.date_of_birth} />
          <Row label="Relatives" value={u.relatives.join(', ')} />
        </Card>

        <Card title="Contact">
          <Row label="Emails" value={u.email_addresses.join(', ')} />
          <Row label="Phones" value={u.phone_numbers.join(', ')} />
          <Row label="Removal inbox" value={profile.removal_email} />
        </Card>

        <Card title="Current address">
          <Address a={u.current_address} />
        </Card>

        <Card title="Past addresses">
          {u.past_addresses.length === 0 && <span className="text-slate-400">None</span>}
          {u.past_addresses.map((a, i) => (
            <div key={i} className="mb-2"><Address a={a} /></div>
          ))}
        </Card>

        <Card title="Secrets (set or not — values hidden)">
          <Row label="Removal email password" value={profile.secrets.removal_email_password_set ? '✅ set' : '— not set'} />
          <Row label="2captcha API key" value={profile.secrets.twocaptcha_key_set ? '✅ set' : '— not set'} />
          <Row label="IMAP host" value={profile.imap_host} />
        </Card>
      </div>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <h3 className="mb-2 font-semibold text-slate-800">{title}</h3>
      <div className="space-y-1 text-sm">{children}</div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium text-slate-800">{value || '—'}</span>
    </div>
  );
}

function Address({ a }) {
  if (!a || (!a.street && !a.city)) return <span className="text-slate-400">—</span>;
  return (
    <span className="text-slate-800">
      {[a.street, a.city, a.state, a.zip, a.country].filter(Boolean).join(', ')}
    </span>
  );
}
