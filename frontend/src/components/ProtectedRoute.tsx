import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { UserRole } from '../../../shared/types';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F6F6FC] flex items-center justify-center text-sm text-slate-600">
        Verifying secure session...
      </div>
    );
  }

  if (!user) {
    const defaultRole = allowedRoles.includes('admin') ? 'admin' : 'student';
    const params = new URLSearchParams({
      role: defaultRole,
      redirect: location.pathname + location.search,
    });
    return <Navigate to={`/login?${params.toString()}`} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'admin' || user.role === 'manager'
        ? '/admin/dashboard'
        : '/student/home';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
