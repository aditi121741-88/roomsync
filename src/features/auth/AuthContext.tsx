import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import type { LoginFormValues, RegisterFormValues } from '@/schemas/auth.schema';
import { ApiError, apiClient } from '@/services/api/client';
import { fetchCurrentUser } from '@/services/api/users.service';
import {
  supabaseAuthService,
  type AuthActionResult,
  type SupabaseConfigurationState,
} from '@/services/auth/supabaseAuth';
import type { UserProfile } from '@/types/domain';

export interface AuthContextValue {
  session: Session | null;
  authUser: User | null;
  profile: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isProfileLoading: boolean;
  profileError: ApiError | Error | null;
  configuration: SupabaseConfigurationState;
  signIn: (values: LoginFormValues) => Promise<AuthActionResult>;
  signUp: (values: RegisterFormValues) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const configuration = useMemo(() => supabaseAuthService.getConfigurationState(), []);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(configuration.configured);
  const [isProfileLoading, setIsProfileLoading] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<ApiError | Error | null>(null);

  const activeTokenRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    apiClient.setTokenProvider(supabaseAuthService);

    return () => {
      mountedRef.current = false;
      apiClient.setTokenProvider(null);
    };
  }, []);

  const loadUserProfile = useCallback(async (accessToken: string | null): Promise<UserProfile | null> => {
    if (!accessToken) {
      if (mountedRef.current) {
        setProfile(null);
        setProfileError(null);
        setIsProfileLoading(false);
      }
      return null;
    }

    if (mountedRef.current) {
      setIsProfileLoading(true);
      setProfileError(null);
    }

    try {
      const loadedProfile = await fetchCurrentUser();
      if (mountedRef.current && activeTokenRef.current === accessToken) {
        setProfile(loadedProfile);
        setProfileError(null);
      }
      return loadedProfile;
    } catch (error) {
      const resolvedError =
        error instanceof Error ? error : new Error('Unable to load user profile from FastAPI.');
      if (mountedRef.current && activeTokenRef.current === accessToken) {
        setProfile(null);
        setProfileError(resolvedError);
      }
      return null;
    } finally {
      if (mountedRef.current && activeTokenRef.current === accessToken) {
        setIsProfileLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    const unsubscribe = supabaseAuthService.onAuthStateChange((_event, nextSession) => {
      if (!active || !mountedRef.current) {
        return;
      }
      const nextToken = nextSession?.access_token ?? null;
      const tokenChanged = activeTokenRef.current !== nextToken;
      activeTokenRef.current = nextToken;
      setSession(nextSession);
      setIsLoading(false);

      if (!nextSession) {
        setProfile(null);
        setProfileError(null);
        setIsProfileLoading(false);
      } else if (tokenChanged) {
        void loadUserProfile(nextToken);
      }
    });

    const restoreSession = async () => {
      if (!configuration.configured) {
        if (active && mountedRef.current) {
          activeTokenRef.current = null;
          setSession(null);
          setProfile(null);
          setProfileError(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        const restored = await supabaseAuthService.getSession();
        if (!active || !mountedRef.current) {
          return;
        }
        const restoredToken = restored?.access_token ?? null;
        const tokenChanged = activeTokenRef.current !== restoredToken;
        activeTokenRef.current = restoredToken;
        setSession(restored);
        setIsLoading(false);

        if (restoredToken && tokenChanged) {
          void loadUserProfile(restoredToken);
        }
      } catch {
        if (active && mountedRef.current) {
          activeTokenRef.current = null;
          setSession(null);
          setProfile(null);
          setIsLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [configuration.configured, loadUserProfile]);

  const signIn = useCallback(
    async (values: LoginFormValues): Promise<AuthActionResult> => {
      const result = await supabaseAuthService.signInWithPassword(values);
      if (result.ok && result.session && mountedRef.current) {
        const nextToken = result.session.access_token;
        activeTokenRef.current = nextToken;
        setSession(result.session);
        void loadUserProfile(nextToken);
      }
      return result;
    },
    [loadUserProfile],
  );

  const signUp = useCallback(
    async (values: RegisterFormValues): Promise<AuthActionResult> => {
      const result = await supabaseAuthService.signUp(values);
      if (result.ok && result.session && mountedRef.current) {
        const nextToken = result.session.access_token;
        activeTokenRef.current = nextToken;
        setSession(result.session);
        void loadUserProfile(nextToken);
      }
      return result;
    },
    [loadUserProfile],
  );

  const signOut = useCallback(async (): Promise<void> => {
    try {
      await supabaseAuthService.signOut();
    } finally {
      if (mountedRef.current) {
        activeTokenRef.current = null;
        setSession(null);
        setProfile(null);
        setProfileError(null);
        setIsProfileLoading(false);
      }
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    const token = session?.access_token ?? (await supabaseAuthService.getAccessToken());
    activeTokenRef.current = token;
    return loadUserProfile(token);
  }, [loadUserProfile, session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      authUser: session?.user ?? null,
      profile,
      isAuthenticated: Boolean(session),
      isLoading,
      isProfileLoading,
      profileError,
      configuration,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }),
    [
      configuration,
      isLoading,
      isProfileLoading,
      profile,
      profileError,
      refreshProfile,
      session,
      signIn,
      signOut,
      signUp,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
