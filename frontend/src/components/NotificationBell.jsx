import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { formatDate } from '../utils/formatters';

const NotificationBell = ({ notifications, unreadCount, onMarkRead, onMarkAllRead }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="cc-surface-2 cc-border relative flex h-10 w-10 items-center justify-center rounded-xl border transition hover:border-blue-500"
        aria-label="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="cc-surface cc-border absolute right-0 top-12 z-50 w-80 max-w-[90vw] rounded-2xl border p-3 shadow-2xl">
          <div className="mb-2 flex items-center justify-between border-b pb-2 cc-border">
            <span className="font-display text-sm font-bold">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 space-y-1.5 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="cc-text-muted py-6 text-center text-xs">No notifications right now.</p>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => !n.isRead && onMarkRead(n._id)}
                  className={`w-full rounded-xl p-2.5 text-left transition ${
                    n.isRead ? 'opacity-70 hover:opacity-100' : 'cc-frost'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{n.title}</span>
                    {!n.isRead && <span className="h-2 w-2 rounded-full bg-blue-600" />}
                  </div>
                  <p className="cc-text-muted mt-0.5 text-xs leading-snug">{n.message}</p>
                  <span className="cc-text-muted mt-1 block text-[10px]">{formatDate(n.createdAt)}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
