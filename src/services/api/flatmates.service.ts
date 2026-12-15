import { ENV_CONFIG } from '@/constants/env';
import { apiClient } from '@/services/api/client';
import { FIXTURE_FLATMATES } from '@/services/api/fixtures';
import type { PaginatedResponse } from '@/types/api';
import type { FlatmateCandidate, FlatmateFilters } from '@/types/domain';

export async function fetchFlatmates(
  filters: FlatmateFilters,
  options?: { simulateDelayMs?: number },
): Promise<PaginatedResponse<FlatmateCandidate>> {
  if (!ENV_CONFIG.developmentMockMode) {
    return apiClient.get<PaginatedResponse<FlatmateCandidate>>('/flatmates', {
      params: {
        q: filters.query || undefined,
        city: filters.city === 'all' ? undefined : filters.city,
        work_mode: filters.workMode === 'all' ? undefined : filters.workMode,
        sleep_schedule: filters.sleepSchedule === 'all' ? undefined : filters.sleepSchedule,
        max_budget: filters.maxBudget,
      },
    });
  }

  if (options?.simulateDelayMs) {
    await new Promise((resolve) => globalThis.setTimeout(resolve, options.simulateDelayMs));
  }

  const normalizedQuery = filters.query.trim().toLowerCase();
  const filtered = FIXTURE_FLATMATES.filter((candidate) => {
    if (normalizedQuery) {
      const haystack = `${candidate.displayName} ${candidate.occupation} ${candidate.preferredCity} ${candidate.preferredLocality} ${candidate.bio}`.toLowerCase();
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
    if (filters.maxBudget !== undefined && candidate.monthlyBudgetMax > filters.maxBudget) {
      return false;
    }
    return true;
  });

  return {
    items: filtered,
    pagination: {
      page: 1,
      pageSize: filtered.length || 10,
      totalItems: filtered.length,
      totalPages: 1,
    },
  };
}
