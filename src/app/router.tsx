import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from '@/components/auth/ProtectedRoute';
import { ROUTES } from '@/constants/routes';
import AdminDashboardPage from '@/pages/admin/AdminDashboardPage';
import AssistantPage from '@/pages/assistant/AssistantPage';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import PreferencesPage from '@/pages/dashboard/PreferencesPage';
import ProfilePage from '@/pages/dashboard/ProfilePage';
import RecommendationsPage from '@/pages/dashboard/RecommendationsPage';
import VerificationPage from '@/pages/dashboard/VerificationPage';
import MatchesPage from '@/pages/flatmates/MatchesPage';
import MyListingsPage from '@/pages/properties/MyListingsPage';
import SavedPage from '@/pages/properties/SavedPage';
import AboutPage from '@/pages/public/AboutPage';
import ExplorePage from '@/pages/public/ExplorePage';
import FlatmatesPage from '@/pages/public/FlatmatesPage';
import LandingPage from '@/pages/public/LandingPage';
import NotFoundPage from '@/pages/public/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public & Marketing Routes */}
      <Route path={ROUTES.HOME} element={<LandingPage />} />
      <Route path={ROUTES.EXPLORE} element={<ExplorePage />} />
      <Route path={ROUTES.FLATMATE_DISCOVERY} element={<FlatmatesPage />} />
      <Route path={ROUTES.ABOUT} element={<AboutPage />} />

      {/* Authentication Routes */}
      <Route element={<PublicOnlyRoute />}>
        <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
      </Route>

      {/* Protected Workspace Routes */}
      <Route element={<ProtectedRoute />}>
        <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
        <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
        <Route path={ROUTES.PREFERENCES} element={<PreferencesPage />} />
        <Route path={ROUTES.MY_LISTINGS} element={<MyListingsPage />} />
        <Route path={ROUTES.SAVED} element={<SavedPage />} />
        <Route path={ROUTES.MATCHES} element={<MatchesPage />} />
        <Route path={ROUTES.RECOMMENDATIONS} element={<RecommendationsPage />} />
        <Route path={ROUTES.ASSISTANT} element={<AssistantPage />} />
        <Route path={ROUTES.VERIFICATION} element={<VerificationPage />} />
      </Route>

      {/* Protected Administration Route */}
      <Route element={<ProtectedRoute requiredRoles={['admin']} />}>
        <Route path={ROUTES.ADMIN} element={<AdminDashboardPage />} />
      </Route>

      {/* Fallback */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
