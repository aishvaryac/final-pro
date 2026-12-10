import {
  Bell,
  ClipboardCheck,
  FileText,
  Home,
  LogOut,
  Menu,
  Plus,
  User as UserIcon,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import {
  USER_ROLE_LABELS,
  type ComplaintRecord,
  type NotificationItem,
  type UserProfile,
} from '../../../shared/types';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { connectRealtimeSocket } from '../lib/socket';
import { PWAInstallButton } from './PWAInstallButton';

export interface StudentOutletContext {
  user: UserProfile;
  complaints: ComplaintRecord[];
  notifications: NotificationItem[];
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  prependComplaint: (complaint: ComplaintRecord) => void;
  removeComplaintLocal: (id: string) => void;
  markNotificationsReadLocal: () => void;
  updateUser: (user: UserProfile) => void;
}

export function useStudentOutlet() {
  return useOutletContext<StudentOutletContext>();
}

export function StudentLayout() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [cmpRes, notifRes] = await Promise.all([
        api.getComplaints(),
        api.getNotifications(),
      ]);
      setComplaints(cmpRes.complaints);
      setNotifications(notifRes.notifications);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    if (!user) return;
    const socket = connectRealtimeSocket();

    const onCreated = (complaint: ComplaintRecord) => {
      if (complaint.studentId === user.id) {
        setComplaints((prev) =>
          prev.some((c) => c.id === complaint.id) ? prev : [complaint, ...prev]
        );
      }
    };

    const onUpdated = (complaint: ComplaintRecord) => {
      setComplaints((prev) =>
        prev.map((c) => (c.id === complaint.id ? complaint : c))
      );
    };

    const onNotification = (notification: NotificationItem) => {
      setNotifications((prev) =>
        prev.some((n) => n.id === notification.id) ? prev : [notification, ...prev]
      );
    };

    socket.on('complaint:created', onCreated);
    socket.on('complaint:updated', onUpdated);
    socket.on('notification:new', onNotification);

    return () => {
      socket.off('complaint:created', onCreated);
      socket.off('complaint:updated', onUpdated);
      socket.off('notification:new', onNotification);
    };
  }, [user]);

  if (!user) return null;

  const unreadCount = notifications.filter((n) => !n.read).length;

  function prependComplaint(complaint: ComplaintRecord) {
    setComplaints((prev) =>
      prev.some((c) => c.id === complaint.id) ? prev : [complaint, ...prev]
    );
  }

  function removeComplaintLocal(id: string) {
    setComplaints((prev) => prev.filter((c) => c.id !== id));
  }

  function markNotificationsReadLocal() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  const navItems = [
    { to: '/student/home', label: 'Home', icon: Home },
    { to: '/student/complaints', label: 'My Complaints', icon: FileText },
    { to: '/student/new', label: 'New Complaint', icon: Plus },
    ...(user.role === 'student'
      ? [{ to: '/student/assessments', label: 'Daily Assessments', icon: ClipboardCheck }]
      : []),
    { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/student/profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <div className="min-h-screen bg-[#F6F6FC] flex">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#1B1742] text-white flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
            <NavLink
              to="/student/home"
              className="flex items-center gap-2.5 font-display font-bold text-lg"
            >
              <span className="w-8 h-8 rounded-lg bg-[#5B3DF5] flex items-center justify-center">
                <Zap className="w-4 h-4 fill-current" aria-hidden="true" />
              </span>
              <span>SPARK Desk</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1 text-indigo-200 hover:text-white cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#5B3DF5] text-white'
                        : 'text-indigo-200 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge ? (
                    <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-500 text-white tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-indigo-200 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/src/assets/images/avatar_student_user_1796737738587.jpg"
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-indigo-100 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#14122B] truncate">
                  Welcome back, {user.name}!
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md bg-indigo-50 text-[#5B3DF5] shrink-0">
                  {USER_ROLE_LABELS[user.role]}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                Let&apos;s keep our campus better together.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/student/notifications')}
              aria-label="Notifications"
              className="relative p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/new')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#492DE0] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Raise Complaint</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs sm:text-sm text-rose-700">
              {error}
            </div>
          )}
          <Outlet
            context={
              {
                user,
                complaints,
                notifications,
                loading,
                error,
                refreshData,
                prependComplaint,
                removeComplaintLocal,
                markNotificationsReadLocal,
                updateUser,
              } satisfies StudentOutletContext
            }
          />
        </main>
      </div>
    </div>
  );
}
