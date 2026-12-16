import { ENV_CONFIG } from '@/constants/env';
import { ApiError, apiClient } from '@/services/api/client';
import { FIXTURE_FLATMATES } from '@/services/api/fixtures';
import type { PaginatedResponse } from '@/types/api';
import type {
  CleanlinessLevel,
  FlatmateCandidate,
  FlatmateFilters,
  GuestsFrequency,
  SleepSchedule,
  WorkMode,
} from '@/types/domain';

export interface BackendFlatmateLifestyle {
  sleep_schedule?: string | null;
  cleanliness?: string | null;
  work_mode?: string | null;
  smoking_allowed?: boolean | null;
  pets_friendly?: boolean | null;
  guests_frequency?: string | null;
}

export interface BackendFlatmateItem {
  id: string;
  display_name?: string | null;
  initials?: string | null;
  avatar_url?: string | null;
  age_range?: string | null;
  occupation?: string | null;
  preferred_city?: string | null;
  preferred_locality?: string | null;
  preferred_localities?: string[] | null;
  min_budget?: number | null;
  max_budget?: number | null;
  move_in_date?: string | null;
  move_in_window?: string | null;
  bio?: string | null;
  lifestyle?: BackendFlatmateLifestyle | null;
  updated_at?: string | null;
}

interface BackendPaginationMeta {
  page: number;
  page_size?: number;
  pageSize?: number;
  total?: number;
  totalItems?: number;
  total_pages?: number;
  totalPages?: number;
}

interface BackendFlatmateListResponse {
  items: BackendFlatmateItem[];
  pagination: BackendPaginationMeta;
}

export function normalizeSleepSchedule(raw?: string | null): SleepSchedule | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'early_bird' ||
    normalized === 'flexible' ||
    normalized === 'night_owl'
  ) {
    return normalized;
  }
  return null;
}

export function normalizeCleanliness(raw?: string | null): CleanlinessLevel | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'structured' ||
    normalized === 'balanced' ||
    normalized === 'relaxed'
  ) {
    return normalized;
  }
  return null;
}

export function normalizeWorkMode(raw?: string | null): WorkMode | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'remote' ||
    normalized === 'hybrid' ||
    normalized === 'on_site' ||
    normalized === 'student'
  ) {
    return normalized;
  }
  return null;
}

export function normalizeGuestsFrequency(raw?: string | null): GuestsFrequency | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'rarely' ||
    normalized === 'occasionally' ||
    normalized === 'weekends'
  ) {
    return normalized;
  }
  return null;
}

