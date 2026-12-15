import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DevelopmentModeBanner } from '@/components/common/DevelopmentModeBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { PropertyCardSkeleton } from '@/components/common/LoadingSkeletons';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailDialog } from '@/components/property/PropertyDetailDialog';
import { Button } from '@/components/ui/button';
import { PropertyFilterBar } from '@/features/properties/PropertyFilterBar';
import { usePropertiesQuery } from '@/hooks/usePropertiesQuery';
import { useSavedItems } from '@/hooks/useSavedItems';
import { ENV_CONFIG } from '@/constants/env';
import { SUPPORTED_LOCALITIES } from '@/constants/locations';
import { ApiError } from '@/services/api/client';
import type {
  FurnishingType,
  PropertyCategory,
  PropertyFilters,
  PropertyListing,
  PropertySortOption,
} from '@/types/domain';

const DEFAULT_PAGE_SIZE = 6;

function parseBudgetValue(raw: string): number | undefined {
  if (!raw.trim()) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

export default function ExplorePage() {
  const [searchParams] = useSearchParams();
  const paramQuery = searchParams.get('q') ?? '';
  const paramCity = searchParams.get('city') ?? 'all';

  const [query, setQuery] = useState(paramQuery);
  const [city, setCity] = useState(paramCity);
  const [locality, setLocality] = useState('all');
  const [minBudgetInput, setMinBudgetInput] = useState('');
  const [maxBudgetInput, setMaxBudgetInput] = useState('');
  const [category, setCategory] = useState<PropertyCategory | 'all'>('all');
  const [furnishing, setFurnishing] = useState<FurnishingType | 'all'>('all');
  const [sort, setSort] = useState<PropertySortOption>('recommended');
  const [page, setPage] = useState(1);
  const [isPreviewingLoading, setIsPreviewingLoading] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<PropertyListing | null>(null);

  const { savedPropertyIds, toggleSavedProperty } = useSavedItems();

  useEffect(() => {
    setQuery(paramQuery);
    setCity(paramCity);
    setLocality('all');
    setPage(1);
  }, [paramQuery, paramCity]);

  const availableLocalities = useMemo(() => {
    if (city !== 'all' && SUPPORTED_LOCALITIES[city]) {
      return SUPPORTED_LOCALITIES[city];
    }
    return Object.values(SUPPORTED_LOCALITIES).flat();
  }, [city]);

  const minBudget = parseBudgetValue(minBudgetInput);
  const maxBudget = parseBudgetValue(maxBudgetInput);
  const budgetRangeError =
    minBudget !== undefined && maxBudget !== undefined && minBudget > maxBudget
      ? 'Minimum rent cannot exceed maximum rent.'
      : null;

  const filters: PropertyFilters = useMemo(
    () => ({
      query,
      city,
      locality,
      minBudget,
      maxBudget,
      category,
      furnishing,
      sort,
      page,
      pageSize: DEFAULT_PAGE_SIZE,
    }),
    [query, city, locality, minBudget, maxBudget, category, furnishing, sort, page],
  );

  const { data, isLoading, isError, error, refetch } = usePropertiesQuery(filters, 0);

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    setLocality('all');
    setPage(1);
  };

  const resetFilters = () => {
    setQuery('');
    setCity('all');
    setLocality('all');
    setMinBudgetInput('');
    setMaxBudgetInput('');
    setCategory('all');
    setFurnishing('all');
    setSort('recommended');
    setPage(1);
  };

  const triggerLoadingPreview = () => {
    if (isPreviewingLoading) return;
    setIsPreviewingLoading(true);
    globalThis.setTimeout(() => {
      setIsPreviewingLoading(false);
    }, 900);
  };

  const showSkeletons = isLoading || isPreviewingLoading;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6">
          <DevelopmentModeBanner context="Explore listings are clearly labeled Phase 1 development fixtures, not live rental inventory." />
        </div>

        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore Accommodation
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Filter by city, locality, monthly rent range, property type, and furnishing level.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPreviewingLoading}
              onClick={triggerLoadingPreview}
            >
              {isPreviewingLoading ? 'Previewing loading...' : 'Preview loading state'}
            </Button>
          </div>
        </div>

        <PropertyFilterBar
          query={query}
          onQueryChange={(val) => {
            setQuery(val);
            setPage(1);
          }}
          city={city}
          onCityChange={handleCityChange}
          locality={locality}
          onLocalityChange={(val) => {
            setLocality(val);
            setPage(1);
          }}
          availableLocalities={availableLocalities}
          category={category}
          onCategoryChange={(val) => {
            setCategory(val);
            setPage(1);
          }}
          furnishing={furnishing}
          onFurnishingChange={(val) => {
            setFurnishing(val);
            setPage(1);
          }}
          minBudgetInput={minBudgetInput}
          onMinBudgetChange={(val) => {
            setMinBudgetInput(val);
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
          budgetRangeError={budgetRangeError}
          totalMatched={data?.pagination.totalItems ?? 0}
          isLoading={showSkeletons}
          onReset={resetFilters}
        />

        {/* Results Grid */}
        <section aria-label="Accommodation results" className="mt-8">
          {showSkeletons ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <PropertyCardSkeleton key={index} />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
              <AlertCircle className="mx-auto h-8 w-8 text-red-600" />
              <h2 className="mt-3 text-base font-semibold text-slate-900">
                Unable to load listings from FastAPI
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-sm text-slate-600">
                {error instanceof Error
                  ? error.message
                  : 'Unexpected API error while querying FastAPI.'}
              </p>
              <div className="mx-auto mt-4 max-w-xl rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left font-mono text-xs text-slate-700">
                <div>
                  <span className="font-semibold text-slate-900">Endpoint:</span>{' '}
                  {error instanceof ApiError && error.endpoint
                    ? `${error.method ?? 'GET'} ${error.endpoint}`
                    : `GET ${ENV_CONFIG.apiBaseUrl}/properties`}
                </div>
                <div className="mt-1">
                  <span className="font-semibold text-slate-900">Status:</span>{' '}
                  {error instanceof ApiError
                    ? error.status > 0
                      ? `HTTP ${error.status} (${error.code})`
                      : error.code
                    : 'UNKNOWN_ERROR'}
                </div>
              </div>
              <Button onClick={() => void refetch()} variant="outline" className="mt-5">
                Retry request
              </Button>
            </div>
          ) : !data || data.items.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No matching properties found"
              description={
                ENV_CONFIG.developmentMockMode
                  ? 'No Phase 1 sample fixtures match your current city, budget, or furnishing criteria.'
                  : 'No live properties match your current city, budget, or furnishing criteria.'
              }
              actionLabel="Clear all filters"
              onAction={resetFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {data.items.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    isSaved={savedPropertyIds.includes(property.id)}
                    onToggleSave={toggleSavedProperty}
                    onSelect={setSelectedProperty}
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

      <PropertyDetailDialog
        property={selectedProperty}
        open={Boolean(selectedProperty)}
        onOpenChange={(open) => {
          if (!open) setSelectedProperty(null);
        }}
        isSaved={selectedProperty ? savedPropertyIds.includes(selectedProperty.id) : false}
        onToggleSave={toggleSavedProperty}
      />
    </PublicLayout>
  );
}
