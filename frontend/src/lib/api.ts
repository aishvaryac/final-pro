import axios, { AxiosError } from 'axios';
import type {
  AdminAnalytics,
  AiAssistResult,
  AssessmentAttemptRecord,
  AssessmentCategory,
  AssessmentDashboardSummary,
  AssessmentDay,
  CampusSettings,
  ComplaintCategory,
  ComplaintRecord,
  ComplaintStatus,
  NotificationItem,
  PublicAssessmentQuestion,
  PublicTrackedComplaint,
  UserProfile,
  UserRole,
  VectorSearchHit,
} from '../../../shared/types';
import { offlineStore, type OfflineMutation } from './offlineStore';

const baseURL = import.meta.env.VITE_API_BASE_URL || '';

export const apiClient = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'X-Requested-With': 'XMLHttpRequest',
  },
});

function isNetworkFailure(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return true;
  if (axios.isAxiosError(err)) {
    return !err.response && (err.code === 'ERR_NETWORK' || err.message === 'Network Error');
  }
  return err instanceof TypeError;
}

function extractErrorMessage(err: unknown): Error {
  if (axios.isAxiosError(err)) {
    const axErr = err as AxiosError<{ error?: string }>;
    const msg = axErr.response?.data?.error || axErr.message || 'Request failed';
    return new Error(msg);
  }
  return err instanceof Error ? err : new Error('Unexpected error');
}

