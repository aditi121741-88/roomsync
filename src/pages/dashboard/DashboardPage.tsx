import { useState } from 'react';
import { AlertCircle, ArrowRight, Bookmark, CheckCircle2, Clock, Sparkles, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { FlatmateCard } from '@/components/flatmate/FlatmateCard';
import { FlatmateDetailDialog } from '@/components/flatmate/FlatmateDetailDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailDialog } from '@/components/property/PropertyDetailDialog';
import { Button } from '@/components/ui/button';
import { ENV_CONFIG } from '@/constants/env';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth';
import { useSavedItems } from '@/hooks/useSavedItems';
import { ApiError } from '@/services/api/client';
import {
  FIXTURE_ACTIVITY,
  FIXTURE_FLATMATES,
  FIXTURE_PROPERTIES,
} from '@/services/api/fixtures';
import type { FlatmateCandidate, PropertyListing } from '@/types/domain';

export default function DashboardPage() {
  const { profile, authUser, isProfileLoading, profileError, refreshProfile } = useAuth();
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

  const displayName =
    profile?.fullName ||
    (typeof authUser?.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : null) ||
    authUser?.email ||
    'Account';

  return (
    <DashboardLayout
      title={`Welcome, ${displayName}`}
      subtitle="Authenticated RoomSync workspace backed by Supabase Auth and FastAPI."
      breadcrumbCurrent="Dashboard"
    >
      {profileError ? (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm"
        >
          <div className="flex items-start gap-2.5 text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold text-slate-900">
                Unable to load user profile from FastAPI (`GET /api/v1/users/me`)
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {profileError instanceof ApiError && profileError.status > 0
                  ? `HTTP ${profileError.status} (${profileError.code}): ${profileError.message}`
                  : profileError.message}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refreshProfile()}>
            Retry profile fetch
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Account Status Summary */}
        <section
          aria-label="Account summary"
          className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Account Summary</h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {isProfileLoading
                  ? 'Loading verified profile from FastAPI...'
                  : profile
                    ? `Signed in as ${profile.fullName} (${profile.role})`
                    : 'Supabase session active; awaiting FastAPI profile sync.'}
              </p>
            </div>
            {profile ? (
              <span className="font-mono text-xs font-semibold uppercase text-teal-800">
                {profile.accountStatus}
              </span>
            ) : null}
          </div>

          <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                Supabase Auth session active
              </span>
              <span className="text-xs text-slate-500">{authUser?.email ?? 'Authenticated'}</span>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                {profile ? (
                  <CheckCircle2 className="h-4 w-4 text-teal-700" />
                ) : (
                  <Clock className="h-4 w-4 text-slate-400" />
                )}
                FastAPI profile record (`GET /api/v1/users/me`)
              </span>
              <Link to={ROUTES.PROFILE} className="text-xs font-medium text-blue-800 hover:underline">
                View profile
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                Browse live accommodation listings
              </span>
              <Link to={ROUTES.EXPLORE} className="text-xs font-medium text-blue-800 hover:underline">
                Explore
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
            Workspace status and account activity.
          </p>
          {activityItems.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">
              No recent activity recorded yet. Activity feeds will populate as enquiries and matches
              are wired in later phases.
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
      <section aria-label="Recommended properties" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              {isMockMode ? 'Recommended Properties (Sample Fixture Preview)' : 'Recommended Properties'}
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
              title="No personalized property recommendations yet"
              description="Personalized ranking connects in Phase 3. Browse live properties on the Explore page."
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
      <section aria-label="Flatmate recommendations" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-teal-700" />
            <h2 className="text-lg font-semibold text-slate-900">
              {isMockMode ? 'Flatmate Suggestions (Sample Placeholder Data)' : 'Flatmate Suggestions'}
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
              description="Flatmate compatibility matching connects in Phase 3 via FastAPI."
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
