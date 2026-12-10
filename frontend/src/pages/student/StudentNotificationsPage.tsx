import { useState } from 'react';
import { useStudentOutlet } from '../../components/StudentLayout';
import { api, formatShortDate } from '../../lib/api';

export function StudentNotificationsPage() {
  const { notifications, markNotificationsReadLocal } = useStudentOutlet();
  const [error, setError] = useState<string | null>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleMarkNotificationsRead() {
    setError(null);
    try {
      await api.markNotificationsRead();
      markNotificationsReadLocal();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="max-w-3xl bg-white border border-slate-200/80 rounded-2xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
        <h2 className="font-display text-xl font-bold text-[#14122B]">Notifications</h2>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void handleMarkNotificationsRead()}
            className="text-xs font-semibold text-[#5B3DF5] hover:underline cursor-pointer"
          >
            Mark all as read
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-4 divide-y divide-slate-200/70">
        {notifications.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No notifications yet. Updates on your complaints and assessments will appear here.
          </p>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`py-4 px-3 rounded-xl ${n.read ? 'bg-white' : 'bg-indigo-50/50'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-sm text-[#14122B]">{n.title}</p>
                <span className="text-xs text-slate-500 tabular-nums">
                  {formatShortDate(n.createdAt)}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{n.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
