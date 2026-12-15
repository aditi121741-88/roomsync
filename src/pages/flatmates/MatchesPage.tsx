import { Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ROUTES } from '@/constants/routes';

export default function MatchesPage() {
  const navigate = useNavigate();

  return (
    <DashboardLayout
      title="Flatmate Matches"
      subtitle="Mutual lifestyle matches shell powered by Scikit-learn vector similarity in Phase 2."
      breadcrumbCurrent="Matches"
    >
      <EmptyState
        icon={Users}
        title="Live flatmate matching is scheduled for Phase 2"
        description="Once lifestyle profiles are persisted in Supabase PostgreSQL and scored via FastAPI + Scikit-learn, mutual matches and intro requests will appear here. Meanwhile, browse sample profiles in Flatmate Discovery."
        actionLabel="Browse Sample Flatmates"
        onAction={() => navigate(ROUTES.FLATMATE_DISCOVERY)}
      />
    </DashboardLayout>
  );
}
