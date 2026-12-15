import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PropertyCard } from '@/components/property/PropertyCard';
import { PropertyDetailDialog } from '@/components/property/PropertyDetailDialog';
import { PropertyFilterBar } from '@/features/properties/PropertyFilterBar';
import { apiClient } from '@/services/api/client';
import {
  fetchProperties,
  mapBackendProperty,
  normalizeCategory,
  normalizeFurnishing,
  normalizeVerificationStatus,
} from '@/services/api/properties.service';

describe('Property mapping and normalization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    apiClient.setTokenProvider(null);
  });

  it('maps every supported database property type explicitly', () => {
    const dbTypes = ['entire_flat', 'private_room', 'shared_room', 'pg', 'coliving'] as const;

    for (const propertyType of dbTypes) {
      expect(normalizeCategory(propertyType)).toBe(propertyType);

      const mapped = mapBackendProperty({
        id: `prop-${propertyType}`,
        title: `Test ${propertyType}`,
        property_type: propertyType,
        city: 'Bengaluru',
        locality: 'Indiranagar',
      });
      expect(mapped.category).toBe(propertyType);
      expect(mapped.rawPropertyType).toBe(propertyType);
    }
  });

  it('does not silently convert unknown property types to shared_apartment', () => {
    expect(normalizeCategory('penthouse_villa')).toBeNull();
    expect(normalizeCategory('')).toBeNull();
    expect(normalizeCategory(null)).toBeNull();

    const mapped = mapBackendProperty({
      id: 'prop-unknown',
      title: 'Mystery Space',
      property_type: 'villa_annex',
      city: 'Pune',
      locality: 'Baner',
    });

    expect(mapped.category).toBeNull();
    expect(mapped.rawPropertyType).toBe('villa_annex');
  });

  it('does not treat occupancy capacity as bedrooms and does not fabricate missing attributes', () => {
    const mapped = mapBackendProperty({
      id: 'prop-minimal',
      title: 'Minimal DB Listing',
      property_type: 'pg',
      city: 'Hyderabad',
      locality: 'Gachibowli',
      occupancy_capacity: 4,
      available_beds: 2,
      furnishing: null,
      per_person_rent: null,
      total_rent: null,
      deposit_amount: null,
      available_from: null,
      verification_status: undefined,
      images: [],
      amenities: [],
    });

    expect(mapped.occupancyCapacity).toBe(4);
    expect(mapped.availableBeds).toBe(2);
    expect(mapped.bedrooms).toBeNull();
    expect(mapped.bathrooms).toBeNull();
    expect(mapped.areaSqFt).toBeNull();
    expect(mapped.monthlyRent).toBeNull();
    expect(mapped.securityDeposit).toBeNull();
    expect(mapped.furnishing).toBeNull();
    expect(mapped.availableFrom).toBeNull();
    expect(mapped.imageUrl).toBeNull();
    expect(mapped.verificationState).toBeNull();
    expect(mapped.ownerDisplayName).toBeNull();
  });

  it('maps verification and furnishing statuses accurately without inventing fallbacks', () => {
    expect(normalizeVerificationStatus('approved')).toBe('verified');
    expect(normalizeVerificationStatus('verified')).toBe('verified');
    expect(normalizeVerificationStatus('pending_review')).toBe('pending_review');
    expect(normalizeVerificationStatus('rejected')).toBe('rejected');
    expect(normalizeVerificationStatus('mystery_status')).toBeNull();

    expect(normalizeFurnishing('fully_furnished')).toBe('fully_furnished');
    expect(normalizeFurnishing('unknown_furnishing')).toBeNull();
    expect(normalizeFurnishing(null)).toBeNull();
  });

  it('does not attach bearer token on public GET /properties requests', async () => {
    const getAccessToken = vi.fn().mockResolvedValue('secret-user-jwt');
    apiClient.setTokenProvider({ getAccessToken });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [],
          pagination: { page: 1, page_size: 6, total: 0, total_pages: 0 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    await fetchProperties({
      query: '',
      city: 'all',
      locality: 'all',
      category: 'all',
      furnishing: 'all',
      sort: 'newest',
      page: 1,
      pageSize: 6,
    });

    expect(getAccessToken).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBeUndefined();
  });
});

describe('Property UI handling of missing values and sort labels', () => {
  it('hides unavailable bedrooms/bathrooms/area/furnishing and shows capacity in PropertyCard', () => {
    const listing = mapBackendProperty({
      id: 'prop-ui-1',
      title: 'Shared Room in Koramangala',
      property_type: 'shared_room',
      city: 'Bengaluru',
      locality: 'Koramangala',
      occupancy_capacity: 3,
      available_beds: 1,
      per_person_rent: null,
      furnishing: null,
    });

    render(
      <PropertyCard
        property={listing}
        isSaved={false}
        onToggleSave={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Shared Room in Koramangala' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Shared Room')).toBeInTheDocument();
    expect(screen.getByText('Capacity 3')).toBeInTheDocument();
    expect(screen.getByText('1 beds available')).toBeInTheDocument();
    expect(screen.getByText('Rent on request')).toBeInTheDocument();

    expect(screen.queryByText(/Bed$/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Bath/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sq\.ft/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Semi-Furnished/i)).not.toBeInTheDocument();
  });

  it('hides null stat blocks inside PropertyDetailDialog', () => {
    const listing = mapBackendProperty({
      id: 'prop-ui-2',
      title: 'PG Residence',
      property_type: 'pg',
      city: 'Mumbai',
      locality: 'Powai',
      per_person_rent: 15000,
      deposit_amount: null,
      furnishing: null,
      verification_status: 'approved',
      occupancy_capacity: 2,
      available_beds: 1,
    });

    render(
      <PropertyDetailDialog
        property={listing}
        open
        onOpenChange={vi.fn()}
        isSaved={false}
        onToggleSave={vi.fn()}
      />,
    );

    expect(screen.getByText('Monthly Rent')).toBeInTheDocument();
    expect(screen.getByText('Verification')).toBeInTheDocument();
    expect(screen.getByText('Capacity')).toBeInTheDocument();
    expect(screen.queryByText('Deposit')).not.toBeInTheDocument();
    expect(screen.queryByText('Furnishing')).not.toBeInTheDocument();
  });

  it('labels newest sort as Newest First rather than AI recommendations', () => {
    render(
      <PropertyFilterBar
        query=""
        onQueryChange={vi.fn()}
        city="all"
        onCityChange={vi.fn()}
        locality="all"
        onLocalityChange={vi.fn()}
        availableLocalities={[]}
        category="all"
        onCategoryChange={vi.fn()}
        furnishing="all"
        onFurnishingChange={vi.fn()}
        minBudgetInput=""
        onMinBudgetChange={vi.fn()}
        maxBudgetInput=""
        onMaxBudgetChange={vi.fn()}
        sort="newest"
        onSortChange={vi.fn()}
        budgetRangeError={null}
        totalMatched={0}
        isLoading={false}
        onReset={vi.fn()}
      />,
    );

    expect(screen.getByText('Newest First')).toBeInTheDocument();
    expect(screen.queryByText(/AI recommended/i)).not.toBeInTheDocument();
  });
});
