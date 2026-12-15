import { ENV_CONFIG } from '@/constants/env';
import { ApiError, apiClient } from '@/services/api/client';
import { FIXTURE_PROPERTIES } from '@/services/api/fixtures';
import type { PaginatedResponse } from '@/types/api';
import type {
  FurnishingType,
  PropertyCategory,
  PropertyFilters,
  PropertyListing,
  VerificationStatus,
} from '@/types/domain';

interface BackendPropertyImage {
  id: string;
  storage_path: string;
  public_url?: string | null;
  is_primary?: boolean;
  display_order?: number;
}

interface BackendPropertyItem {
  id: string;
  title: string;
  property_type?: string;
  category?: PropertyCategory;
  furnishing?: string | null;
  city: string;
  locality: string;
  per_person_rent?: number | null;
  total_rent?: number | null;
  monthlyRent?: number;
  deposit_amount?: number | null;
  securityDeposit?: number;
  available_from?: string | null;
  availableFrom?: string;
  occupancy_capacity?: number;
  available_beds?: number;
  bedrooms?: number;
  bathrooms?: number;
  areaSqFt?: number;
  amenities?: string[];
  images?: BackendPropertyImage[];
  imageUrl?: string;
  imageAlt?: string;
  owner_display_name?: string;
  ownerDisplayName?: string;
  verification_status?: string;
  verificationState?: VerificationStatus;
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

interface BackendPropertyListResponse {
  items: BackendPropertyItem[];
  pagination: BackendPaginationMeta;
}

function normalizeCategory(raw?: string): PropertyCategory {
  if (
    raw === 'private_room' ||
    raw === 'shared_apartment' ||
    raw === 'studio' ||
    raw === 'co_living'
  ) {
    return raw;
  }
  return 'shared_apartment';
}

function normalizeFurnishing(raw?: string | null): FurnishingType {
  if (raw === 'fully_furnished' || raw === 'semi_furnished' || raw === 'unfurnished') {
    return raw;
  }
  return 'semi_furnished';
}

function normalizeVerificationStatus(raw?: string): VerificationStatus {
  if (raw === 'approved' || raw === 'verified') {
    return 'verified';
  }
  if (raw === 'pending_review' || raw === 'rejected' || raw === 'not_started') {
    return raw;
  }
  return 'not_started';
}

function mapBackendProperty(item: BackendPropertyItem): PropertyListing {
  const primaryImage =
    item.images?.find((img) => img.is_primary) ?? item.images?.[0];
  const resolvedImageUrl =
    item.imageUrl ?? primaryImage?.public_url ?? primaryImage?.storage_path ?? '';

  return {
    id: item.id,
    title: item.title,
    category: item.category ?? normalizeCategory(item.property_type),
    furnishing: normalizeFurnishing(item.furnishing),
    city: item.city,
    locality: item.locality,
    monthlyRent: item.monthlyRent ?? item.per_person_rent ?? item.total_rent ?? 0,
    securityDeposit: item.securityDeposit ?? item.deposit_amount ?? 0,
    availableFrom: item.availableFrom ?? item.available_from ?? '',
    bedrooms: item.bedrooms ?? item.occupancy_capacity ?? 1,
    bathrooms: item.bathrooms ?? 1,
    areaSqFt: item.areaSqFt ?? 0,
    amenities: Array.isArray(item.amenities) ? item.amenities : [],
    imageUrl: resolvedImageUrl,
    imageAlt: item.imageAlt ?? `${item.title} in ${item.locality}, ${item.city}`,
    ownerDisplayName: item.ownerDisplayName ?? item.owner_display_name ?? 'Verified Host',
    verificationState:
      item.verificationState ?? normalizeVerificationStatus(item.verification_status),
    isDevelopmentFixture: false,
  };
}

export async function fetchProperties(
  filters: PropertyFilters,
  options?: { simulateDelayMs?: number },
): Promise<PaginatedResponse<PropertyListing>> {
  if (!ENV_CONFIG.developmentMockMode) {
    const response = await apiClient.get<BackendPropertyListResponse>('/properties', {
      params: {
        q: filters.query || undefined,
        city: filters.city === 'all' ? undefined : filters.city,
        locality: filters.locality === 'all' ? undefined : filters.locality,
        min_budget: filters.minBudget,
        max_budget: filters.maxBudget,
        property_type: filters.category === 'all' ? undefined : filters.category,
        furnishing: filters.furnishing === 'all' ? undefined : filters.furnishing,
        sort: filters.sort,
        page: filters.page,
        page_size: filters.pageSize,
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
        endpoint: `${apiClient.getBaseUrl()}/properties`,
        method: 'GET',
        message:
          'FastAPI returned an unexpected response shape for GET /properties (expected { items, pagination }).',
      });
    }

    return {
      items: response.items.map(mapBackendProperty),
      pagination: {
        page: response.pagination.page,
        pageSize:
          response.pagination.page_size ??
          response.pagination.pageSize ??
          filters.pageSize,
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
