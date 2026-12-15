import { Info, ShieldAlert } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ENV_CONFIG } from '@/constants/env';
import { AdminModerationTable } from '@/features/admin/AdminModerationTable';
import { FIXTURE_MODERATION_QUEUE } from '@/services/api/fixtures';

export default function AdminDashboardPage() {
  const queueItems = ENV_CONFIG.developmentMockMode ? FIXTURE_MODERATION_QUEUE : [];

  return (
    <DashboardLayout
      title="Admin Console Shell"
      subtitle="Governance layout for user management, property moderation, verification queue, and reports."
      breadcrumbCurrent="Admin Console"
    >
      <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-800" />
        <p>
          <strong className="font-semibold text-slate-900">Phase 1 Read-Only Shell:</strong>{' '}
          Administrative RBAC enforcement and approval/rejection mutations are intentionally omitted
          in Phase 1 until FastAPI admin authorization is deployed.
        </p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Users Module</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">Phase 2 RBAC</p>
          <p className="mt-1 text-xs text-slate-600">Supabase Auth role sync</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Property Moderation</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {queueItems.filter((item) => item.queueType === 'property').length} sample items
          </p>
          <p className="mt-1 text-xs text-slate-600">
            {ENV_CONFIG.developmentMockMode ? 'Fixture queue preview' : 'Awaiting FastAPI'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Verification Queue</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {queueItems.filter((item) => item.queueType === 'verification').length} sample items
          </p>
          <p className="mt-1 text-xs text-slate-600">Document review shell</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-500">Flagged Reports</p>
          <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
            {queueItems.filter((item) => item.queueType === 'report').length} sample items
          </p>
          <p className="mt-1 text-xs text-slate-600">Resolution workflow shell</p>
        </div>
      </div>

      <Tabs defaultValue="moderation">
        <TabsList className="flex-wrap">
          <TabsTrigger value="moderation">Property Moderation</TabsTrigger>
          <TabsTrigger value="users">User Management</TabsTrigger>
          <TabsTrigger value="verification">Verification Queue</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="moderation">
          <AdminModerationTable items={queueItems} />
        </TabsContent>

        <TabsContent value="users">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">User Management Shell</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Directory and role controls (<span className="font-mono text-xs">seeker</span>,{' '}
              <span className="font-mono text-xs">owner</span>,{' '}
              <span className="font-mono text-xs">admin</span>) will query FastAPI{' '}
              <span className="font-mono text-xs">GET /api/v1/admin/users</span> in Phase 2.
            </p>
          </div>
        </TabsContent>

        <TabsContent value="verification">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900">Verification Queue Shell</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Identity and lease document inspection via time-limited Supabase Storage signed URLs
              will be connected in Phase 2.
            </p>
          </div>
        </TabsContent>

        <TabsContent value="reports">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <h2 className="text-base font-semibold">User & Listing Reports Shell</h2>
            </div>
            <p className="mt-1.5 text-sm text-slate-600">
              Abuse and listing-accuracy report triage will be wired to FastAPI moderation endpoints
              in Phase 2.
            </p>
          </div>
        </TabsContent>
      </Tabs>
    </DashboardLayout>
  );
}
