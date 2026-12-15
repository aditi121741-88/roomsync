import { FileCheck2, Lock } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

const VERIFICATION_STAGES = [
  {
    step: '01. Account Email & Phone Verification',
    status: 'Pending Phase 2 Supabase Auth',
    detail: 'Handled through Supabase Auth email confirmation and session tokens.',
  },
  {
    step: '02. Government / Student ID Upload',
    status: 'Pending Phase 2 Supabase Storage',
    detail: 'Encrypted private bucket storage with signed URLs managed by FastAPI.',
  },
  {
    step: '03. Property Ownership / Lease Proof',
    status: 'Pending Phase 2 Moderation',
    detail: 'Reviewed by platform administrators before verified badges are displayed.',
  },
];

export default function VerificationPage() {
  return (
    <DashboardLayout
      title="Verification Center"
      subtitle="Identity and property trust workflow shell. Verification checks are not active in Phase 1."
      breadcrumbCurrent="Verification"
    >
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-900">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Current Status: Not Connected (Phase 1)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              RoomSync never displays simulated verified badges. Document uploads and review
              transitions will activate once Supabase Storage and FastAPI endpoints are connected.
            </p>
          </div>
        </div>

        <div className="mt-6 divide-y divide-slate-200 border-t border-slate-200">
          {VERIFICATION_STAGES.map((stage) => (
            <div
              key={stage.step}
              className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{stage.step}</p>
                <p className="mt-0.5 text-xs text-slate-600">{stage.detail}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap">
                <FileCheck2 className="h-3.5 w-3.5" />
                {stage.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
