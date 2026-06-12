// Shared UI helpers.

export const STATUS_OPTIONS = [
  'pending',
  'submitted',
  'verified',
  'confirmed',
  'reappeared',
  'manual_required',
];

export const STATUS_LABELS = {
  pending: 'Pending',
  submitted: 'Submitted',
  verified: 'Verified',
  confirmed: 'Confirmed',
  reappeared: 'Reappeared',
  manual_required: 'Manual action needed',
};

export function statusClasses(status) {
  switch (status) {
    case 'confirmed':
      return 'bg-green-100 text-green-800 border-green-300';
    case 'verified':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'submitted':
      return 'bg-blue-100 text-blue-800 border-blue-300';
    case 'reappeared':
      return 'bg-red-100 text-red-800 border-red-300';
    case 'manual_required':
      return 'bg-amber-100 text-amber-800 border-amber-300';
    default:
      return 'bg-slate-100 text-slate-600 border-slate-300';
  }
}

export function difficultyClasses(d) {
  switch (d) {
    case 'easy':
      return 'text-green-700';
    case 'hard':
      return 'text-red-700';
    default:
      return 'text-amber-700';
  }
}

export function fmtDate(s) {
  if (!s) return '—';
  return s.slice(0, 10);
}

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${statusClasses(
        status,
      )}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}
