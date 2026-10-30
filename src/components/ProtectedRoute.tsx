import { type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/lib/types';
import { hasRole } from '@/lib/roles';
import { isVITStudentEmail } from '@/lib/vitCampus';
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-white text-stone-900 gap-4">
        <div className="relative">
          <Recycle className="text-[#88BDF2] animate-spin-slow" size={40} />
        </div>
        <p className="text-sm font-medium text-stone-500">Loading your workspace…</p>
      </div>
    );
  }

  if (!user) {
    if (location.pathname.startsWith('/vit')) {
      return <Navigate to="/vit/access" replace />;
    }
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!user.emailVerified && !isVITStudentEmail(user.email)) {
    return <Navigate to="/verify-email" replace />;
  }

  if (!profile) {
    return <Navigate to="/profile" replace />;
  }

  if (roles && !roles.some((role) => hasRole(profile, role))) {
    const fallback =
      hasRole(profile, 'admin')
        ? '/admin/dashboard'
        : hasRole(profile, 'provider')
          ? '/provider/dashboard'
          : hasRole(profile, 'receiver')
            ? '/receiver/dashboard'
            : '/profile';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
