import { UserCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants/routes';

export default function ProfilePage() {
  return (
    <DashboardLayout
      title="User Profile"
      subtitle="Account identity and verification shell prepared for Supabase Auth & FastAPI."
      breadcrumbCurrent="Profile"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-4">
          <div className="flex flex-col items-start">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <UserCircle className="h-8 w-8" />
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">Guest Preview User</h2>
            <p className="mt-1 text-sm text-slate-600">Phase 1 Frontend Shell</p>
            <p className="mt-3 text-xs text-slate-500">
              Verification status: Not verified (Phase 1)
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild size="sm" variant="primary">
              <Link to={ROUTES.LOGIN}>Sign in</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={ROUTES.VERIFICATION}>Verification shell</Link>
            </Button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-8">
          <h2 className="text-base font-semibold text-slate-900">Profile Schema Fields</h2>
          <p className="mt-1 text-sm text-slate-600">
            In Phase 2, these fields synchronize with Supabase PostgreSQL via FastAPI
            <span className="font-mono text-xs"> GET/PATCH /api/v1/users/me</span>.
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Display Name</dt>
              <dd className="mt-1 font-medium text-slate-900">Pending authentication</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Primary Role</dt>
              <dd className="mt-1 font-medium text-slate-900">Seeker / Owner (selectable)</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Preferred City</dt>
              <dd className="mt-1 font-medium text-slate-900">Configure in Preferences shell</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Identity Check</dt>
              <dd className="mt-1 font-medium text-slate-900">Not connected in Phase 1</dd>
            </div>
          </dl>
        </div>
      </div>
    </DashboardLayout>
  );
}
