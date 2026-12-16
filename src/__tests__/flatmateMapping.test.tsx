import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FlatmateCard } from '@/components/flatmate/FlatmateCard';
import { AuthProvider } from '@/features/auth/AuthContext';
import FlatmatesPage from '@/pages/public/FlatmatesPage';
import { apiClient } from '@/services/api/client';
import { fetchFlatmates, mapBackendFlatmate } from '@/services/api/flatmates.service';

describe('Flatmate mapping and live API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    apiClient.setTokenProvider(null);
  });

  it('maps live FastAPI flatmate responses without fabricating compatibility or fixture labels', () => {
    const mapped = mapBackendFlatmate({
      id: 'fm-live-1',
      display_name: 'Ananya Rao',
      initials: 'AR',
      age_range: '22-25',
      occupation: 'Product Designer',
      preferred_city: 'Bengaluru',
      preferred_locality: 'Indiranagar',
      preferred_localities: ['Indiranagar', 'Koramangala'],
      max_budget: 24000,
      move_in_window: 'February 2027',
      bio: 'Calm weekday routine.',
      lifestyle: {
        sleep_schedule: 'early_bird',
        cleanliness: 'structured',
        work_mode: 'hybrid',
        smoking_allowed: false,
        pets_friendly: true,
        guests_frequency: 'occasionally',
      },
    });

    expect(mapped.id).toBe('fm-live-1');
    expect(mapped.displayName).toBe('Ananya Rao');
    expect(mapped.preferredCity).toBe('Bengaluru');
    expect(mapped.preferredLocality).toBe('Indiranagar');
    expect(mapped.monthlyBudgetMax).toBe(24000);
    expect(mapped.lifestyle.sleepSchedule).toBe('early_bird');
    expect(mapped.lifestyle.cleanliness).toBe('structured');
    expect(mapped.lifestyle.workMode).toBe('hybrid');
    expect(mapped.isDevelopmentFixture).toBe(false);
    expect(mapped.isSampleCompatibility).toBe(false);
    expect(mapped.sampleCompatibilityPercent).toBeNull();
  });

  it('calls GET /api/v1/flatmates without auth header and sends filter/sort/pagination params', async () => {
    const getAccessToken = vi.fn().mockResolvedValue('secret-user-jwt');
    apiClient.setTokenProvider({ getAccessToken });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          items: [],
          pagination: { page: 2, page_size: 6, total: 0, total_pages: 0 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await fetchFlatmates({
      query: 'designer',
      city: 'Bengaluru',
      workMode: 'hybrid',
      sleepSchedule: 'early_bird',
      maxBudget: 25000,
      sort: 'budget_asc',
      page: 2,
      pageSize: 6,
    });

    expect(getAccessToken).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsedUrl = new URL(calledUrl, 'https://roomsync-api-x24n.onrender.com');
    expect(parsedUrl.pathname).toMatch(/\/flatmates$/);
    expect(parsedUrl.searchParams.get('q')).toBe('designer');
    expect(parsedUrl.searchParams.get('city')).toBe('Bengaluru');
    expect(parsedUrl.searchParams.get('work_mode')).toBe('hybrid');
    expect(parsedUrl.searchParams.get('sleep_schedule')).toBe('early_bird');
    expect(parsedUrl.searchParams.get('max_budget')).toBe('25000');
    expect(parsedUrl.searchParams.get('sort')).toBe('budget_asc');
    expect(parsedUrl.searchParams.get('page')).toBe('2');
    expect(parsedUrl.searchParams.get('page_size')).toBe('6');
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
    expect(result.pagination.page).toBe(2);
  });

  it('renders "No flatmate profiles available yet" when FastAPI returns 0 profiles', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            items: [],
            pagination: { page: 1, page_size: 6, total: 0, total_pages: 0 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <MemoryRouter initialEntries={['/flatmates']}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <FlatmatesPage />
          </AuthProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole('heading', { name: 'No flatmate profiles available yet' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/currently no opted-in adult flatmate profiles available/i),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh profiles' })).toBeInTheDocument();
  });

  it('renders diagnostic ApiErrorCard when FastAPI /flatmates fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({
              error: {
                code: 'DATABASE_ERROR',
                message: 'Database service is temporarily unavailable.',
              },
            }),
            { status: 503, headers: { 'content-type': 'application/json' } },
          ),
        ),
      ),
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, retryDelay: 0 } },
    });

    render(
      <MemoryRouter initialEntries={['/flatmates']}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <FlatmatesPage />
          </AuthProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText('HTTP 503 FastAPI Server Error')).toBeInTheDocument();
    expect(screen.getByText(/Database service is temporarily unavailable\./i)).toBeInTheDocument();
  });

  it('renders live FlatmateCard without placeholder fixture label', () => {
    const candidate = mapBackendFlatmate({
      id: 'fm-live-2',
      display_name: 'Rohan Kulkarni',
      initials: 'RK',
      preferred_city: 'Pune',
      preferred_locality: 'Baner',
      max_budget: 18000,
      move_in_window: 'January 2027',
      lifestyle: {
        sleep_schedule: 'flexible',
        cleanliness: 'balanced',
        work_mode: 'remote',
      },
    });

    render(
      <FlatmateCard
        candidate={candidate}
        isSaved={false}
        onToggleSave={vi.fn()}
        onSelect={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Rohan Kulkarni' })).toBeInTheDocument();
    expect(screen.getByText('Opted-in discovery profile')).toBeInTheDocument();
    expect(screen.queryByText(/Placeholder fixture/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/sample compatibility/i)).not.toBeInTheDocument();
  });
});
