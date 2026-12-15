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

export interface BackendPropertyImage {
  id: string;
  storage_path: string;
  public_url?: string | null;
  is_primary?: boolean;
  display_order?: number;
}

export interface BackendPropertyItem {
  id: string;
  title: string;
  property_type?: string | null;
  category?: PropertyCategory | null;
  furnishing?: string | null;
  city: string;
  locality: string;
  per_person_rent?: number | null;
  total_rent?: number | null;
  monthlyRent?: number | null;
  deposit_amount?: number | null;
  securityDeposit?: number | null;
  available_from?: string | null;
  availableFrom?: string | null;
  occupancy_capacity?: number | null;
  available_beds?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  areaSqFt?: number | null;
  amenities?: string[] | null;
  images?: BackendPropertyImage[];
  imageUrl?: string | null;
  imageAlt?: string | null;
  owner_display_name?: string | null;
  ownerDisplayName?: string | null;
  verification_status?: string | null;
  verificationState?: VerificationStatus | null;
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

const SUPPORTED_CATEGORIES = new Set<PropertyCategory>([
  'entire_flat',
  'private_room',
  'shared_room',
  'pg',
  'coliving',
  'shared_apartment',
  'studio',
  'co_living',
]);

export function normalizeCategory(raw?: string | null): PropertyCategory | null {
  if (!raw) {
    return null;
  }
  const normalized = raw.trim().toLowerCase() as PropertyCategory;
  return SUPPORTED_CATEGORIES.has(normalized) ? normalized : null;
}

export function normalizeFurnishing(raw?: string | null): FurnishingType | null {
  if (!raw) {
    return null;
  }
  const normalized = raw.trim().toLowerCase();
  if (
    normalized === 'fully_furnished' ||
    normalized === 'semi_furnished' ||
    normalized === 'unfurnished'
  ) {
    return normalized;
  }
  return null;
}

export function normalizeVerificationStatus(raw?: string | null): VerificationStatus | null {
  if (!raw) {
    return null;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'approved' || normalized === 'verified') {
    return 'verified';
  }
  if (
    normalized === 'pending_review' ||
    normalized === 'rejected' ||
    normalized === 'not_started'
  ) {
    return normalized;
  }
  return null;
}

export function mapBackendProperty(item: BackendPropertyItem): PropertyListing {
  const primaryImage =
    item.images?.find((img) => img.is_primary) ?? item.images?.[0];
  const resolvedImageUrl =
    item.imageUrl ?? primaryImage?.public_url ?? primaryImage?.storage_path ?? null;

  const category = item.category ?? normalizeCategory(item.property_type);
  const monthlyRent = item.monthlyRent ?? item.per_person_rent ?? item.total_rent ?? null;
  const securityDeposit = item.securityDeposit ?? item.deposit_amount ?? null;
  const availableFrom = item.availableFrom ?? item.available_from ?? null;

  return {
    id: item.id,
    title: item.title,
    category,
    rawPropertyType: item.property_type ?? null,
    furnishing: normalizeFurnishing(item.furnishing),
    city: item.city,
    locality: item.locality,
    monthlyRent: typeof monthlyRent === 'number' ? monthlyRent : null,
    securityDeposit: typeof securityDeposit === 'number' ? securityDeposit : null,
    availableFrom,
    occupancyCapacity:
      typeof item.occupancy_capacity === 'number' ? item.occupancy_capacity : null,
    availableBeds: typeof item.available_beds === 'number' ? item.available_beds : null,
    bedrooms: typeof item.bedrooms === 'number' ? item.bedrooms : null,
    bathrooms: typeof item.bathrooms === 'number' ? item.bathrooms : null,
    areaSqFt: typeof item.areaSqFt === 'number' ? item.areaSqFt : null,
    amenities: Array.isArray(item.amenities) ? item.amenities : [],
    imageUrl: resolvedImageUrl && resolvedImageUrl.trim() ? resolvedImageUrl : null,
    imageAlt: item.imageAlt ?? `${item.title} in ${item.locality}, ${item.city}`,
    ownerDisplayName: item.ownerDisplayName ?? item.owner_display_name ?? null,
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
      skipAuth: true,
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
    if (
      filters.minBudget !== undefined &&
      (item.monthlyRent === null || item.monthlyRent < filters.minBudget)
    ) {
      return false;
    }
    if (
      filters.maxBudget !== undefined &&
      (item.monthlyRent === null || item.monthlyRent > filters.maxBudget)
    ) {
      return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (filters.sort) {
      case 'rent_asc':
        return (a.monthlyRent ?? Number.MAX_SAFE_INTEGER) - (b.monthlyRent ?? Number.MAX_SAFE_INTEGER);
      case 'rent_desc':
        return (b.monthlyRent ?? -1) - (a.monthlyRent ?? -1);
      case 'newest':
        return (b.availableFrom ?? '').localeCompare(a.availableFrom ?? '');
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
