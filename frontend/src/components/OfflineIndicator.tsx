import { CheckCircle2, RefreshCw, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { api } from '../lib/api';

export function OfflineIndicator() {
  const { isOnline, pendingCount } = useOnlineStatus();
  const { user } = useAuth();
  const [syncing, setSyncing] = useState(false);
  const [syncedMessage, setSyncedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOnline || !user || pendingCount === 0) return;

    let cancelled = false;
    setSyncing(true);
    api
      .syncOfflineOutbox()
      .then(({ syncedCount }) => {
        if (cancelled) return;
        if (syncedCount > 0) {
          setSyncedMessage(
            `Synced ${syncedCount} offline ${syncedCount === 1 ? 'update' : 'updates'} to server.`
          );
          setTimeout(() => setSyncedMessage(null), 4000);
        }
      })
      .finally(() => {
        if (!cancelled) setSyncing(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOnline, user, pendingCount]);

  if (isOnline && pendingCount === 0 && !syncedMessage) {
    return null;
  }

  if (!isOnline) {
    return (
      <div
        role="status"
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          Offline Mode — Cached data active
          {pendingCount > 0 ? ` (${pendingCount} queued to sync)` : ''}
        </span>
      </div>
    );
  }

  if (syncing || pendingCount > 0) {
    return (
      <div
        role="status"
        className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-[#5B3DF5] px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
      >
        <RefreshCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        <span>
          {user
            ? `Syncing ${pendingCount} offline ${pendingCount === 1 ? 'change' : 'changes'}...`
            : `${pendingCount} offline ${pendingCount === 1 ? 'change' : 'changes'} waiting for sign-in`}
        </span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg"
    >
      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{syncedMessage}</span>
    </div>
  );
}
