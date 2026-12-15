import { Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ROUTES } from '@/constants/routes';

export default function RecommendationsPage() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      title="Personalized Recommendations"
      subtitle="Phase 1 placeholder for ranked property and flatmate recommendations."
      breadcrumbCurrent="Recommendations"
    >
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Phase 2 Recommendation Pipeline
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          In Phase 2, FastAPI will combine structured PostgreSQL filtering, Scikit-learn cosine
          similarity on lifestyle attributes, and Gemini-generated match rationales to rank
          accommodations and co-living partners. No synthetic AI rankings are fabricated in Phase 1.
        </p>
      </div>

      <EmptyState
        icon={Sparkles}
        title="Personalized ranking awaits backend integration"
        description="Configure your preference shell or explore our Phase 1 sample accommodation catalog."
        actionLabel="Configure Preferences"
        onAction={() => navigate(ROUTES.PREFERENCES)}
      />
    </DashboardLayout>
  );
}
