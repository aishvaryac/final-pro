import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { UserProfile, UserRole } from '../../../../shared/types';
import { AuthPortal } from '../../components/AuthPortal';
import { useAuth } from '../../context/AuthContext';

function isStaffRole(role: UserRole): boolean {
  return role === 'admin' || role === 'manager';
}

function getSafeRedirect(raw: string | null, role: UserRole): string {
  const fallback = isStaffRole(role) ? '/admin/dashboard' : '/student/home';
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return fallback;
  }
  return raw;
}

export function LoginPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, authLoading, setAuth } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F6F6FC] flex items-center justify-center text-sm text-slate-500">
        Verifying session...
      </div>
    );
  }

  if (user) {
    return <Navigate to={isStaffRole(user.role) ? '/admin/dashboard' : '/student/home'} replace />;
  }

  const rawRole = searchParams.get('role');
  const initialRole: UserRole =
    rawRole === 'admin' || rawRole === 'manager' || rawRole === 'faculty' ? rawRole : 'student';
  const redirectParam = searchParams.get('redirect');

  function handleAuthenticated(nextUser: UserProfile) {
    setAuth(nextUser);
    navigate(getSafeRedirect(redirectParam, nextUser.role), { replace: true });
  }

  return (
    <AuthPortal
      initialRole={initialRole}
      onBack={() => navigate('/')}
      onAuthenticated={handleAuthenticated}
    />
  );
}
