import type {
  AdminAnalytics,
  CampusSettings,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  NotificationItem,
  PublicTrackedComplaint,
  UserProfile,
} from '../../../shared/types';

const KEYS = {
  complaints: 'sparkdesk_cache_complaints',
  notifications: 'sparkdesk_cache_notifications',
  analytics: 'sparkdesk_cache_analytics',
  users: 'sparkdesk_cache_users',
  settings: 'sparkdesk_cache_settings',
  outbox: 'sparkdesk_offline_outbox',
} as const;

export type OfflineMutation =
  | {
      id: string;
      type: 'create_complaint';
      localTempId: string;
      payload: {
        title: string;
        category: ComplaintCategory;
        location: string;
        description: string;
        priority: 'Low' | 'Medium' | 'High';
        photoDataUrl?: string;
      };
      createdAt: string;
    }
  | {
      id: string;
      type: 'update_complaint';
      targetId: string;
      payload: {
        status?: ComplaintStatus;
        remarks?: string;
        assignedTo?: string;
        priority?: 'Low' | 'Medium' | 'High';
      };
      createdAt: string;
    }
  | {
      id: string;
      type: 'update_profile';
      payload: { name?: string; department?: string; phone?: string; rollNumber?: string };
      createdAt: string;
    }
  | {
      id: string;
      type: 'update_settings';
      payload: Partial<CampusSettings>;
      createdAt: string;
    };

const FALLBACK_PUBLIC_TRACKING: PublicTrackedComplaint[] = [
  {
    complaintCode: 'SPK2026001',
    title: 'Wi-Fi Issue',
    category: 'Wi-Fi & IT',
    location: 'CSE Department',
    status: 'Resolved',
    remarks: 'Issue fixed. Thank you!',
    timeline: {
      submittedAt: '2026-12-05T09:00:00.000Z',
      inProgressAt: '2026-12-06T09:30:00.000Z',
      resolvedAt: '2026-12-06T16:45:00.000Z',
    },
    createdAt: '2026-12-05T09:00:00.000Z',
    hasPhoto: false,
  },
  {
    complaintCode: 'SPK2026002',
    title: 'Broken Chair',
    category: 'Infrastructure',
    location: 'Classroom B101',
    status: 'Resolved',
    remarks: 'Replaced damaged chairs and inspected all row fasteners.',
    timeline: {
      submittedAt: '2026-12-01T11:20:00.000Z',
      inProgressAt: '2026-12-02T09:00:00.000Z',
      resolvedAt: '2026-12-03T15:10:00.000Z',
    },
    createdAt: '2026-12-01T11:20:00.000Z',
    hasPhoto: false,
  },
  {
    complaintCode: 'SPK2026003',
    title: 'Projector not working',
    category: 'Infrastructure',
    location: 'Library Block',
    status: 'In Progress',
    remarks: 'AV technician assigned; replacement HDMI coupler ordered.',
    timeline: {
      submittedAt: '2026-12-08T08:30:00.000Z',
      inProgressAt: '2026-12-08T10:15:00.000Z',
    },
    createdAt: '2026-12-08T08:30:00.000Z',
    hasPhoto: false,
  },
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function notifyOutboxListeners(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sparkdesk:outbox-changed'));
  }
}

export const offlineStore = {
  saveComplaints(items: ComplaintRecord[]) {
    safeWriteJson(KEYS.complaints, items);
  },

  getComplaints(): ComplaintRecord[] {
    return safeReadJson<ComplaintRecord[]>(KEYS.complaints, []);
  },

  findTrackedOffline(code: string): PublicTrackedComplaint | null {
    const normalized = code.trim().toUpperCase();
    const cached = this.getComplaints();
    const fromCache = cached.find((c) => c.complaintCode.toUpperCase() === normalized);
    if (fromCache) {
      return {
        complaintCode: fromCache.complaintCode,
        title: fromCache.title,
        category: fromCache.category,
        location: fromCache.location,
        status: fromCache.status,
        remarks: fromCache.remarks,
        timeline: fromCache.timeline,
        createdAt: fromCache.createdAt,
        hasPhoto: Boolean(fromCache.photoDataUrl),
      };
    }
    return FALLBACK_PUBLIC_TRACKING.find((c) => c.complaintCode.toUpperCase() === normalized) || null;
  },

  saveNotifications(items: NotificationItem[]) {
    safeWriteJson(KEYS.notifications, items);
  },

  getNotifications(): NotificationItem[] {
    return safeReadJson<NotificationItem[]>(KEYS.notifications, []);
  },

  saveAnalytics(analytics: AdminAnalytics) {
    safeWriteJson(KEYS.analytics, analytics);
  },

  getAnalytics(): AdminAnalytics | null {
    return safeReadJson<AdminAnalytics | null>(KEYS.analytics, null);
  },

  saveUsers(users: Array<UserProfile & { complaintCount: number }>) {
    safeWriteJson(KEYS.users, users);
  },

  getUsers(): Array<UserProfile & { complaintCount: number }> {
    return safeReadJson<Array<UserProfile & { complaintCount: number }>>(KEYS.users, []);
  },

  saveSettings(settings: CampusSettings) {
    safeWriteJson(KEYS.settings, settings);
  },

  getSettings(): CampusSettings | null {
    return safeReadJson<CampusSettings | null>(KEYS.settings, null);
  },

  getOutbox(): OfflineMutation[] {
    return safeReadJson<OfflineMutation[]>(KEYS.outbox, []);
  },

  enqueueMutation(mutation: OfflineMutation) {
    const current = this.getOutbox();
    current.push(mutation);
    safeWriteJson(KEYS.outbox, current);
    notifyOutboxListeners();
  },

  setOutbox(next: OfflineMutation[]) {
    safeWriteJson(KEYS.outbox, next);
    notifyOutboxListeners();
  },
};
