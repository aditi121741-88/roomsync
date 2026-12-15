import { AlertCircle, Loader2, ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth';
import { ApiError } from '@/services/api/client';
import type { UserRole } from '@/types/domain';

interface ProtectedRouteProps {
  requiredRoles?: UserRole[];
}

function getSafeRedirectTarget(state: unknown): string {
  if (
    state &&
    typeof state === 'object' &&
    'from' in state &&
    state.from &&
    typeof state.from === 'object' &&
    'pathname' in state.from &&
    typeof state.from.pathname === 'string'
  ) {
    const pathname = state.from.pathname;
    if (pathname.startsWith('/') && !pathname.startsWith('//')) {
      return pathname;
    }
  }
  return ROUTES.DASHBOARD;
}

export function ProtectedRoute({ requiredRoles }: ProtectedRouteProps) {
  const {
    isAuthenticated,
    isLoading,
    isProfileLoading,
    profile,
    profileError,
    refreshProfile,
    signOut,
  } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Restoring authentication session"
        className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-slate-600"
      >
        <Loader2 className="h-6 w-6 animate-spin text-blue-800" />
        <p className="mt-3 text-sm font-medium">Checking your session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (requiredRoles && requiredRoles.length > 0) {
    if (isProfileLoading) {
      return (
        <div
          role="status"
          aria-label="Verifying account permissions"
          className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-slate-600"
        >
          <Loader2 className="h-6 w-6 animate-spin text-blue-800" />
          <p className="mt-3 text-sm font-medium">Verifying account permissions...</p>
        </div>
      );
    }

    if (profileError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-6 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
            <h1 className="mt-3 text-lg font-semibold text-slate-900">
              Unable to verify permissions
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {profileError instanceof ApiError && profileError.status > 0
                ? `FastAPI returned HTTP ${profileError.status}: ${profileError.message}`
                : profileError.message}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button variant="outline" size="sm" onClick={() => void refreshProfile()}>
                Retry
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </div>
        </div>
      );
    }

    const hasRequiredRole =
      Boolean(profile) &&
      requiredRoles.some(
        (role) => profile?.role === role || profile?.roles.includes(role),
      );

    if (!hasRequiredRole) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-amber-600" />
            <h1 className="mt-3 text-lg font-semibold text-slate-900">
              Administrator access required
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Your account does not hold the required role for this route.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button asChild variant="primary" size="sm">
                <Link to={ROUTES.DASHBOARD}>Return to Dashboard</Link>
              </Button>
            </div>
          </div>
        </div>
      );
    }
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Restoring authentication session"
        className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-slate-600"
      >
        <Loader2 className="h-6 w-6 animate-spin text-blue-800" />
        <p className="mt-3 text-sm font-medium">Checking your session...</p>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={getSafeRedirectTarget(location.state)} replace />;
  }

  return <Outlet />;
}
