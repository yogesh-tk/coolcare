export const formatDate = (val) => {
  if (!val) return '-';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const formatCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const STATUS_STEPS = [
  'Pending',
  'Approved',
  'Assigned',
  'Worker Accepted',
  'In Progress',
  'Work Completed',
  'Bill Generated',
  'Closed'
];

export const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Pending':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
    case 'Approved':
      return 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300';
    case 'Assigned':
    case 'Worker Accepted':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300';
    case 'In Progress':
      return 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300';
    case 'Work Completed':
    case 'Bill Generated':
    case 'Closed':
    case 'Paid':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';
    case 'Rejected':
    case 'Failed':
      return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

export const getPriorityBadgeStyle = (priority) => {
  switch (priority) {
    case 'Low':
      return 'bg-emerald-100 text-emerald-800';
    case 'Medium':
      return 'bg-amber-100 text-amber-800';
    case 'High':
      return 'bg-orange-100 text-orange-800';
    case 'Urgent':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim());
export const isValidMobile = (v) => /^[6-9]\d{9}$/.test(String(v || '').trim());

export const getAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const apiBase = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api$/, '') : '';
  return `${apiBase}${path}`;
};
