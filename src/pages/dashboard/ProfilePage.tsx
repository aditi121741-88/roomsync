import { AlertCircle, Loader2, UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth';
import { ApiError } from '@/services/api/client';

export default function ProfilePage() {
  const { authUser, profile, isProfileLoading, profileError, refreshProfile } = useAuth();

  const displayName =
    profile?.fullName ||
    (typeof authUser?.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : null) ||
    authUser?.email ||
    'Signed-in user';

  return (
    <DashboardLayout
      title="User Profile"
      subtitle="Authenticated identity synchronized via Supabase Auth and FastAPI GET /api/v1/users/me."
      breadcrumbCurrent="Profile"
    >
      {profileError ? (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm"
        >
          <div className="flex items-start gap-2.5 text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold text-slate-900">Unable to load FastAPI user profile</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {profileError instanceof ApiError && profileError.status > 0
                  ? `HTTP ${profileError.status} (${profileError.code}): ${profileError.message}`
                  : profileError.message}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refreshProfile()}>
            Retry
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4">
          <div className="flex flex-col items-start">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <UserCircle className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{displayName}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {profile?.email ?? authUser?.email ?? 'Authenticated account'}
            </p>
            {profile ? (
              <p className="mt-3 text-xs text-slate-500">
                Account status: {profile.accountStatus} · Visibility: {profile.profileVisibility}
              </p>
            ) : null}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.VERIFICATION}>Verification status</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Profile Details</h2>
              <p className="mt-1 text-sm text-slate-600">
                Loaded from FastAPI <span className="font-mono text-xs">GET /api/v1/users/me</span>.
              </p>
            </div>
            {isProfileLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-blue-800" />
            ) : null}
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Display Name</dt>
              <dd className="mt-1 font-medium text-slate-900">{displayName}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Primary Role</dt>
              <dd className="mt-1 font-medium capitalize text-slate-900">
                {profile?.role ?? 'Pending backend sync'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">City</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {profile?.city || 'Not specified'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Occupation</dt>
              <dd className="mt-1 font-medium text-slate-900">
                {profile?.occupation || 'Not specified'}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </DashboardLayout>
  );
}