function deriveInitials(displayName: string): string {
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function mapBackendFlatmate(item: BackendFlatmateItem): FlatmateCandidate {
  const displayName = item.display_name?.trim() || 'RoomSync Member';
  const localities = Array.isArray(item.preferred_localities)
    ? item.preferred_localities.filter((loc): loc is string => typeof loc === 'string' && Boolean(loc.trim()))
    : [];

  return {
    id: item.id,
    displayName,
    initials: item.initials?.trim() || deriveInitials(displayName),
    avatarUrl: item.avatar_url?.trim() ? item.avatar_url.trim() : null,
    ageRange: item.age_range?.trim() ? item.age_range.trim() : null,
    occupation: item.occupation?.trim() ? item.occupation.trim() : null,
    preferredCity: item.preferred_city?.trim() ? item.preferred_city.trim() : null,
    preferredLocality:
      item.preferred_locality?.trim() || localities[0] || null,
    preferredLocalities: localities,
    monthlyBudgetMax:
      typeof item.max_budget === 'number' ? item.max_budget : null,
    moveInWindow: item.move_in_window?.trim() ? item.move_in_window.trim() : null,
    bio: item.bio?.trim() ? item.bio.trim() : null,
    lifestyle: {
      sleepSchedule: normalizeSleepSchedule(item.lifestyle?.sleep_schedule),
      cleanliness: normalizeCleanliness(item.lifestyle?.cleanliness),
      workMode: normalizeWorkMode(item.lifestyle?.work_mode),
      smokingAllowed:
        typeof item.lifestyle?.smoking_allowed === 'boolean'
          ? item.lifestyle.smoking_allowed
          : null,
      petsFriendly:
        typeof item.lifestyle?.pets_friendly === 'boolean'
          ? item.lifestyle.pets_friendly
          : null,
      guestsFrequency: normalizeGuestsFrequency(item.lifestyle?.guests_frequency),
    },
    sampleCompatibilityPercent: null,
    isSampleCompatibility: false,
    isDevelopmentFixture: false,
  };
}

export async function fetchFlatmates(
  filters: FlatmateFilters,
  options?: { simulateDelayMs?: number },
): Promise<PaginatedResponse<FlatmateCandidate>> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 6;
  const sort = filters.sort ?? 'newest';

  if (!ENV_CONFIG.developmentMockMode) {
    const response = await apiClient.get<BackendFlatmateListResponse>('/flatmates', {
      skipAuth: true,
      params: {
        q: filters.query || undefined,
        city: filters.city === 'all' ? undefined : filters.city,
        work_mode: filters.workMode === 'all' ? undefined : filters.workMode,
        sleep_schedule:
          filters.sleepSchedule === 'all' ? undefined : filters.sleepSchedule,
        max_budget: filters.maxBudget,
        sort,
        page,
        page_size: pageSize,
      },
    });

    if (
      !response ||
      !Array.isArray(response.items) ||
      !response.pagination ||
      typeof response.pagination.page !== 'number'
    ) {
      throw new ApiError({
        code: 'INVALID_API_PAYLOAD',
        endpoint: `${apiClient.getBaseUrl()}/flatmates`,
        method: 'GET',
        message:
          'FastAPI returned an unexpected response shape for GET /flatmates (expected { items, pagination }).',
      });
    }

    return {
      items: response.items.map(mapBackendFlatmate),
      pagination: {
        page: response.pagination.page,
        pageSize:
          response.pagination.page_size ??
          response.pagination.pageSize ??
          pageSize,
        totalItems:
          response.pagination.total ?? response.pagination.totalItems ?? 0,
        totalPages:
          response.pagination.total_pages ?? response.pagination.totalPages ?? 0,
      },
    };
  }

  if (options?.simulateDelayMs) {
    await new Promise((resolve) => globalThis.setTimeout(resolve, options.simulateDelayMs));
  }

  const normalizedQuery = filters.query.trim().toLowerCase();
  const filtered = FIXTURE_FLATMATES.filter((candidate) => {
    if (normalizedQuery) {
      const haystack = `${candidate.displayName} ${candidate.occupation ?? ''} ${candidate.preferredCity ?? ''} ${candidate.preferredLocality ?? ''} ${candidate.bio ?? ''}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    if (filters.city !== 'all' && candidate.preferredCity !== filters.city) return false;
    if (filters.workMode !== 'all' && candidate.lifestyle.workMode !== filters.workMode) {
      return false;
    }
    if (
      filters.sleepSchedule !== 'all' &&
      candidate.lifestyle.sleepSchedule !== filters.sleepSchedule
    ) {
      return false;
    }
    if (
      filters.maxBudget !== undefined &&
      (candidate.monthlyBudgetMax === null || candidate.monthlyBudgetMax > filters.maxBudget)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'budget_asc') {
      return (
        (a.monthlyBudgetMax ?? Number.MAX_SAFE_INTEGER) -
        (b.monthlyBudgetMax ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sort === 'budget_desc') {
      return (b.monthlyBudgetMax ?? -1) - (a.monthlyBudgetMax ?? -1);
    }
    return a.id.localeCompare(b.id);
  });

  const totalItems = sorted.length;
  const totalPages = totalItems > 0 ? Math.ceil(totalItems / pageSize) : 0;
  const safePage = totalPages > 0 ? Math.min(Math.max(1, page), totalPages) : 1;
  const start = (safePage - 1) * pageSize;

  return {
    items: sorted.slice(start, start + pageSize),
    pagination: {
      page: safePage,
      pageSize,
      totalItems,
      totalPages,
    },
  };
}
