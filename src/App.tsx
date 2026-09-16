import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import LandingPage from '@/pages/LandingPage';
import RegisterPage from '@/pages/RegisterPage';
import LoginPage from '@/pages/LoginPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import VerifyEmailPage from '@/pages/VerifyEmailPage';
import ProfilePage from '@/pages/ProfilePage';
import ProviderDashboard from '@/pages/dashboards/ProviderDashboard';
import ReceiverDashboard from '@/pages/dashboards/ReceiverDashboard';
import AdminDashboard from '@/pages/dashboards/AdminDashboard';
import ListResourcePage from '@/pages/ListResourcePage';
import MyListingsPage from '@/pages/MyListingsPage';
import ResourceDetailsPage from '@/pages/ResourceDetailsPage';
import DiscoverResourcesPage from '@/pages/DiscoverResourcesPage';
import ResourceViewPage from '@/pages/ResourceViewPage';

function RedirectAuthenticated({ to }: { to: string }) {
  const { user, profile, loading } = useAuth();
  if (loading) return null;
  if (user) {
    if (!user.emailVerified) return <Navigate to="/verify-email" replace />;
    const dashboard = profile?.role ? `/${profile.role}/dashboard` : to;
    return <Navigate to={dashboard} replace />;
  }
  return null;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route
        path="/register"
        element={
          <>
            <RedirectAuthenticated to="/profile" />
            <RegisterPage />
          </>
        }
      />
      <Route
        path="/login"
        element={
          <>
            <RedirectAuthenticated to="/profile" />
            <LoginPage />
          </>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/provider/dashboard"
        element={
          <ProtectedRoute roles={['provider']}>
            <ProviderDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/provider/list-resource"
        element={
          <ProtectedRoute roles={['provider']}>
            <ListResourcePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/provider/listings"
        element={
          <ProtectedRoute roles={['provider']}>
            <MyListingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/provider/listings/:id"
        element={
          <ProtectedRoute roles={['provider', 'admin']}>
            <ResourceDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/provider/listings/:id/edit"
        element={
          <ProtectedRoute roles={['provider', 'admin']}>
            <ResourceDetailsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/receiver/dashboard"
        element={
          <ProtectedRoute roles={['receiver']}>
            <ReceiverDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/receiver/discover"
        element={
          <ProtectedRoute roles={['receiver']}>
            <DiscoverResourcesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/receiver/resource/:id"
        element={
          <ProtectedRoute roles={['receiver']}>
            <ResourceViewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute roles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
