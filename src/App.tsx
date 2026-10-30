import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import AuthChoicePage from '@/pages/AuthChoicePage';
import RegisterPage from '@/pages/RegisterPage';
import LoginPage from '@/pages/LoginPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import VerifyEmailPage from '@/pages/VerifyEmailPage';
import ProfilePage from '@/pages/ProfilePage';
import ProviderDashboard from '@/pages/dashboards/ProviderDashboard';
import CollectedResourcesPage from '@/pages/CollectedResourcesPage';
import ReceiverDashboard from '@/pages/dashboards/ReceiverDashboard';
import AdminDashboard from '@/pages/dashboards/AdminDashboard';
import ListResourcePage from '@/pages/ListResourcePage';
import MyListingsPage from '@/pages/MyListingsPage';
import ResourceDetailsPage from '@/pages/ResourceDetailsPage';
import DiscoverResourcesPage from '@/pages/DiscoverResourcesPage';
import ResourceViewPage from '@/pages/ResourceViewPage';
import MyRequestsPage from '@/pages/MyRequestsPage';
import DashboardChoicePage from '@/pages/DashboardChoicePage';
import ProviderRequestsPage from '@/pages/ProviderRequestsPage';
import SmartMatchesPage from '@/pages/SmartMatchesPage';
import PickupTripsPage from '@/pages/PickupTripsPage';
import VITCampusEntryButton from '@/components/VITCampusEntryButton';
import VITCampusAccessPage from '@/pages/VITCampusAccessPage';
import VITCampusDashboardPage from '@/pages/VITCampusDashboardPage';
import VITProviderPage from '@/pages/VITProviderPage';
import VITReceiverPage from '@/pages/VITReceiverPage';
import VITListItemPage from '@/pages/VITListItemPage';
import VITStudentRequestsPage from '@/pages/VITStudentRequestsPage';
import SavedResourcesPage from '@/pages/SavedResourcesPage';
import SuppliersPage from '@/pages/SuppliersPage';
import ActivityCalendarPage from '@/pages/ActivityCalendarPage';
import EcoImpactPage from '@/pages/EcoImpactPage';

function AppRoutes() {
  return (
    <>
      <VITCampusEntryButton />
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/welcome" element={<AuthChoicePage />} />
        <Route path="/vit" element={<Navigate to="/vit/access" replace />} />
        <Route path="/vit/access" element={<VITCampusAccessPage />} />
        <Route
          path="/vit/dashboard"
          element={
            <ProtectedRoute>
              <VITCampusDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/provider"
          element={
            <ProtectedRoute>
              <VITProviderPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/provider/list"
          element={
            <ProtectedRoute>
              <VITListItemPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/list-item"
          element={
            <ProtectedRoute>
              <VITListItemPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/provider/requests"
          element={
            <ProtectedRoute>
              <VITStudentRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/student-requests"
          element={
            <ProtectedRoute>
              <VITStudentRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/requests"
          element={
            <ProtectedRoute>
              <VITStudentRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vit/receiver"
          element={
            <ProtectedRoute>
              <VITReceiverPage />
            </ProtectedRoute>
          }
        />

        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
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
          path="/dashboard-choice"
          element={
            <ProtectedRoute roles={['provider', 'receiver']}>
              <DashboardChoicePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/my-requests"
          element={
            <ProtectedRoute roles={['provider', 'receiver']}>
              <MyRequestsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/activity-calendar"
          element={
            <ProtectedRoute roles={['provider', 'receiver']}>
              <ActivityCalendarPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/impact"
          element={
            <ProtectedRoute roles={['provider', 'receiver']}>
              <EcoImpactPage />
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
          path="/provider/collected-resources"
          element={
            <ProtectedRoute roles={['provider']}>
              <CollectedResourcesPage />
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
          path="/provider/requests"
          element={
            <ProtectedRoute roles={['provider']}>
              <ProviderRequestsPage />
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
          path="/provider/listings/:id/matches"
          element={
            <ProtectedRoute roles={['provider']}>
              <SmartMatchesPage />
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
          path="/receiver/saved"
          element={
            <ProtectedRoute roles={['receiver']}>
              <SavedResourcesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receiver/suppliers"
          element={
            <ProtectedRoute roles={['receiver']}>
              <SuppliersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receiver/requests"
          element={
            <ProtectedRoute roles={['receiver']}>
              <MyRequestsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receiver/pickup-trips"
          element={
            <ProtectedRoute roles={['receiver']}>
              <PickupTripsPage />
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
    </>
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
