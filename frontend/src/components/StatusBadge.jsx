import { getPriorityBadgeStyle, getStatusBadgeStyle } from '../utils/formatters';

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${getStatusBadgeStyle(status)}`}>
    {status}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${getPriorityBadgeStyle(priority)}`}>
    {priority}
  </span>
);
