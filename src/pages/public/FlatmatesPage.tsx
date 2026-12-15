import { useMemo, useState } from 'react';
import { AlertCircle, Users } from 'lucide-react';
import { DevelopmentModeBanner } from '@/components/common/DevelopmentModeBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { FlatmateCardSkeleton } from '@/components/common/LoadingSkeletons';
import { FlatmateCard } from '@/components/flatmate/FlatmateCard';
import { FlatmateDetailDialog } from '@/components/flatmate/FlatmateDetailDialog';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { FlatmateFilterBar } from '@/features/flatmates/FlatmateFilterBar';
import { useFlatmatesQuery } from '@/hooks/useFlatmatesQuery';
import { useSavedItems } from '@/hooks/useSavedItems';
import type {
  FlatmateCandidate,
  FlatmateFilters,
  SleepSchedule,
  WorkMode,
} from '@/types/domain';

export default function FlatmatesPage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [workMode, setWorkMode] = useState<WorkMode | 'all'>('all');
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule | 'all'>('all');
  const [maxBudgetInput, setMaxBudgetInput] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState<FlatmateCandidate | null>(null);

  const { savedFlatmateIds, toggleSavedFlatmate } = useSavedItems();

  const parsedBudget =
    maxBudgetInput.trim() && Number.isFinite(Number(maxBudgetInput)) && Number(maxBudgetInput) >= 0
      ? Number(maxBudgetInput)
      : undefined;

  const filters: FlatmateFilters = useMemo(
    () => ({
      query,
      city,
      workMode,
      sleepSchedule,
      maxBudget: parsedBudget,
    }),
    [query, city, workMode, sleepSchedule, parsedBudget],
  );

  const { data, isLoading, isError, error, refetch } = useFlatmatesQuery(filters);

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setWorkMode('all');
    setSleepSchedule('all');
    setMaxBudgetInput('');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <DevelopmentModeBanner context="Compatibility percentages shown below are static Phase 1 sample placeholders until the Scikit-learn FastAPI matching service connects." />
        </div>

        <div className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Flatmate Discovery
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Compare lifestyle routines, work modes, target localities, and monthly budget ceilings.
          </p>
        </div>

        <FlatmateFilterBar
          query={query}
          onQueryChange={setQuery}
          city={city}
          onCityChange={setCity}
          workMode={workMode}
          onWorkModeChange={setWorkMode}
          sleepSchedule={sleepSchedule}
          onSleepScheduleChange={setSleepSchedule}
          maxBudgetInput={maxBudgetInput}
          onMaxBudgetChange={setMaxBudgetInput}
          totalMatched={data?.pagination.totalItems ?? 0}
          isLoading={isLoading}
          onReset={resetFilters}
        />

        {/* Flatmates Grid */}
        <section aria-label="Flatmate profiles" className="mt-8">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <FlatmateCardSkeleton key={index} />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                Unable to load flatmate profiles
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                {error instanceof Error ? error.message : 'FastAPI request failed.'}
              </p>
              <Button onClick={() => void refetch()} variant="outline" className="mt-5">
                Retry request
              </Button>
            </div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No matching flatmate profiles"
              description="Try widening your city, routine, or budget filter to view additional Phase 1 sample profiles."
              actionLabel="Reset filters"
              onAction={resetFilters}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {data.items.map((candidate) => (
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
      </div>

      <FlatmateDetailDialog
        candidate={selectedCandidate}
        open={Boolean(selectedCandidate)}
        onOpenChange={(open) => {
          if (!open) setSelectedCandidate(null);
        }}
        isSaved={selectedCandidate ? savedFlatmateIds.includes(selectedCandidate.id) : false}
        onToggleSave={toggleSavedFlatmate}
      />
    </PublicLayout>
  );
}
