import {
  BarChart3,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings as SettingsIcon,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate, useOutletContext } from 'react-router-dom';
import {
  USER_ROLE_LABELS,
  type AdminAnalytics,
  type CampusSettings,
  type ComplaintRecord,
  type UserProfile,
} from '../../../shared/types';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { connectRealtimeSocket } from '../lib/socket';
import { PWAInstallButton } from './PWAInstallButton';

export interface AdminOutletContext {
  user: UserProfile;
  analytics: AdminAnalytics | null;
  complaints: ComplaintRecord[];
  users: Array<UserProfile & { complaintCount: number }>;
  settings: CampusSettings | null;
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  setUsers: React.Dispatch<React.SetStateAction<Array<UserProfile & { complaintCount: number }>>>;
  setSettings: React.Dispatch<React.SetStateAction<CampusSettings | null>>;
}

export function useAdminOutlet() {
  return useOutletContext<AdminOutletContext>();
}

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [users, setUsers] = useState<Array<UserProfile & { complaintCount: number }>>([]);
  const [settings, setSettings] = useState<CampusSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [anaRes, cmpRes, usrRes, setRes] = await Promise.all([
        api.getAnalytics(),
        api.getComplaints(),
        api.getUsers(),
        api.getSettings(),
      ]);
      setAnalytics(anaRes.analytics);
      setComplaints(cmpRes.complaints);
      setUsers(usrRes.users);
      setSettings(setRes.settings);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    if (!user) return;
    const socket = connectRealtimeSocket();

    const onComplaintCreated = (complaint: ComplaintRecord) => {
      setComplaints((prev) =>
        prev.some((c) => c.id === complaint.id) ? prev : [complaint, ...prev]
      );
      void api.getAnalytics().then((r) => setAnalytics(r.analytics)).catch(() => {});
    };

    const onComplaintUpdated = (complaint: ComplaintRecord) => {
      setComplaints((prev) =>
        prev.map((c) => (c.id === complaint.id ? complaint : c))
      );
      void api.getAnalytics().then((r) => setAnalytics(r.analytics)).catch(() => {});
    };

    socket.on('complaint:created', onComplaintCreated);
    socket.on('complaint:updated', onComplaintUpdated);

    return () => {
      socket.off('complaint:created', onComplaintCreated);
      socket.off('complaint:updated', onComplaintUpdated);
    };
  }, [user]);

  if (!user) return null;

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  const navItems = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/complaints', label: 'Complaints', icon: FileText },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/settings', label: 'Settings', icon: SettingsIcon },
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
              to="/admin/dashboard"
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
                    `w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#5B3DF5] text-white'
                        : 'text-indigo-200 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{item.label}</span>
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
              src="/src/assets/images/avatar_admin_user_1796737737445.jpg"
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-full object-cover border border-indigo-100 shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#14122B] truncate">
                  {user.role === 'manager' ? 'Manager / HOD Dashboard' : 'Admin Dashboard'}
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md bg-indigo-50 text-[#5B3DF5] shrink-0">
                  {USER_ROLE_LABELS[user.role]}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                Manage complaints, daily assessments, and campus resolution metrics.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-block text-sm font-semibold text-[#14122B]">
              {user.name}
            </span>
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
                analytics,
                complaints,
                users,
                settings,
                loading,
                error,
                refreshAll,
                setUsers,
                setSettings,
              } satisfies AdminOutletContext
            }
          />
        </main>
      </div>
    </div>
  );
}