export const api = {
  getAdminStatus: async () => {
    try {
      const { data } = await apiClient.get<{
        adminClaimed: boolean;
        envPasscodeConfigured: boolean;
      }>('/api/auth/admin-status');
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  claimAdmin: async (payload: { name: string; email: string; password: string }) => {
    try {
      const { data } = await apiClient.post<{ user: UserProfile }>('/api/auth/admin-claim', payload);
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  registerUser: async (payload: {
    name: string;
    email: string;
    department: string;
    rollNumber?: string;
    role?: 'student' | 'faculty';
    password: string;
  }) => {
    try {
      const { data } = await apiClient.post<{ user: UserProfile }>('/api/auth/register', payload);
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  login: async (payload: { email?: string; password: string; role: UserRole }) => {
    try {
      const { data } = await apiClient.post<{ user: UserProfile }>('/api/auth/login', payload);
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  logout: async () => {
    try {
      const { data } = await apiClient.post<{ loggedOut: boolean }>('/api/auth/logout');
      return data;
    } catch {
      return { loggedOut: true };
    }
  },

  getMe: async () => {
    try {
      const { data } = await apiClient.get<{ user: UserProfile }>('/api/auth/me');
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  updateProfile: async (payload: {
    name?: string;
    department?: string;
    phone?: string;
    rollNumber?: string;
  }): Promise<{ user: UserProfile; queuedOffline?: boolean }> => {
    try {
      const { data } = await apiClient.patch<{ user: UserProfile }>('/api/auth/profile', payload);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      offlineStore.enqueueMutation({
        id: `mut-${Date.now()}`,
        type: 'update_profile',
        payload,
        createdAt: new Date().toISOString(),
      });
      return {
        user: {
          id: 'offline-user',
          name: payload.name || 'Campus User',
          email: '',
          role: 'student',
          department: payload.department || '',
          rollNumber: payload.rollNumber,
          phone: payload.phone,
          status: 'Active',
          createdAt: new Date().toISOString(),
        },
        queuedOffline: true,
      };
    }
  },

  trackComplaint: async (code: string): Promise<{ complaint: PublicTrackedComplaint }> => {
    try {
      const { data } = await apiClient.get<{ complaint: PublicTrackedComplaint }>(
        `/api/complaints/track/${encodeURIComponent(code.trim())}`
      );
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      const offlineHit = offlineStore.findTrackedOffline(code);
      if (offlineHit) return { complaint: offlineHit };
      throw new Error(`Offline mode: Complaint "${code.toUpperCase()}" is not in local cache yet.`);
    }
  },

  uploadEvidencePhoto: async (file: File): Promise<{ photoUrl: string }> => {
    const formData = new FormData();
    formData.append('photo', file);
    try {
      const { data } = await apiClient.post<{ url: string }>('/api/complaints/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return { photoUrl: data.url };
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  getComplaints: async (params?: {
    status?: string;
    category?: string;
    search?: string;
  }): Promise<{ complaints: ComplaintRecord[] }> => {
    const query = new URLSearchParams();
    if (params?.status && params?.status !== 'All') query.set('status', params.status);
    if (params?.category && params?.category !== 'All') query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    const qs = query.toString();

    try {
      const { data } = await apiClient.get<{ complaints: ComplaintRecord[] }>(
        `/api/complaints${qs ? `?${qs}` : ''}`
      );
      if (!qs) {
        offlineStore.saveComplaints(data.complaints);
      }
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      return { complaints: offlineStore.getComplaints() };
    }
  },

  createComplaint: async (payload: {
    title: string;
    category: ComplaintCategory;
    location: string;
    description: string;
    priority: 'Low' | 'Medium' | 'High';
    photoDataUrl?: string;
    photoUrl?: string;
  }): Promise<{ complaint: ComplaintRecord; queuedOffline?: boolean }> => {
    try {
      const { data } = await apiClient.post<{ complaint: ComplaintRecord }>(
        '/api/complaints',
        payload
      );
      const current = offlineStore.getComplaints().filter((c) => c.id !== data.complaint.id);
      offlineStore.saveComplaints([data.complaint, ...current]);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      const now = new Date().toISOString();
      const tempId = `cmp-offline-${Date.now()}`;
      const tempCode = `OFFLINE-${String(Math.floor(100 + Math.random() * 900))}`;
      const optimistic: ComplaintRecord = {
        id: tempId,
        complaintCode: tempCode,
        title: payload.title.trim(),
        category: payload.category,
        location: payload.location.trim(),
        description: payload.description.trim(),
        status: 'Submitted',
        priority: payload.priority,
        remarks: 'Saved offline — queued to sync automatically when online.',
        photoDataUrl: payload.photoDataUrl || '',
        photoUrl: payload.photoUrl || '',
        studentId: 'offline-student',
        studentName: 'You (Offline)',
        studentEmail: '',
        studentDepartment: '',
        assignedTo: 'Pending Sync',
        timeline: { submittedAt: now },
        createdAt: now,
        updatedAt: now,
      };
      offlineStore.enqueueMutation({
        id: `mut-${Date.now()}`,
        type: 'create_complaint',
        localTempId: tempId,
        payload,
        createdAt: now,
      });
      offlineStore.saveComplaints([optimistic, ...offlineStore.getComplaints()]);
      return { complaint: optimistic, queuedOffline: true };
    }
  },

  updateComplaint: async (
    id: string,
    payload: {
      status?: ComplaintStatus;
      remarks?: string;
      assignedTo?: string;
      priority?: 'Low' | 'Medium' | 'High';
    }
  ): Promise<{ complaint: ComplaintRecord; queuedOffline?: boolean }> => {
    try {
      const { data } = await apiClient.patch<{ complaint: ComplaintRecord }>(
        `/api/complaints/${encodeURIComponent(id)}`,
        payload
      );
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      const now = new Date().toISOString();
      const list = offlineStore.getComplaints();
      let updatedRecord: ComplaintRecord | null = null;
      const nextList = list.map((c) => {
        if (c.id !== id) return c;
        const nextTimeline = { ...c.timeline };
        if (payload.status === 'In Progress' && !nextTimeline.inProgressAt) {
          nextTimeline.inProgressAt = now;
        } else if (payload.status === 'Resolved') {
          if (!nextTimeline.inProgressAt) nextTimeline.inProgressAt = now;
          nextTimeline.resolvedAt = now;
        }
        updatedRecord = {
          ...c,
          ...(payload.status ? { status: payload.status } : {}),
          ...(payload.remarks !== undefined ? { remarks: payload.remarks } : {}),
          ...(payload.assignedTo !== undefined ? { assignedTo: payload.assignedTo } : {}),
          timeline: nextTimeline,
          updatedAt: now,
        };
        return updatedRecord;
      });
      offlineStore.saveComplaints(nextList);
      offlineStore.enqueueMutation({
        id: `mut-${Date.now()}`,
        type: 'update_complaint',
        targetId: id,
        payload,
        createdAt: now,
      });
      if (!updatedRecord) throw new Error('Complaint not found in offline cache.');
      return { complaint: updatedRecord, queuedOffline: true };
    }
  },

  deleteComplaint: async (id: string) => {
    try {
      const { data } = await apiClient.delete<{ deleted: boolean }>(
        `/api/complaints/${encodeURIComponent(id)}`
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  getNotifications: async (): Promise<{ notifications: NotificationItem[] }> => {
    try {
      const { data } = await apiClient.get<{ notifications: NotificationItem[] }>('/api/notifications');
      offlineStore.saveNotifications(data.notifications);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      return { notifications: offlineStore.getNotifications() };
    }
  },

  markNotificationsRead: async () => {
    try {
      const { data } = await apiClient.patch<{ ok: boolean }>('/api/notifications/read');
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      offlineStore.saveNotifications(
        offlineStore.getNotifications().map((n) => ({ ...n, read: true }))
      );
      return { ok: true };
    }
  },

  getAnalytics: async (): Promise<{
    analytics: AdminAnalytics;
    storageEngine: 'mongodb' | 'local-json';
  }> => {
    try {
      const { data } = await apiClient.get<{
        analytics: AdminAnalytics;
        storageEngine: 'mongodb' | 'local-json';
      }>('/api/analytics');
      offlineStore.saveAnalytics(data.analytics);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      const cached = offlineStore.getAnalytics();
      if (cached) return { analytics: cached, storageEngine: 'local-json' };
      throw extractErrorMessage(err);
    }
  },

  getUsers: async (): Promise<{ users: Array<UserProfile & { complaintCount: number }> }> => {
    try {
      const { data } = await apiClient.get<{
        users: Array<UserProfile & { complaintCount: number }>;
      }>('/api/users');
      offlineStore.saveUsers(data.users);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      return { users: offlineStore.getUsers() };
    }
  },

  updateUserStatus: async (id: string, status: 'Active' | 'Suspended') => {
    try {
      const { data } = await apiClient.patch<{ user: UserProfile }>(
        `/api/users/${encodeURIComponent(id)}/status`,
        { status }
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  updateUserRole: async (id: string, role: UserRole) => {
    try {
      const { data } = await apiClient.patch<{ user: UserProfile }>(
        `/api/users/${encodeURIComponent(id)}/role`,
        { role }
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  getSettings: async (): Promise<{ settings: CampusSettings }> => {
    try {
      const { data } = await apiClient.get<{ settings: CampusSettings }>('/api/settings');
      offlineStore.saveSettings(data.settings);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      const cached = offlineStore.getSettings();
      if (cached) return { settings: cached };
      return {
        settings: {
          campusName: 'SPARK Institute of Technology',
          supportEmail: 'grievance@campus.edu',
          slaTargetHours: 48,
          allowAnonymousTracking: true,
          maintenanceNotice: '',
        },
      };
    }
  },

  updateSettings: async (
    payload: Partial<CampusSettings>
  ): Promise<{ settings: CampusSettings; queuedOffline?: boolean }> => {
    try {
      const { data } = await apiClient.patch<{ settings: CampusSettings }>(
        '/api/settings',
        payload
      );
      offlineStore.saveSettings(data.settings);
      return data;
    } catch (err) {
      if (!isNetworkFailure(err)) throw extractErrorMessage(err);
      const merged = {
        ...(offlineStore.getSettings() || {
          campusName: 'SPARK Institute of Technology',
          supportEmail: 'grievance@campus.edu',
          slaTargetHours: 48,
          allowAnonymousTracking: true,
          maintenanceNotice: '',
        }),
        ...payload,
      };
      offlineStore.saveSettings(merged);
      offlineStore.enqueueMutation({
        id: `mut-${Date.now()}`,
        type: 'update_settings',
        payload,
        createdAt: new Date().toISOString(),
      });
      return { settings: merged, queuedOffline: true };
    }
  },

  // ---------- Daily Assessments ----------
  getAssessmentDashboard: async (): Promise<{ dashboard: AssessmentDashboardSummary }> => {
    try {
      const { data } = await apiClient.get<{ dashboard: AssessmentDashboardSummary }>(
        '/api/assessments/dashboard'
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  getAssessmentDay: async (dayNumber: number) => {
    try {
      const { data } = await apiClient.get<{
        day: {
          dayNumber: number;
          title: string;
          topic: string;
          difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
          durationSeconds: number;
          questions: PublicAssessmentQuestion[];
        };
      }>(`/api/assessments/days/${dayNumber}`);
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  submitAssessment: async (
    dayNumber: number,
    payload: {
      answers: Array<{ questionId: string; selectedIndex: number }>;
      timeSpentSeconds: number;
      timedOut: boolean;
    }
  ): Promise<{ attempt: AssessmentAttemptRecord }> => {
    try {
      const { data } = await apiClient.post<{ attempt: AssessmentAttemptRecord }>(
        `/api/assessments/days/${dayNumber}/submit`,
        payload
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  getAdminAssessmentOverview: async (): Promise<{
    days: AssessmentDay[];
    attempts: AssessmentAttemptRecord[];
  }> => {
    try {
      const { data } = await apiClient.get<{
        days: AssessmentDay[];
        attempts: AssessmentAttemptRecord[];
      }>('/api/assessments/admin/overview');
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  addAssessmentQuestion: async (
    dayNumber: number,
    payload: {
      prompt: string;
      codeSnippet?: string;
      options: string[];
      correctOptionIndex: number;
      explanation: string;
      category: AssessmentCategory;
      points: number;
    }
  ) => {
    try {
      const { data } = await apiClient.post<{ day: AssessmentDay }>(
        `/api/assessments/days/${dayNumber}/questions`,
        payload
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  deleteAssessmentQuestion: async (dayNumber: number, questionId: string) => {
    try {
      const { data } = await apiClient.delete<{ day: AssessmentDay }>(
        `/api/assessments/days/${dayNumber}/questions/${encodeURIComponent(questionId)}`
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  // ---------- AI & Vector Search ----------
  getAiStatus: async () => {
    try {
      const { data } = await apiClient.get<{
        geminiConfigured: boolean;
        pinecone: {
          configured: boolean;
          indexName: string | null;
          requiredEnvVars: string[];
        };
      }>('/api/ai/status');
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  askAiAssistant: async (payload: {
    prompt: string;
    mode: 'triage' | 'study' | 'admin-summary';
  }) => {
    try {
      const { data } = await apiClient.post<{ result: AiAssistResult }>('/api/ai/assist', payload);
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  semanticSearch: async (payload: { query: string; topK?: number }) => {
    try {
      const { data } = await apiClient.post<{ hits: VectorSearchHit[] }>(
        '/api/ai/semantic-search',
        payload
      );
      return data;
    } catch (err) {
      throw extractErrorMessage(err);
    }
  },

  syncOfflineOutbox: async (): Promise<{ syncedCount: number; remainingCount: number }> => {
    const queue = offlineStore.getOutbox();
    if (queue.length === 0) return { syncedCount: 0, remainingCount: 0 };

    const remaining: OfflineMutation[] = [];
    let syncedCount = 0;

    for (const item of queue) {
      try {
        if (item.type === 'create_complaint') {
          await apiClient.post('/api/complaints', item.payload);
          const cached = offlineStore.getComplaints().filter((c) => c.id !== item.localTempId);
          offlineStore.saveComplaints(cached);
        } else if (item.type === 'update_complaint') {
          await apiClient.patch(
            `/api/complaints/${encodeURIComponent(item.targetId)}`,
            item.payload
          );
        } else if (item.type === 'update_profile') {
          await apiClient.patch('/api/auth/profile', item.payload);
        } else if (item.type === 'update_settings') {
          await apiClient.patch('/api/settings', item.payload);
        }
        syncedCount += 1;
      } catch (err) {
        if (isNetworkFailure(err)) {
          remaining.push(item);
        }
      }
    }

    offlineStore.setOutbox(remaining);
    return { syncedCount, remainingCount: remaining.length };
  },
};

export function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMonthDay(iso?: string): string {
  if (!iso) return 'Pending';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Pending';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
