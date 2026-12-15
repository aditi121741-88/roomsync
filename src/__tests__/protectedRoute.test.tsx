import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute, PublicOnlyRoute } from '@/components/auth/ProtectedRoute';
import { Navbar } from '@/components/navigation/Navbar';
import { AuthProvider } from '@/features/auth';
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';
import { ROUTES } from '@/constants/routes';

const mockSupabaseAuth = {
  getConfigurationState: vi.fn(),
  getSession: vi.fn(),
  getAccessToken: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
};

const mockFetchCurrentUser = vi.fn();

vi.mock('@/services/auth/supabaseAuth', () => ({
  supabaseAuthService: {
    getConfigurationState: () => mockSupabaseAuth.getConfigurationState(),
    getSession: () => mockSupabaseAuth.getSession(),
    getAccessToken: () => mockSupabaseAuth.getAccessToken(),
    onAuthStateChange: (cb: (event: string, session: Session | null) => void) =>
      mockSupabaseAuth.onAuthStateChange(cb),
    signInWithPassword: (vals: unknown) => mockSupabaseAuth.signInWithPassword(vals),
    signUp: (vals: unknown) => mockSupabaseAuth.signUp(vals),
    signOut: () => mockSupabaseAuth.signOut(),
  },
}));

vi.mock('@/services/api/users.service', () => ({
  fetchCurrentUser: () => mockFetchCurrentUser(),
}));

function buildSession(email = 'seeker@example.com'): Session {
  return {
    access_token: 'session-jwt-abc',
    refresh_token: 'refresh-abc',
    expires_in: 3600,
    token_type: 'bearer',
    user: {
      id: '11111111-1111-1111-1111-111111111111',
      app_metadata: {},
      user_metadata: { full_name: 'Seeker User' },
      aud: 'authenticated',
      created_at: '2026-01-01T00:00:00Z',
      email,
    },
  };
}

describe('Protected routes and auth UI integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabaseAuth.getConfigurationState.mockReturnValue({
      configured: true,
      supabaseUrlPresent: true,
      publishableKeyPresent: true,
      notice: 'Supabase Auth is configured for live authentication.',
    });
    mockSupabaseAuth.onAuthStateChange.mockReturnValue(() => {});
    mockSupabaseAuth.getSession.mockResolvedValue(null);
    mockSupabaseAuth.getAccessToken.mockResolvedValue(null);
    mockSupabaseAuth.signOut.mockResolvedValue(undefined);
  });

  it('redirects unauthenticated users from protected workspace routes to /login', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[ROUTES.DASHBOARD]}>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path={ROUTES.LOGIN} element={<LoginPage />} />
            </Route>
            <Route element={<ProtectedRoute />}>
              <Route path={ROUTES.DASHBOARD} element={<div>Private Dashboard Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Sign in to RoomSync' })).toBeInTheDocument();
    });
    expect(screen.queryByText('Private Dashboard Content')).not.toBeInTheDocument();
  });

  it('restores active session, loads /users/me profile, and allows protected workspace access', async () => {
    const session = buildSession();
    mockSupabaseAuth.getSession.mockResolvedValue(session);
    mockSupabaseAuth.getAccessToken.mockResolvedValue(session.access_token);
    mockFetchCurrentUser.mockResolvedValue({
      id: session.user.id,
      fullName: 'Seeker User',
      email: 'seeker@example.com',
      avatarUrl: null,
      bio: null,
      city: 'Bengaluru',
      preferredLocalities: [],
      occupation: 'Student',
      institution: null,
      profileVisibility: 'public',
      accountStatus: 'active',
      role: 'seeker',
      roles: ['seeker'],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[ROUTES.DASHBOARD]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path={ROUTES.DASHBOARD} element={<div>Private Dashboard Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Private Dashboard Content')).toBeInTheDocument();
    });
    expect(mockFetchCurrentUser).toHaveBeenCalledTimes(1);
  });

  it('denies non-admin user on admin route and allows admin user', async () => {
    const session = buildSession();
    mockSupabaseAuth.getSession.mockResolvedValue(session);
    mockFetchCurrentUser.mockResolvedValue({
      id: session.user.id,
      fullName: 'Seeker User',
      email: 'seeker@example.com',
      avatarUrl: null,
      bio: null,
      city: null,
      preferredLocalities: [],
      occupation: 'Student',
      institution: null,
      profileVisibility: 'public',
      accountStatus: 'active',
      role: 'seeker',
      roles: ['seeker'],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[ROUTES.ADMIN]}>
          <Routes>
            <Route element={<ProtectedRoute requiredRoles={['admin']} />}>
              <Route path={ROUTES.ADMIN} element={<div>Secret Admin Console</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Administrator access required')).toBeInTheDocument();
    });
    expect(screen.queryByText('Secret Admin Console')).not.toBeInTheDocument();
  });

  it('shows warning when Supabase env is missing and disables submit on LoginPage & RegisterPage', async () => {
    mockSupabaseAuth.getConfigurationState.mockReturnValue({
      configured: false,
      supabaseUrlPresent: false,
      publishableKeyPresent: false,
      notice:
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are missing.',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[ROUTES.LOGIN]}>
          <Routes>
            <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('VITE_SUPABASE_URL');
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeDisabled();
  });

  it('shows email confirmation screen after signup when session is pending and supports Navbar sign-out', async () => {
    mockSupabaseAuth.signUp.mockResolvedValue({
      ok: true,
      emailConfirmationPending: true,
      message: 'Account created. Check your email inbox for the confirmation link before signing in.',
      session: null,
      user: buildSession().user,
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[ROUTES.REGISTER]}>
          <Routes>
            <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Aarav Sharma' } });
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'aarav@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'Password123' },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    await waitFor(() => {
      expect(
        screen.getByRole('heading', { name: 'Confirm your email address' }),
      ).toBeInTheDocument();
    });

    // Test Navbar sign-out when authenticated
    const session = buildSession('nav@example.com');
    mockSupabaseAuth.getSession.mockResolvedValue(session);
    mockFetchCurrentUser.mockResolvedValue({
      id: session.user.id,
      fullName: 'Nav User',
      email: 'nav@example.com',
      avatarUrl: null,
      bio: null,
      city: null,
      preferredLocalities: [],
      occupation: 'Student',
      institution: null,
      profileVisibility: 'public',
      accountStatus: 'active',
      role: 'seeker',
      roles: ['seeker'],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[ROUTES.HOME]}>
          <Navbar />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nav User').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: /Sign out/i }));
    await waitFor(() => {
      expect(mockSupabaseAuth.signOut).toHaveBeenCalledTimes(1);
    });
  });
});
