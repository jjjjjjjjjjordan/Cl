import React, { useEffect, useState } from 'react';
import { api } from './api.js';
import Overview from './components/Overview.jsx';
import BrokerList from './components/BrokerList.jsx';
import ProfileViewer from './components/ProfileViewer.jsx';
import ManualQueue from './components/ManualQueue.jsx';
import LogViewer from './components/LogViewer.jsx';
import Templates from './components/Templates.jsx';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'brokers', label: 'Broker List' },
  { id: 'manual', label: 'Manual Queue' },
  { id: 'templates', label: 'Email Templates' },
  { id: 'profile', label: 'My Profile' },
  { id: 'logs', label: 'Activity Log' },
];

export default function App() {
  const [tab, setTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = () => setRefreshKey((k) => k + 1);

  useEffect(() => {
    api.profile().then(setProfile).catch(() => setProfile(null));
  }, [refreshKey]);

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <h1 className="text-xl font-semibold">🛡️ Data Broker Removal</h1>
          <p className="text-sm text-slate-300">
            Track and manage opt-out requests across data brokers.
          </p>
        </div>
      </header>

      {profile && (profile.errors?.length > 0 || profile.using_placeholders) && (
        <ConfigBanner profile={profile} />
      )}

      <nav className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition ${
                tab === t.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'overview' && <Overview onJump={setTab} key={refreshKey} />}
        {tab === 'brokers' && <BrokerList onChanged={refresh} key={refreshKey} />}
        {tab === 'manual' && <ManualQueue onChanged={refresh} key={refreshKey} />}
        {tab === 'templates' && <Templates />}
        {tab === 'profile' && (
          <ProfileViewer profile={profile} onReload={refresh} />
        )}
        {tab === 'logs' && <LogViewer key={refreshKey} />}
      </main>
    </div>
  );
}

function ConfigBanner({ profile }) {
  return (
    <div className="border-b border-amber-300 bg-amber-50">
      <div className="mx-auto max-w-6xl px-4 py-3 text-sm text-amber-900">
        {profile.errors?.length > 0 && (
          <div className="mb-1 font-semibold">
            ⚠️ config.yaml has problems that need fixing:
            <ul className="ml-5 list-disc font-normal">
              {profile.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          </div>
        )}
        {profile.using_placeholders && (
          <div>
            👋 You're still using the example data. Edit{' '}
            <code className="rounded bg-amber-100 px-1">config.yaml</code> with
            your real information, then click <strong>Reload</strong> on the My
            Profile tab.
          </div>
        )}
      </div>
    </div>
  );
}
