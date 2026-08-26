import { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/lib/types';
import { Recycle } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: UserRole[];
}

export default function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 gap-4">
        <div className="relative">
          <Recycle className="text-forest-600 animate-spin-slow" size={40} />
        </div>
        <p className="text-sm font-medium text-stone-500">Loading your workspace…</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!user.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (roles && profile && !roles.includes(profile.role)) {
    const fallback =
      profile.role === 'admin'
        ? '/admin/dashboard'
        : profile.role === 'provider'
          ? '/provider/dashboard'
          : '/receiver/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
