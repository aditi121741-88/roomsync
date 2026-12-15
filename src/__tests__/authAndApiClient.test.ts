import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session, User } from '@supabase/supabase-js';

const mockAuthApi = {
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
};

let mockSupabaseConfigured = true;

vi.mock('@/constants/env', () => ({
  API_BASE_PATH: '/api/v1',
  ENV_CONFIG: {
    apiBaseUrl: 'http://localhost:8000/api/v1',
    rawApiBaseUrl: 'http://localhost:8000',
    get supabaseUrl() {
      return mockSupabaseConfigured ? 'https://example.supabase.co' : '';
    },
    get supabasePublishableKey() {
      return mockSupabaseConfigured ? 'sb_publishable_test_key' : '';
    },
    developmentMockMode: false,
    requestTimeoutMs: 5000,
  },
  isSupabaseConfigured: () => mockSupabaseConfigured,
}));

vi.mock('@/services/auth/supabaseClient', () => ({
  getSupabaseClient: () => (mockSupabaseConfigured ? { auth: mockAuthApi } : null),
}));

import { ApiError, apiClient } from '@/services/api/client';
import { fetchCurrentUser } from '@/services/api/users.service';
import { supabaseAuthService } from '@/services/auth/supabaseAuth';

function makeSession(token = 'jwt-access-token'): Session {
  const user: User = {
    id: '11111111-1111-1111-1111-111111111111',
    app_metadata: {},
    user_metadata: { full_name: 'Aarav Sharma' },
    aud: 'authenticated',
    created_at: '2026-01-01T00:00:00Z',
    email: 'aarav@example.com',
  };
  return {
    access_token: token,
    refresh_token: 'refresh-token',
    expires_in: 3600,
    token_type: 'bearer',
    user,
  };
}

describe('Supabase Auth Service and FastAPI Token Integration', () => {
  beforeEach(() => {
    mockSupabaseConfigured = true;
    vi.clearAllMocks();
    apiClient.setTokenProvider(supabaseAuthService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    apiClient.setTokenProvider(null);
  });

  it('reports missing Supabase env vars clearly without throwing', async () => {
    mockSupabaseConfigured = false;
    const state = supabaseAuthService.getConfigurationState();
    expect(state.configured).toBe(false);
    expect(state.notice).toContain('VITE_SUPABASE_URL');

    const signInResult = await supabaseAuthService.signInWithPassword({
      email: 'user@example.com',
      password: 'Password123',
    });
    expect(signInResult.ok).toBe(false);
    expect(signInResult.message).toContain('VITE_SUPABASE_URL');
    expect(await supabaseAuthService.getSession()).toBeNull();
    expect(await supabaseAuthService.getAccessToken()).toBeNull();
  });

  it('handles signup without assigning privileged roles and detects email confirmation pending', async () => {
    const pendingUser = makeSession().user;
    mockAuthApi.signUp.mockResolvedValue({
      data: { user: pendingUser, session: null },
      error: null,
    });

    const result = await supabaseAuthService.signUp({
      fullName: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
      acceptTerms: true,
    });

    expect(mockAuthApi.signUp).toHaveBeenCalledWith({
      email: 'aarav@example.com',
      password: 'Password123',
      options: {
        data: {
          full_name: 'Aarav Sharma',
        },
      },
    });
    // Ensure no admin/moderator/role escalation metadata is sent
    const payload = mockAuthApi.signUp.mock.calls[0][0];
    expect(payload.options.data.role).toBeUndefined();
    expect(payload.options.data.roles).toBeUndefined();

    expect(result.ok).toBe(true);
    expect(result.emailConfirmationPending).toBe(true);
    expect(result.session).toBeNull();
  });

  it('handles sign-in success and error responses', async () => {
    const session = makeSession('live-jwt-123');
    mockAuthApi.signInWithPassword.mockResolvedValueOnce({
      data: { session, user: session.user },
      error: null,
    });

    const okResult = await supabaseAuthService.signInWithPassword({
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(okResult.ok).toBe(true);
    expect(okResult.session?.access_token).toBe('live-jwt-123');

    mockAuthApi.signInWithPassword.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: 'Invalid login credentials' },
    });
    const failResult = await supabaseAuthService.signInWithPassword({
      email: 'aarav@example.com',
      password: 'WrongPassword1',
    });
    expect(failResult.ok).toBe(false);
    expect(failResult.message).toBe('Invalid login credentials');
  });

  it('subscribes to auth state changes and cleans up subscription cleanly', () => {
    const unsubscribe = vi.fn();
    mockAuthApi.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe } },
    });

    const stop = supabaseAuthService.onAuthStateChange(vi.fn());
    stop();

    expect(mockAuthApi.onAuthStateChange).toHaveBeenCalledTimes(1);
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('attaches bearer token on GET /users/me and maps FastAPI profile response', async () => {
    const session = makeSession('bearer-token-xyz');
    mockAuthApi.getSession.mockResolvedValue({ data: { session }, error: null });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: '11111111-1111-1111-1111-111111111111',
          full_name: 'Aarav Sharma',
          email: 'aarav@example.com',
          avatar_url: null,
          bio: null,
          city: 'Bengaluru',
          preferred_localities: ['Indiranagar'],
          occupation: 'Engineer',
          institution: null,
          profile_visibility: 'public',
          account_status: 'active',
          role: 'seeker',
          roles: ['seeker'],
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const profile = await fetchCurrentUser();

    expect(profile.fullName).toBe('Aarav Sharma');
    expect(profile.role).toBe('seeker');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:8000/api/v1/users/me');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer bearer-token-xyz',
    );
  });

  it('surfaces 401 and 403 ApiError responses cleanly from FastAPI', async () => {
    mockAuthApi.getSession.mockResolvedValue({
      data: { session: makeSession('expired-token') },
      error: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Token expired.' } }),
          { status: 401, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    await expect(fetchCurrentUser()).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Token expired.',
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({ error: { code: 'ACCOUNT_INACTIVE', message: 'User account is not active.' } }),
          { status: 403, headers: { 'content-type': 'application/json' } },
        ),
      ),
    );

    try {
      await fetchCurrentUser();
      expect.fail('Expected fetchCurrentUser to throw 403 ApiError');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(403);
      expect((err as ApiError).code).toBe('ACCOUNT_INACTIVE');
    }
  });
});
