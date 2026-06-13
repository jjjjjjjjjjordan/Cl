// Thin fetch wrapper. All calls are same-origin "/api/*" — nginx (Docker) or the
// Vite dev proxy forwards them to the backend.
const BASE = '/api';

async function req(path, options = {}) {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  stats: () => req('/stats'),
  brokers: () => req('/brokers'),
  submissions: (status) => req('/submissions' + (status ? `?status=${status}` : '')),
  updateSubmission: (brokerId, patch) =>
    req(`/submissions/${brokerId}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  profile: () => req('/profile'),
  reloadProfile: () => req('/profile/reload', { method: 'POST' }),
  template: (jurisdiction, broker) =>
    req(`/templates/${jurisdiction}` + (broker ? `?broker=${broker}` : '')),
  logs: () => req('/logs'),
  linkCheck: () => req('/link-check'),
  runLinkCheck: () => req('/link-check/run', { method: 'POST' }),
};
