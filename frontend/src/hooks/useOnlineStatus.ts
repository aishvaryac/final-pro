import { useEffect, useState } from 'react';
import { offlineStore } from '../lib/offlineStore';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(() => offlineStore.getOutbox().length);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleOutboxChanged = () => setPendingCount(offlineStore.getOutbox().length);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('sparkdesk:outbox-changed', handleOutboxChanged);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('sparkdesk:outbox-changed', handleOutboxChanged);
    };
  }, []);

  return { isOnline, pendingCount };
}
