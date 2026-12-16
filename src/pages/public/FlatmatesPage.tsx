import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { ApiErrorCard } from '@/components/common/ApiErrorCard';
import { DevelopmentModeBanner } from '@/components/common/DevelopmentModeBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { FlatmateCardSkeleton } from '@/components/common/LoadingSkeletons';
import { FlatmateCard } from '@/components/flatmate/FlatmateCard';
import { FlatmateDetailDialog } from '@/components/flatmate/FlatmateDetailDialog';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { Button } from '@/components/ui/button';
import { ENV_CONFIG } from '@/constants/env';
import { FlatmateFilterBar } from '@/features/flatmates/FlatmateFilterBar';
import { useFlatmatesQuery } from '@/hooks/useFlatmatesQuery';
import { useSavedItems } from '@/hooks/useSavedItems';
import type {
  FlatmateCandidate,
  FlatmateFilters,
  FlatmateSortOption,
  SleepSchedule,
  WorkMode,
} from '@/types/domain';

const DEFAULT_PAGE_SIZE = 6;

export default function FlatmatesPage() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');
  const [workMode, setWorkMode] = useState<WorkMode | 'all'>('all');
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule | 'all'>('all');
  const [maxBudgetInput, setMaxBudgetInput] = useState('');
  const [sort, setSort] = useState<FlatmateSortOption>('newest');
  const [page, setPage] = useState(1);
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
      sort,
      page,
      pageSize: DEFAULT_PAGE_SIZE,
    }),
    [query, city, workMode, sleepSchedule, parsedBudget, sort, page],
  );

  const { data, isLoading, isError, error, refetch } = useFlatmatesQuery(filters);

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setWorkMode('all');
    setSleepSchedule('all');
    setMaxBudgetInput('');
    setSort('newest');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    query.trim() ||
      city !== 'all' ||
      workMode !== 'all' ||
      sleepSchedule !== 'all' ||
      parsedBudget !== undefined,
  );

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
          onQueryChange={(val) => {
            setQuery(val);
            setPage(1);
          }}
          city={city}
          onCityChange={(val) => {
            setCity(val);
            setPage(1);
          }}
          workMode={workMode}
          onWorkModeChange={(val) => {
            setWorkMode(val);
            setPage(1);
          }}
          sleepSchedule={sleepSchedule}
          onSleepScheduleChange={(val) => {
            setSleepSchedule(val);
            setPage(1);
          }}
          maxBudgetInput={maxBudgetInput}
          onMaxBudgetChange={(val) => {
            setMaxBudgetInput(val);
            setPage(1);
          }}
          sort={sort}
          onSortChange={(val) => {
            setSort(val);
            setPage(1);
          }}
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
            <ApiErrorCard
              error={error}
              fallbackPath="/flatmates"
              fallbackTitle="Unable to load flatmate profiles from FastAPI"
              onRetry={() => void refetch()}
            />
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                hasActiveFilters
                  ? 'No matching flatmate profiles'
                  : 'No flatmate profiles available yet'
              }
              description={
                ENV_CONFIG.developmentMockMode
                  ? 'Try widening your city, routine, or budget filter to view additional Phase 1 sample profiles.'
                  : hasActiveFilters
                    ? 'No opted-in flatmate profiles match your current city, routine, or budget filters.'
                    : 'FastAPI is connected, and there are currently no opted-in adult flatmate profiles available.'
              }
              actionLabel={hasActiveFilters ? 'Reset filters' : 'Refresh profiles'}
              onAction={hasActiveFilters ? resetFilters : () => void refetch()}
            />
          ) : (
            <>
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

              {/* Pagination */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
                <p className="text-sm text-slate-600 tabular-nums">
                  Page {data.pagination.page} of {data.pagination.totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={data.pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={data.pagination.page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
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
