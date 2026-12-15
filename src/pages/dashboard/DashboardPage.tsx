import { useState } from 'react';
import { ArrowRight, Bookmark, CheckCircle2, Clock, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FlatmateCard } from '@/components/flatmate/FlatmateCard';
import { FlatmateDetailDialog } from '@/components/flatmate/FlatmateDetailDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailDialog } from '@/components/property/PropertyDetailDialog';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { ENV_CONFIG } from '@/constants/env';
import { ROUTES } from '@/constants/routes';
import { useSavedItems } from '@/hooks/useSavedItems';
import {
  FIXTURE_ACTIVITY,
  FIXTURE_FLATMATES,
  FIXTURE_PROPERTIES,
} from '@/services/api/fixtures';
import type { FlatmateCandidate, PropertyListing } from '@/types/domain';

export default function DashboardPage() {
  const { savedPropertyIds, savedFlatmateIds, toggleSavedProperty, toggleSavedFlatmate } =
    useSavedItems();
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<FlatmateCandidate | null>(null);

  const isMockMode = ENV_CONFIG.developmentMockMode;
  const recommendedProperties = isMockMode ? FIXTURE_PROPERTIES.slice(0, 2) : [];
  const recommendedFlatmates = isMockMode ? FIXTURE_FLATMATES.slice(0, 2) : [];
  const activityItems = isMockMode ? FIXTURE_ACTIVITY : [];
  const savedProperties = isMockMode
    ? FIXTURE_PROPERTIES.filter((p) => savedPropertyIds.includes(p.id))
    : [];

  return (
    <DashboardLayout
      title="User Dashboard"
      subtitle="Unauthenticated Phase 1 workspace shell summarizing planned dashboard sections."
      breadcrumbCurrent="Dashboard"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Profile Completion Placeholder */}
        <section
          aria-label="Profile completion"
          className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Profile Completion (Phase 1 Shell)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Complete these steps once Supabase Auth and FastAPI connect in Phase 2.
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-blue-900 tabular-nums">
              35%
            </span>
          </div>

          <div
            aria-label="Profile completion progress"
            className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div className="h-full w-[35%] rounded-full bg-blue-800" />
          </div>

          <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Explore Phase 1 marketplace structure
              </span>
              <span className="text-xs text-slate-500">Ready</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                Connect lifestyle preferences
              </span>
              <Link to={ROUTES.PREFERENCES} className="text-xs font-medium text-blue-800 hover:underline">
                Open shell
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                Submit identity verification
              </span>
              <Link to={ROUTES.VERIFICATION} className="text-xs font-medium text-blue-800 hover:underline">
                View requirements
              </Link>
            </li>
          </ul>
        </section>

        {/* Recent Activity Section */}
        <section
          aria-label="Recent activity"
          className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5"
        >
          <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Workspace status and Phase 1 milestones.
          </p>
          {activityItems.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">
              No activity loaded. Connect FastAPI and Supabase Auth in Phase 2 or enable
              VITE_DEVELOPMENT_MOCK_MODE=true locally.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {activityItems.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{item.title}</p>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.detail}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Saved Items Section */}
      <section aria-label="Saved items" className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bookmark className="h-4 w-4 text-blue-800" />
            <h2 className="text-base font-semibold text-slate-900">Saved Items</h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {savedPropertyIds.length} properties · {savedFlatmateIds.length} flatmates
            </span>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to={ROUTES.SAVED}>Manage saved items</Link>
          </Button>
        </div>

        {savedProperties.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            No properties bookmarked yet. Save listings on the Explore page to view them here.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {savedProperties.slice(0, 2).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-600">
                    {item.locality}, {item.city}
                  </p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setSelectedProperty(item)}>
                  Inspect
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recommended Properties Section */}
      <section aria-label="Sample recommended properties" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              Recommended Properties (Sample Fixture Preview)
            </h2>
          </div>
          <Link
            to={ROUTES.EXPLORE}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
          >
            Explore all
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recommendedProperties.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Sparkles}
              title="No recommended properties loaded"
              description="Mock mode is disabled. Connect FastAPI /api/v1 endpoints in Phase 2 to populate personalized property recommendations."
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            {recommendedProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={savedPropertyIds.includes(property.id)}
                onToggleSave={toggleSavedProperty}
                onSelect={setSelectedProperty}
              />
            ))}
          </div>
        )}
      </section>

      {/* Flatmate Recommendation Section */}
      <section aria-label="Sample flatmate recommendations" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-teal-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              Flatmate Suggestions (Sample Placeholder Data)
            </h2>
          </div>
          <Link
            to={ROUTES.FLATMATE_DISCOVERY}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-800 hover:underline"
          >
            View all flatmates
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recommendedFlatmates.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Users}
              title="No flatmate suggestions loaded"
              description="Mock mode is disabled. Connect FastAPI + Scikit-learn matching endpoints in Phase 2 to view flatmate suggestions."
            />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
            {recommendedFlatmates.map((candidate) => (
              <FlatmateCard
                key={candidate.id}
                candidate={candidate}
                isSaved={savedFlatmateIds.includes(candidate.id)}
                onToggleSave={toggleSavedFlatmate}
                onSelect={setSelectedCandidate}
              />
            ))}
          </div>
        )}
      </section>

      <PropertyDetailDialog
        property={selectedProperty}
        open={Boolean(selectedProperty)}
        onOpenChange={(open) => {
          if (!open) setSelectedProperty(null);
        }}
        isSaved={selectedProperty ? savedPropertyIds.includes(selectedProperty.id) : false}
        onToggleSave={toggleSavedProperty}
      />

      <FlatmateDetailDialog
        candidate={selectedCandidate}
        open={Boolean(selectedCandidate)}
        onOpenChange={(open) => {
          if (!open) setSelectedCandidate(null);
        }}
        isSaved={selectedCandidate ? savedFlatmateIds.includes(selectedCandidate.id) : false}
        onToggleSave={toggleSavedFlatmate}
      />
    </DashboardLayout>
  );
}
