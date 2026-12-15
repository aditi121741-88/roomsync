import { ENV_CONFIG } from '@/constants/env';
import { apiClient } from '@/services/api/client';
import { FIXTURE_PROPERTIES } from '@/services/api/fixtures';
import type { PaginatedResponse } from '@/types/api';
import type { PropertyFilters, PropertyListing } from '@/types/domain';

export async function fetchProperties(
  filters: PropertyFilters,
  options?: { simulateDelayMs?: number },
): Promise<PaginatedResponse<PropertyListing>> {
  if (!ENV_CONFIG.developmentMockMode) {
    return apiClient.get<PaginatedResponse<PropertyListing>>('/properties', {
      params: {
        q: filters.query || undefined,
        city: filters.city === 'all' ? undefined : filters.city,
        locality: filters.locality === 'all' ? undefined : filters.locality,
        min_budget: filters.minBudget,
        max_budget: filters.maxBudget,
        category: filters.category === 'all' ? undefined : filters.category,
        furnishing: filters.furnishing === 'all' ? undefined : filters.furnishing,
        sort: filters.sort,
        page: filters.page,
        page_size: filters.pageSize,
      },
    });
  }

  if (options?.simulateDelayMs) {
    await new Promise((resolve) => globalThis.setTimeout(resolve, options.simulateDelayMs));
  }

  const normalizedQuery = filters.query.trim().toLowerCase();
  const filtered = FIXTURE_PROPERTIES.filter((item) => {
    if (normalizedQuery) {
      const haystack = `${item.title} ${item.city} ${item.locality} ${item.amenities.join(' ')}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    if (filters.city !== 'all' && item.city !== filters.city) return false;
    if (filters.locality !== 'all' && item.locality !== filters.locality) return false;
    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.furnishing !== 'all' && item.furnishing !== filters.furnishing) return false;
    if (filters.minBudget !== undefined && item.monthlyRent < filters.minBudget) return false;
    if (filters.maxBudget !== undefined && item.monthlyRent > filters.maxBudget) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'rent_asc':
        return a.monthlyRent - b.monthlyRent;
      case 'rent_desc':
        return b.monthlyRent - a.monthlyRent;
      case 'newest':
        return b.availableFrom.localeCompare(a.availableFrom);
      case 'recommended':
      default:
        return a.id.localeCompare(b.id);
    }
  });

  const totalItems = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / filters.pageSize));
  const safePage = Math.min(Math.max(1, filters.page), totalPages);
  const start = (safePage - 1) * filters.pageSize;

  return {
    items: sorted.slice(start, start + filters.pageSize),
    pagination: {
      page: safePage,
      pageSize: filters.pageSize,
      totalItems,
      totalPages,
    },
  };
}
